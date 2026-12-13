import fs from 'fs/promises';
import path from 'path';
import type { MenuData } from './types';

const LOCAL_MENU_PATH = path.join(process.cwd(), 'data', 'menu.json');
const LOCAL_UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

export interface StorageStatus {
  mode: 'github' | 'local';
  repo?: string;
  branch?: string;
  isVercelWithoutGitHub: boolean;
}

function getGitHubConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = process.env.GITHUB_OWNER?.trim();
  const repo = process.env.GITHUB_REPO?.trim();
  const branch = process.env.GITHUB_BRANCH?.trim() || 'main';
  if (token && owner && repo) {
    return { token, owner, repo, branch };
  }
  return null;
}

export function getStorageStatus(): StorageStatus {
  const gh = getGitHubConfig();
  if (gh) {
    return {
      mode: 'github',
      repo: `${gh.owner}/${gh.repo}`,
      branch: gh.branch,
      isVercelWithoutGitHub: false,
    };
  }
  return {
    mode: 'local',
    isVercelWithoutGitHub: Boolean(process.env.VERCEL),
  };
}

async function readLocalMenu(): Promise<MenuData> {
  const raw = await fs.readFile(LOCAL_MENU_PATH, 'utf-8');
  return JSON.parse(raw) as MenuData;
}

export async function readMenuData(): Promise<MenuData> {
  const gh = getGitHubConfig();
  if (gh) {
    try {
      const url = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/data/menu.json?ref=${encodeURIComponent(gh.branch)}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${gh.token}`,
          Accept: 'application/vnd.github.raw+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        cache: 'no-store',
      });
      if (res.ok) {
        const text = await res.text();
        return JSON.parse(text) as MenuData;
      }
    } catch (err) {
      console.error('GitHub menu read failed, falling back to bundled data/menu.json:', err);
    }
  }
  return readLocalMenu();
}

export async function writeMenuData(data: MenuData, commitMessage = 'Update menu via Admin Panel'): Promise<void> {
  const nextData: MenuData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  const jsonStr = JSON.stringify(nextData, null, 2) + '\n';

  const gh = getGitHubConfig();
  if (gh) {
    const apiUrl = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/data/menu.json`;
    const headers = {
      Authorization: `Bearer ${gh.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    // Fetch current file SHA (required by GitHub Contents API for updates)
    let sha: string | undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(gh.branch)}`, {
      headers,
      cache: 'no-store',
    });
    if (getRes.ok) {
      const meta = (await getRes.json()) as { sha?: string };
      sha = meta.sha;
    }

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(jsonStr, 'utf-8').toString('base64'),
        branch: gh.branch,
        ...(sha ? { sha } : {}),
      }),
    });

    if (!putRes.ok) {
      const detail = await putRes.text();
      throw new Error(`GitHub save failed (${putRes.status}): ${detail}`);
    }
    return;
  }

  if (process.env.VERCEL) {
    throw new Error(
      'GitHub sync is not configured on Vercel yet. Please set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in Vercel Environment Variables.'
    );
  }

  await fs.mkdir(path.dirname(LOCAL_MENU_PATH), { recursive: true });
  await fs.writeFile(LOCAL_MENU_PATH, jsonStr, 'utf-8');
}

export async function saveUploadedImage(filename: string, base64Data: string): Promise<string> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '');
  const gh = getGitHubConfig();

  if (gh) {
    const repoPath = `public/uploads/${safeName}`;
    const apiUrl = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${repoPath}`;
    const headers = {
      Authorization: `Bearer ${gh.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `Upload menu photo ${safeName}`,
        content: base64Data,
        branch: gh.branch,
      }),
    });

    if (!putRes.ok) {
      const detail = await putRes.text();
      throw new Error(`GitHub image upload failed (${putRes.status}): ${detail}`);
    }

    // Serve through /api/image so it works immediately even for private GitHub repos
    return `/api/image?file=${encodeURIComponent(safeName)}`;
  }

  if (process.env.VERCEL) {
    throw new Error(
      'GitHub sync is not configured on Vercel yet. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in Vercel Environment Variables.'
    );
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, safeName), Buffer.from(base64Data, 'base64'));
  return `/uploads/${safeName}`;
}

export async function readUploadedImage(filename: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeName) return null;

  const ext = path.extname(safeName).toLowerCase();
  const contentType =
    ext === '.png'
      ? 'image/png'
      : ext === '.webp'
      ? 'image/webp'
      : 'image/jpeg';

  const gh = getGitHubConfig();
  if (gh) {
    const url = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/public/uploads/${encodeURIComponent(safeName)}?ref=${encodeURIComponent(gh.branch)}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${gh.token}`,
        Accept: 'application/vnd.github.raw+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      cache: 'no-store',
    });
    if (res.ok) {
      const arr = await res.arrayBuffer();
      return { buffer: Buffer.from(arr), contentType };
    }
  }

  try {
    const buffer = await fs.readFile(path.join(LOCAL_UPLOADS_DIR, safeName));
    return { buffer, contentType };
  } catch {
    return null;
  }
}
