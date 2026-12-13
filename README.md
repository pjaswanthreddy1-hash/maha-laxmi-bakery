# Maha Laxmi Bakery – Digital Menu & Live Admin Panel

Two links powered by **GitHub + Vercel only** (no extra database accounts required):

- **Customer Menu (`/`)** — Mobile-friendly digital menu with categories, Veg/Egg/Non-Veg filters, search, live cart, party/bulk booking, and direct WhatsApp ordering (`+91 99637 47473`).
- **Admin Panel (`/admin`)** — PIN/password-protected dashboard to **add items**, **edit prices/sizes**, **upload photos**, **delete items**, and **toggle In Stock / Out of Stock** with one tap. Changes update the live customer menu immediately.

---

## Run Locally

```bash
npm install
npm run dev
```

- Customer Menu: `http://localhost:3000/`
- Admin Panel: `http://localhost:3000/admin` (default local PIN: `1234`)

Locally, edits save straight into `data/menu.json` and uploaded photos save into `public/uploads/`.

---

## Deploy Live with GitHub + Vercel (Free)

### 1. Push this folder to a GitHub repository
Create a new repo on GitHub (public or private), e.g. `maha-laxmi-bakery`, then push:

```bash
git init
git add .
git commit -m "Initial Maha Laxmi Bakery digital menu"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/maha-laxmi-bakery.git
git push -u origin main
```

### 2. Create a GitHub Fine-Grained Token (so `/admin` can save live updates)
1. Go to GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Under **Repository access**, choose **Only select repositories** → pick `maha-laxmi-bakery`.
3. Under **Repository permissions** → **Contents**, choose **Read and write**.
4. Click **Generate token** and copy it.

### 3. Deploy on Vercel
1. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import `maha-laxmi-bakery`.
2. Before clicking Deploy (or in **Project Settings → Environment Variables**), add these 5 variables:

| Variable | Example Value |
| --- | --- |
| `ADMIN_PASSWORD` | Your secret Admin PIN/password (e.g. `mlb@2026`) |
| `SESSION_SECRET` | Any random long string (e.g. `9f8a7c6e5d4b3a2f1e0d9c8b7a6f5e4d`) |
| `GITHUB_TOKEN` | Your GitHub Fine-Grained Token from Step 2 |
| `GITHUB_OWNER` | Your GitHub username |
| `GITHUB_REPO` | `maha-laxmi-bakery` |

3. Click **Deploy**!

You will get two live links:
- **Share with customers (Instagram / WhatsApp / QR code):** `https://your-project.vercel.app/`
- **Keep private for bakery staff:** `https://your-project.vercel.app/admin`
