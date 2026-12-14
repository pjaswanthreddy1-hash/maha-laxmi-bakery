'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { StorageStatus } from '@/lib/storage';
import type {
  DietaryType,
  ItemVariant,
  MenuCategory,
  MenuData,
  MenuItem,
  StoreSettings,
} from '@/lib/types';
import { DietaryIcon } from './DietaryIcon';

interface AuthInfo {
  authenticated: boolean;
  storage: StorageStatus;
  usingDefaultPassword: boolean;
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || `item-${Date.now()}`
  );
}

async function compressImageFile(file: File, maxDim = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminPanel() {
  const [auth, setAuth] = useState<AuthInfo | null>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [menu, setMenu] = useState<MenuData | null>(null);
  const [tab, setTab] = useState<'items' | 'categories' | 'settings'>('items');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Item modal state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemCat, setItemCat] = useState('');
  const [itemDiet, setItemDiet] = useState<DietaryType>('egg');
  const [itemBadge, setItemBadge] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemImage, setItemImage] = useState('');
  const [itemInStock, setItemInStock] = useState(true);
  const [pricingMode, setPricingMode] = useState<'single' | 'variants'>('single');
  const [singlePrice, setSinglePrice] = useState('');
  const [variants, setVariants] = useState<ItemVariant[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<MenuCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catCallout, setCatCallout] = useState('');

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);

  const itemModalRef = useRef(itemModalOpen);
  const catModalRef = useRef(catModalOpen);
  const tabRef = useRef(tab);
  const lastBackRef = useRef(0);

  useEffect(() => {
    itemModalRef.current = itemModalOpen;
  }, [itemModalOpen]);
  useEffect(() => {
    catModalRef.current = catModalOpen;
  }, [catModalOpen]);
  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  const ensureBackGuard = () => {
    if (typeof window !== 'undefined' && !window.history.state?.mlbAdminGuard) {
      window.history.pushState(
        { mlbAdminGuard: true },
        '',
        window.location.pathname + window.location.search
      );
    }
  };

  // Handle mobile hardware / swipe Back button gracefully on Admin panel
  useEffect(() => {
    const baseUrl = window.location.pathname + window.location.search;
    if (!window.history.state?.mlbAdminGuard) {
      window.history.replaceState({ mlbAdminBase: true }, '', baseUrl);
    }

    // Push guard on first user gesture so Chrome Android does not skip it
    const onFirstGesture = () => {
      if (!window.history.state?.mlbAdminGuard) {
        window.history.pushState({ mlbAdminGuard: true }, '', baseUrl);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });

    const onPopState = () => {
      if (itemModalRef.current) {
        setItemModalOpen(false);
        window.history.pushState({ mlbAdminGuard: true }, '', baseUrl);
        return;
      }
      if (catModalRef.current) {
        setCatModalOpen(false);
        window.history.pushState({ mlbAdminGuard: true }, '', baseUrl);
        return;
      }
      if (tabRef.current !== 'items') {
        setTab('items');
        window.history.pushState({ mlbAdminGuard: true }, '', baseUrl);
        return;
      }
      const now = Date.now();
      if (now - lastBackRef.current < 2500) {
        window.history.back();
        return;
      }
      lastBackRef.current = now;
      setToast('Press back again to exit');
      setTimeout(
        () => setToast((prev) => (prev === 'Press back again to exit' ? null : prev)),
        2400
      );
      window.history.pushState({ mlbAdminGuard: true }, '', baseUrl);
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  const loadAll = async () => {
    const authRes = await fetch('/api/auth', { cache: 'no-store' });
    const authData = (await authRes.json()) as AuthInfo;
    setAuth(authData);
    if (authData.authenticated) {
      const menuRes = await fetch('/api/menu', { cache: 'no-store' });
      const menuData = (await menuRes.json()) as MenuData;
      setMenu(menuData);
      setSettingsDraft(menuData.settings);
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setLoginError(d.error || 'Incorrect PIN / password');
        return;
      }
      setPassword('');
      await loadAll();
    } catch {
      setLoginError('Network error. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setMenu(null);
    await loadAll();
  };

  const persistMenu = async (next: MenuData, commitMessage: string, successMsg: string) => {
    setSaving(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/menu', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: next, commitMessage }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: MenuData; error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save changes');
      }
      if (json.data) {
        setMenu(json.data);
        setSettingsDraft(json.data.settings);
      } else {
        setMenu(next);
      }
      showToast(successMsg);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      setErrorBanner(msg);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openAddItem = () => {
    if (!menu) return;
    setEditingItem(null);
    setItemName('');
    setItemCat(catFilter !== 'all' ? catFilter : menu.categories[0]?.id || '');
    setItemDiet('egg');
    setItemBadge('');
    setItemDesc('');
    setItemImage('/logo.png');
    setItemInStock(true);
    setPricingMode('single');
    setSinglePrice('');
    setVariants([
      { id: '500g', label: '500 g', price: 250 },
      { id: '1kg', label: '1 kg', price: 450 },
    ]);
    ensureBackGuard();
    setItemModalOpen(true);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCat(item.categoryId);
    setItemDiet(item.dietary);
    setItemBadge(item.badge || '');
    setItemDesc(item.description || '');
    setItemImage(item.image || '/logo.png');
    setItemInStock(item.inStock);
    if (item.variants && item.variants.length > 0) {
      setPricingMode('variants');
      setVariants(item.variants.map((v) => ({ ...v })));
      setSinglePrice(String(item.variants[0]?.price ?? ''));
    } else {
      setPricingMode('single');
      setSinglePrice(String(item.price ?? ''));
      setVariants([
        { id: '500g', label: '500 g', price: item.price ?? 250 },
        { id: '1kg', label: '1 kg', price: (item.price ?? 250) * 2 },
      ]);
    }
    ensureBackGuard();
    setItemModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorBanner(null);
    try {
      const dataUrl = await compressImageFile(file, 640);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, name: itemName || file.name }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Upload failed');
      }
      setItemImage(json.url);
      showToast('Photo uploaded!');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menu) return;
    if (!itemName.trim()) return;

    const cleanVariants =
      pricingMode === 'variants'
        ? variants
            .filter((v) => v.label.trim() && Number(v.price) > 0)
            .map((v, i) => ({
              id: v.id || slugify(v.label) || `v${i + 1}`,
              label: v.label.trim(),
              price: Number(v.price),
            }))
        : undefined;

    if (pricingMode === 'variants' && (!cleanVariants || cleanVariants.length === 0)) {
      setErrorBanner('Please add at least one size/weight with a valid price.');
      return;
    }

    const parsedSingle = Number(singlePrice);
    if (pricingMode === 'single' && (!Number.isFinite(parsedSingle) || parsedSingle <= 0)) {
      setErrorBanner('Please enter a valid price greater than 0.');
      return;
    }

    const newItem: MenuItem = {
      id: editingItem ? editingItem.id : `${slugify(itemName)}-${Date.now().toString(36)}`,
      name: itemName.trim(),
      categoryId: itemCat || menu.categories[0]?.id || 'cakes',
      dietary: itemDiet,
      badge: itemBadge.trim() || undefined,
      description: itemDesc.trim() || undefined,
      image: itemImage.trim() || '/logo.png',
      ...(pricingMode === 'variants' ? { variants: cleanVariants } : { price: parsedSingle }),
      inStock: itemInStock,
    };

    const nextItems = editingItem
      ? menu.items.map((it) => (it.id === editingItem.id ? newItem : it))
      : [newItem, ...menu.items];

    const ok = await persistMenu(
      { ...menu, items: nextItems },
      editingItem ? `Edit item: ${newItem.name}` : `Add item: ${newItem.name}`,
      editingItem ? `Updated "${newItem.name}"` : `Added "${newItem.name}"`
    );
    if (ok) setItemModalOpen(false);
  };

  const handleToggleStock = async (item: MenuItem) => {
    if (!menu || saving) return;
    const nextStatus = !item.inStock;
    const nextItems = menu.items.map((it) =>
      it.id === item.id ? { ...it, inStock: nextStatus } : it
    );
    await persistMenu(
      { ...menu, items: nextItems },
      `${nextStatus ? 'In stock' : 'Out of stock'}: ${item.name}`,
      `${item.name} marked ${nextStatus ? 'In Stock' : 'Out of Stock'}`
    );
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!menu || saving) return;
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    const nextItems = menu.items.filter((it) => it.id !== item.id);
    await persistMenu(
      { ...menu, items: nextItems },
      `Delete item: ${item.name}`,
      `Deleted "${item.name}"`
    );
  };

  // Category CRUD
  const openAddCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatSubtitle('');
    setCatCallout('');
    ensureBackGuard();
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: MenuCategory) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatSubtitle(cat.subtitle || '');
    setCatCallout(cat.callout || '');
    ensureBackGuard();
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menu || !catName.trim()) return;
    const nextCat: MenuCategory = {
      id: editingCat ? editingCat.id : slugify(catName),
      name: catName.trim(),
      subtitle: catSubtitle.trim() || undefined,
      callout: catCallout.trim() || undefined,
    };
    const nextCategories = editingCat
      ? menu.categories.map((c) => (c.id === editingCat.id ? nextCat : c))
      : [...menu.categories, nextCat];
    const ok = await persistMenu(
      { ...menu, categories: nextCategories },
      editingCat ? `Edit category: ${nextCat.name}` : `Add category: ${nextCat.name}`,
      editingCat ? `Updated "${nextCat.name}"` : `Added "${nextCat.name}"`
    );
    if (ok) setCatModalOpen(false);
  };

  const handleMoveCategory = async (idx: number, dir: -1 | 1) => {
    if (!menu || saving) return;
    const target = idx + dir;
    if (target < 0 || target >= menu.categories.length) return;
    const copy = [...menu.categories];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await persistMenu({ ...menu, categories: copy }, 'Reorder categories', 'Categories reordered');
  };

  const handleDeleteCategory = async (cat: MenuCategory) => {
    if (!menu || saving) return;
    const count = menu.items.filter((i) => i.categoryId === cat.id).length;
    if (count > 0) {
      setErrorBanner(
        `Move or delete the ${count} item(s) inside "${cat.name}" before deleting this category.`
      );
      return;
    }
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    const nextCategories = menu.categories.filter((c) => c.id !== cat.id);
    await persistMenu(
      { ...menu, categories: nextCategories },
      `Delete category: ${cat.name}`,
      `Deleted "${cat.name}"`
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menu || !settingsDraft) return;
    await persistMenu(
      { ...menu, settings: settingsDraft },
      'Update store settings',
      'Store settings saved!'
    );
  };

  const filteredItems = useMemo(() => {
    if (!menu) return [];
    const q = search.trim().toLowerCase();
    return menu.items.filter((it) => {
      if (catFilter !== 'all' && it.categoryId !== catFilter) return false;
      if (q && !it.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, search, catFilter]);

  const catNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    menu?.categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [menu]);

  // Loading state
  if (!auth) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <img src="/logo.png" alt="Maha Laxmi Bakery" />
          <h1>Loading Admin...</h1>
        </div>
      </div>
    );
  }

  // Login screen
  if (!auth.authenticated) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <img src="/logo.png" alt="Maha Laxmi Bakery" />
          <h1>Menu Manager</h1>
          <p>Sign in to add items, update prices &amp; toggle stock for Maha Laxmi Bakery.</p>

          {loginError && <div className="error-box">{loginError}</div>}

          <form onSubmit={handleLogin} className="field-grid">
            <div className="field" style={{ textAlign: 'left' }}>
              <label htmlFor="admin-pass">Admin PIN / Password</label>
              <input
                id="admin-pass"
                type="password"
                required
                autoFocus
                placeholder="Enter your PIN"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loginBusy}
              style={{ width: '100%', marginTop: 6 }}
            >
              <Lock size={16} /> {loginBusy ? 'Signing in...' : 'Unlock Admin Panel'}
            </button>
          </form>

          {auth.usingDefaultPassword && (
            <p style={{ fontSize: 11.5, marginTop: 14, color: '#7a5c3c' }}>
              Default PIN is <strong>1234</strong>. Change <code>ADMIN_PASSWORD</code> in Vercel
              Environment Variables before sharing your site.
            </p>
          )}

          <div style={{ marginTop: 16 }}>
            <a href="/" style={{ fontSize: 13, color: '#6f3314', fontWeight: 600 }}>
              ← Back to Customer Menu
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!menu) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <img src="/logo.png" alt="Maha Laxmi Bakery" />
          <h1>Loading Menu...</h1>
        </div>
      </div>
    );
  }

  const inStockCount = menu.items.filter((i) => i.inStock).length;
  const oosCount = menu.items.length - inStockCount;

  return (
    <div className="admin-shell">
      {toast && <div className="toast">{toast}</div>}

      <header className="admin-header">
        <div className="admin-header-inner">
          <div className="admin-brand">
            <img src="/logo.png" alt="Maha Laxmi Bakery" />
            <div>
              <h1>Maha Laxmi Bakery · Admin</h1>
              <p>Add, edit, delete &amp; manage stock live</p>
            </div>
          </div>

          <div className="admin-header-actions">
            {auth.storage.mode === 'github' ? (
              <span className="status-pill live" title={`Syncing to ${auth.storage.repo}`}>
                ● Live GitHub Sync
              </span>
            ) : auth.storage.isVercelWithoutGitHub ? (
              <span className="status-pill warn">⚠ Set GitHub Env Vars in Vercel</span>
            ) : (
              <span className="status-pill">● Local Storage Mode</span>
            )}

            <a href="/" target="_blank" rel="noopener noreferrer" className="admin-btn-outline">
              <ExternalLink size={14} /> Customer Menu
            </a>
            <button type="button" className="admin-btn-outline" onClick={handleLogout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        {errorBanner && (
          <div className="error-box" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              style={{ border: 'none', background: 'transparent', fontWeight: 700 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* STATS */}
        <div className="admin-stats">
          <div className="stat-box">
            <div className="stat-label">Total Items</div>
            <div className="stat-val">{menu.items.length}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">In Stock</div>
            <div className="stat-val green">{inStockCount}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Out of Stock</div>
            <div className="stat-val red">{oosCount}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Categories</div>
            <div className="stat-val">{menu.categories.length}</div>
          </div>
        </div>

        {/* TABS + PRIMARY ACTION */}
        <div className="admin-toolbar">
          <div className="admin-tabs">
            <button
              type="button"
              className={`admin-tab ${tab === 'items' ? 'active' : ''}`}
              onClick={() => setTab('items')}
            >
              Menu Items ({menu.items.length})
            </button>
            <button
              type="button"
              className={`admin-tab ${tab === 'categories' ? 'active' : ''}`}
              onClick={() => {
                ensureBackGuard();
                setTab('categories');
              }}
            >
              Categories ({menu.categories.length})
            </button>
            <button
              type="button"
              className={`admin-tab ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => {
                ensureBackGuard();
                setTab('settings');
              }}
            >
              Store Info
            </button>
          </div>

          {tab === 'items' && (
            <button type="button" className="btn-primary" onClick={openAddItem}>
              <Plus size={16} /> Add New Item
            </button>
          )}
          {tab === 'categories' && (
            <button type="button" className="btn-primary" onClick={openAddCategory}>
              <Plus size={16} /> Add Category
            </button>
          )}
        </div>

        {/* ITEMS TAB */}
        {tab === 'items' && (
          <>
            <div className="filter-bar" style={{ padding: '0 0 14px' }}>
              <div className="search-wrap" style={{ maxWidth: 320 }}>
                <Search size={15} className="search-icon" />
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search items..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 999,
                  background: 'var(--card)',
                  padding: '6px 14px',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <option value="all">All Categories</option>
                {menu.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-list">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`admin-item-card ${!item.inStock ? 'oos' : ''}`}
                >
                  <div className="admin-item-top">
                    <img
                      src={item.image || '/logo.png'}
                      alt={item.name}
                      className="admin-item-img"
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="card-title-row">
                        <DietaryIcon type={item.dietary} />
                        <strong style={{ fontSize: 14, lineHeight: 1.3 }}>{item.name}</strong>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                        {catNameMap[item.categoryId] || item.categoryId}
                        {item.badge ? ` · ${item.badge}` : ''}
                      </div>
                      <div style={{ marginTop: 5, fontSize: 13.5, fontWeight: 700, color: 'var(--accent)' }}>
                        {item.variants && item.variants.length > 0
                          ? item.variants.map((v) => `${v.label}: ₹${v.price}`).join('  |  ')
                          : `₹${item.price ?? 0}/-`}
                      </div>
                    </div>
                  </div>

                  <div className="admin-item-actions">
                    <button
                      type="button"
                      disabled={saving}
                      className={`stock-toggle ${item.inStock ? 'in' : 'out'}`}
                      onClick={() => handleToggleStock(item)}
                      title="Click to toggle stock availability"
                    >
                      {item.inStock ? (
                        <>
                          <CheckCircle2 size={14} /> In Stock
                        </>
                      ) : (
                        <>
                          <XCircle size={14} /> Out of Stock
                        </>
                      )}
                    </button>

                    <div className="icon-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={saving}
                        onClick={() => openEditItem(item)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        disabled={saving}
                        onClick={() => handleDeleteItem(item)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* CATEGORIES TAB */}
        {tab === 'categories' && (
          <div className="field-grid">
            {menu.categories.map((cat, idx) => {
              const count = menu.items.filter((i) => i.categoryId === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="admin-item-card"
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
                >
                  <div>
                    <strong style={{ fontSize: 15 }}>{cat.name}</strong>
                    <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 8 }}>
                      ({count} {count === 1 ? 'item' : 'items'})
                    </span>
                    {cat.subtitle && (
                      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                        {cat.subtitle}
                      </p>
                    )}
                    {cat.callout && (
                      <p style={{ fontSize: 11.5, color: 'var(--accent)', marginTop: 2 }}>
                        Banner: {cat.callout}
                      </p>
                    )}
                  </div>
                  <div className="icon-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={saving || idx === 0}
                      onClick={() => handleMoveCategory(idx, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={saving || idx === menu.categories.length - 1}
                      onClick={() => handleMoveCategory(idx, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={saving}
                      onClick={() => openEditCategory(cat)}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      disabled={saving}
                      onClick={() => handleDeleteCategory(cat)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && settingsDraft && (
          <form
            onSubmit={handleSaveSettings}
            className="admin-item-card"
            style={{ maxWidth: 640, padding: 20 }}
          >
            <h2 style={{ fontFamily: 'var(--font-playfair), serif', fontSize: 21, color: 'var(--forest)' }}>
              Bakery Information
            </h2>
            <div className="field-grid two-col">
              <div className="field">
                <label>Bakery Name</label>
                <input
                  value={settingsDraft.name}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Subtitle</label>
                <input
                  value={settingsDraft.subtitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, subtitle: e.target.value })}
                />
              </div>
            </div>

            <div className="field-grid two-col">
              <div className="field">
                <label>WhatsApp Number (digits with country code)</label>
                <input
                  value={settingsDraft.whatsapp}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })}
                  placeholder="919963747473"
                />
              </div>
              <div className="field">
                <label>Instagram Handle (optional)</label>
                <input
                  value={settingsDraft.instagram || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, instagram: e.target.value })
                  }
                  placeholder="@mahalaxmibakery"
                />
              </div>
            </div>

            <div className="field">
              <label>Hero Tagline (Cursive)</label>
              <input
                value={settingsDraft.tagline1}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline1: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Hero Subtitle</label>
              <input
                value={settingsDraft.tagline2}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline2: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Delivery / Pickup Note</label>
              <input
                value={settingsDraft.deliveryNote}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, deliveryNote: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label>Shop Address</label>
              <textarea
                rows={2}
                value={settingsDraft.address}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
              />
            </div>

            <div className="field">
              <label>FSSAI License No.</label>
              <input
                value={settingsDraft.fssai}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, fssai: e.target.value })}
              />
            </div>

            <div>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Store Info'}
              </button>
            </div>
          </form>
        )}
      </main>

      {/* ADD / EDIT ITEM MODAL */}
      {itemModalOpen && (
        <div className="modal-backdrop" onClick={() => setItemModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="modal-title">{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setItemModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="field-grid">
              {/* PHOTO UPLOAD */}
              <div className="field">
                <label>Product Photo</label>
                <div className="upload-box">
                  <img
                    src={itemImage || '/logo.png'}
                    alt="Preview"
                    className="upload-preview"
                  />
                  <div style={{ flex: 1 }}>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus size={14} />{' '}
                      {uploading ? 'Uploading...' : 'Upload Photo from Phone / PC'}
                    </button>
                    <input
                      type="text"
                      placeholder="Or paste image path / URL"
                      value={itemImage}
                      onChange={(e) => setItemImage(e.target.value)}
                      style={{ marginTop: 6, fontSize: 12, padding: '6px 9px' }}
                    />
                  </div>
                </div>
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <label>Item Name *</label>
                  <input
                    required
                    placeholder="e.g. Paneer Puff"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Category *</label>
                  <select value={itemCat} onChange={(e) => setItemCat(e.target.value)}>
                    {menu.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <label>Dietary Type</label>
                  <div className="radio-chips">
                    {(['veg', 'egg', 'non-veg'] as DietaryType[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`radio-chip ${itemDiet === d ? 'selected' : ''}`}
                        onClick={() => setItemDiet(d)}
                      >
                        {d === 'veg' ? '🟢 Veg' : d === 'egg' ? '🥚 Egg' : '🔺 Non-Veg'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label>Badge (optional)</label>
                  <input
                    placeholder="e.g. Bestseller, Special, New"
                    value={itemBadge}
                    onChange={(e) => setItemBadge(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label>Short Description (optional)</label>
                <input
                  placeholder="Short tasty description shown under the item name"
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                />
              </div>

              {/* PRICING MODE */}
              <div className="field">
                <label>Pricing Type</label>
                <div className="radio-chips">
                  <button
                    type="button"
                    className={`radio-chip ${pricingMode === 'single' ? 'selected' : ''}`}
                    onClick={() => setPricingMode('single')}
                  >
                    Single Price
                  </button>
                  <button
                    type="button"
                    className={`radio-chip ${pricingMode === 'variants' ? 'selected' : ''}`}
                    onClick={() => setPricingMode('variants')}
                  >
                    Multiple Sizes (e.g. 500g / 1 kg)
                  </button>
                </div>
              </div>

              {pricingMode === 'single' ? (
                <div className="field">
                  <label>Price (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 30"
                    value={singlePrice}
                    onChange={(e) => setSinglePrice(e.target.value)}
                  />
                </div>
              ) : (
                <div className="field">
                  <label>Size / Weight Options</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {variants.map((v, i) => (
                      <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          placeholder="Label (e.g. 500 g)"
                          value={v.label}
                          onChange={(e) => {
                            const next = [...variants];
                            next[i] = { ...v, label: e.target.value };
                            setVariants(next);
                          }}
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Price ₹"
                          value={v.price || ''}
                          onChange={(e) => {
                            const next = [...variants];
                            next[i] = { ...v, price: Number(e.target.value) };
                            setVariants(next);
                          }}
                          style={{ maxWidth: 120 }}
                        />
                        {variants.length > 1 && (
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => setVariants(variants.filter((_, idx) => idx !== i))}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={() =>
                        setVariants([
                          ...variants,
                          { id: `v${Date.now()}`, label: '', price: 0 },
                        ])
                      }
                    >
                      <Plus size={14} /> Add Size Option
                    </button>
                  </div>
                </div>
              )}

              <div className="field">
                <label>Availability</label>
                <div className="radio-chips">
                  <button
                    type="button"
                    className={`radio-chip ${itemInStock ? 'selected' : ''}`}
                    onClick={() => setItemInStock(true)}
                  >
                    ✓ In Stock
                  </button>
                  <button
                    type="button"
                    className={`radio-chip ${!itemInStock ? 'selected' : ''}`}
                    onClick={() => setItemInStock(false)}
                  >
                    ✕ Out of Stock
                  </button>
                </div>
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn-primary" disabled={saving || uploading}>
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Item to Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {catModalOpen && (
        <div className="modal-backdrop" onClick={() => setCatModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="modal-title">
                {editingCat ? 'Edit Category' : 'Add Category'}
              </h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setCatModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="field-grid">
              <div className="field">
                <label>Category Name *</label>
                <input
                  required
                  placeholder="e.g. Cookies & Biscuits"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Subtitle (optional)</label>
                <input
                  placeholder="e.g. Freshly baked homemade biscuits"
                  value={catSubtitle}
                  onChange={(e) => setCatSubtitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Highlight Pill Banner (optional)</label>
                <input
                  placeholder="e.g. Custom Birthday Cakes Available"
                  value={catCallout}
                  onChange={(e) => setCatCallout(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingCat ? 'Save Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
