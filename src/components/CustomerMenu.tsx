'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { DietaryType, MenuData, MenuItem } from '@/lib/types';
import { DietaryIcon } from './DietaryIcon';

interface CartEntry {
  key: string;
  itemId: string;
  name: string;
  variantLabel?: string;
  price: number;
  image: string;
  qty: number;
}

const OCCASIONS = [
  { emoji: '🎂', label: 'Birthday' },
  { emoji: '💍', label: 'Engagement' },
  { emoji: '🎉', label: 'Anniversary' },
  { emoji: '👶', label: 'Baby Shower' },
  { emoji: '🏢', label: 'Office Event' },
  { emoji: '💼', label: 'Corporate' },
  { emoji: '🥂', label: 'Get-together' },
  { emoji: '🎊', label: 'Party' },
  { emoji: '✨', label: 'Other' },
];

const DELIVERY_MODES = [
  { id: 'Uber / Rapido Rider', label: '🛵 Uber / Rapido Rider' },
  { id: 'Local Delivery', label: '🚚 Local Delivery' },
  { id: 'Store Pickup', label: '🏪 Store Pickup' },
];

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

function WhatsAppIcon({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16.004c0 2.352.616 4.647 1.787 6.672L2.667 29.333l6.83-1.79a13.28 13.28 0 0 0 6.507 1.694h.005c7.362 0 13.324-5.973 13.324-13.333 0-3.562-1.388-6.912-3.908-9.43a13.25 13.25 0 0 0-9.421-3.807Zm0 24.32h-.004a11.06 11.06 0 0 1-5.641-1.546l-.405-.24-4.053 1.062 1.081-3.952-.264-.42a11.035 11.035 0 0 1-1.695-5.887c0-6.114 4.974-11.088 11.093-11.088 2.961 0 5.744 1.154 7.837 3.249a11.02 11.02 0 0 1 3.243 7.844c-.002 6.114-4.977 11.088-11.196 11.088Zm6.082-8.304c-.333-.167-1.973-.974-2.279-1.085-.306-.111-.528-.167-.751.167-.222.334-.862 1.085-1.056 1.307-.195.223-.39.25-.723.084-.333-.167-1.407-.519-2.68-1.654-.991-.884-1.66-1.976-1.855-2.31-.195-.334-.021-.514.146-.68.15-.15.333-.39.5-.584.167-.195.222-.334.333-.556.111-.223.056-.417-.028-.584-.083-.167-.751-1.808-1.029-2.476-.271-.651-.546-.563-.751-.573-.194-.01-.417-.012-.639-.012-.222 0-.584.083-.89.417-.306.334-1.167 1.14-1.167 2.781 0 1.641 1.195 3.226 1.362 3.449.167.222 2.352 3.591 5.698 5.036.796.344 1.417.549 1.901.703.799.254 1.526.218 2.101.132.641-.096 1.973-.807 2.251-1.586.278-.779.278-1.446.195-1.586-.083-.139-.306-.222-.639-.389Z" />
    </svg>
  );
}

export function CustomerMenu({ initialData }: { initialData: MenuData }) {
  const [menu, setMenu] = useState<MenuData>(initialData);
  const [activeNav, setActiveNav] = useState<string>(initialData.categories[0]?.id || 'cakes');
  const [dietFilter, setDietFilter] = useState<'all' | DietaryType>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [modal, setModal] = useState<'none' | 'cart' | 'party' | 'query'>('none');
  const [toast, setToast] = useState<string | null>(null);

  const modalRef = useRef(modal);
  const searchRef = useRef(search);
  const dietRef = useRef(dietFilter);
  const lastBackRef = useRef(0);

  useEffect(() => {
    modalRef.current = modal;
  }, [modal]);
  useEffect(() => {
    searchRef.current = search;
  }, [search]);
  useEffect(() => {
    dietRef.current = dietFilter;
  }, [dietFilter]);

  const ensureBackGuard = () => {
    if (typeof window !== 'undefined' && !window.history.state?.mlbGuard) {
      window.history.pushState({ mlbGuard: true }, '', window.location.pathname + window.location.search);
    }
  };

  const openModal = (next: 'cart' | 'party' | 'query') => {
    ensureBackGuard();
    setModal(next);
  };

  // Handle mobile hardware / swipe Back button gracefully
  useEffect(() => {
    const baseUrl = window.location.pathname + window.location.search;
    if (!window.history.state?.mlbGuard) {
      window.history.replaceState({ mlbBase: true }, '', baseUrl);
    }

    // Push guard on first user gesture so Chrome Android does not skip it
    const onFirstGesture = () => {
      if (!window.history.state?.mlbGuard) {
        window.history.pushState({ mlbGuard: true }, '', baseUrl);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });

    const onPopState = () => {
      if (modalRef.current !== 'none') {
        setModal('none');
        window.history.pushState({ mlbGuard: true }, '', baseUrl);
        return;
      }
      if (searchRef.current.trim() !== '' || dietRef.current !== 'all') {
        setSearch('');
        setDietFilter('all');
        setToast('Cleared filters');
        setTimeout(() => setToast((prev) => (prev === 'Cleared filters' ? null : prev)), 1800);
        window.history.pushState({ mlbGuard: true }, '', baseUrl);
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
      window.history.pushState({ mlbGuard: true }, '', baseUrl);
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // Order form state
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [deliveryMode, setDeliveryMode] = useState(DELIVERY_MODES[0].id);
  const [custAddress, setCustAddress] = useState('');
  const [custNote, setCustNote] = useState('');

  // Party booking state
  const [occasion, setOccasion] = useState('Birthday');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyGuests, setPartyGuests] = useState('');
  const [partyBudget, setPartyBudget] = useState('');
  const [partyVenue, setPartyVenue] = useState('');
  const [partyDetails, setPartyDetails] = useState('');

  // Query state
  const [queryName, setQueryName] = useState('');
  const [queryPhone, setQueryPhone] = useState('');
  const [queryText, setQueryText] = useState('');

  // Refresh live menu on mount so edits from /admin reflect immediately
  useEffect(() => {
    let active = true;
    fetch('/api/menu', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((fresh: MenuData | null) => {
        if (active && fresh && Array.isArray(fresh.items)) {
          setMenu(fresh);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Scroll-spy for category pills
  useEffect(() => {
    const ids = [...menu.categories.map((c) => c.id), 'party'];
    const handleScroll = () => {
      let current = ids[0] || '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 165) {
          current = id;
        }
      }
      if (current) setActiveNav(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [menu.categories]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2200);
  };

  const updateCart = (entry: Omit<CartEntry, 'qty'>, delta: number) => {
    setCart((prev) => {
      const existing = prev[entry.key];
      const nextQty = (existing?.qty || 0) + delta;
      const copy = { ...prev };
      if (nextQty <= 0) {
        delete copy[entry.key];
      } else {
        copy[entry.key] = { ...entry, qty: nextQty };
      }
      return copy;
    });
    if (delta > 0) {
      showToast(`Added ${entry.name}${entry.variantLabel ? ` (${entry.variantLabel})` : ''}`);
    }
  };

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const totalCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  );
  const totalPrice = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cartItems]
  );

  const filteredItemsByCat = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map: Record<string, MenuItem[]> = {};
    for (const cat of menu.categories) {
      map[cat.id] = menu.items.filter((item) => {
        if (item.categoryId !== cat.id) return false;
        if (dietFilter !== 'all' && item.dietary !== dietFilter) return false;
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !(item.description || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    }
    return map;
  }, [menu.categories, menu.items, dietFilter, search]);

  const totalVisibleItems = useMemo(
    () => Object.values(filteredItemsByCat).reduce((sum, arr) => sum + arr.length, 0),
    [filteredItemsByCat]
  );

  const openWhatsApp = (text: string) => {
    const num = menu.settings.whatsapp.replace(/\D/g, '');
    const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cartItems.length) return;
    if (!custName.trim() || !custPhone.trim()) {
      showToast('Please enter your name and phone number');
      return;
    }

    const lines = [
      `🧁 *New Order – ${menu.settings.name}*`,
      '',
      ...cartItems.map(
        (c, idx) =>
          `${idx + 1}. ${c.name}${c.variantLabel ? ` (${c.variantLabel})` : ''} × ${c.qty} = ₹${
            c.price * c.qty
          }`
      ),
      '',
      `*Grand Total: ₹${totalPrice}/-*`,
      '',
      `👤 *Name:* ${custName.trim()}`,
      `📞 *Phone:* ${custPhone.trim()}`,
      `🚚 *Option:* ${deliveryMode}`,
      custAddress.trim() ? `📍 *Address / Landmark:* ${custAddress.trim()}` : '',
      custNote.trim() ? `📝 *Note / Customization:* ${custNote.trim()}` : '',
    ].filter(Boolean);

    openWhatsApp(lines.join('\n'));
  };

  const handlePartySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim() || !partyPhone.trim()) {
      showToast('Please enter your name and phone number');
      return;
    }

    const lines = [
      `🎉 *Party / Bulk Order Booking – ${menu.settings.name}*`,
      '',
      `🎊 *Occasion:* ${occasion}`,
      eventDate ? `📅 *Date:* ${eventDate}${eventTime ? ` at ${eventTime}` : ''}` : '',
      `👤 *Name:* ${partyName.trim()}`,
      `📞 *Phone:* ${partyPhone.trim()}`,
      partyGuests.trim() ? `👥 *No. of People:* ${partyGuests.trim()}` : '',
      partyBudget.trim() ? `💰 *Approx. Budget:* ₹${partyBudget.trim()}` : '',
      partyVenue.trim() ? `📍 *Venue / Address:* ${partyVenue.trim()}` : '',
      partyDetails.trim() ? `🍰 *Items / Customization:* ${partyDetails.trim()}` : '',
    ].filter(Boolean);

    openWhatsApp(lines.join('\n'));
  };

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim()) {
      showToast('Please write your query');
      return;
    }

    const lines = [
      `💬 *Customer Query – ${menu.settings.name}*`,
      queryName.trim() ? `👤 *Name:* ${queryName.trim()}` : '',
      queryPhone.trim() ? `📞 *Phone:* ${queryPhone.trim()}` : '',
      `❓ *Query:* ${queryText.trim()}`,
    ].filter(Boolean);

    openWhatsApp(lines.join('\n'));
  };

  const waQuickUrl = `https://wa.me/${menu.settings.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Hi ${menu.settings.name}, I have a query about your menu.`
  )}`;

  return (
    <>
      {toast && <div className="toast">{toast}</div>}

      {/* HERO */}
      <header className="hero">
        <div className="hero-inner">
          <div className="hero-logo-wrap">
            <img
              src="/logo.png"
              alt={`${menu.settings.name} – ${menu.settings.subtitle}`}
              className="hero-logo"
            />
          </div>
          <p className="hero-script">{menu.settings.tagline1}</p>
          <p className="hero-sub">{menu.settings.tagline2}</p>
          <div className="hero-meta">
            <span className="hero-chip">
              <MapPin size={13} /> Chanda Nagar, Hyderabad
            </span>
            <a href={waQuickUrl} target="_blank" rel="noopener noreferrer" className="hero-chip">
              <Phone size={13} /> {formatPhone(menu.settings.whatsapp)}
            </a>
          </div>
        </div>
      </header>

      {/* STICKY NAVIGATION + FILTERS */}
      <nav className="sticky-nav" aria-label="Menu categories">
        <div className="nav-pills">
          {menu.categories.map((cat) => (
            <a
              key={cat.id}
              href={`#${cat.id}`}
              className={`nav-pill ${activeNav === cat.id ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveNav(cat.id);
                document.getElementById(cat.id)?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {cat.name}
            </a>
          ))}
          <a
            href="#party"
            className={`nav-pill ${activeNav === 'party' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setActiveNav('party');
              document.getElementById('party')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Party Orders
          </a>
        </div>

        <div className="filter-bar">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Search cakes, puffs, pastries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search menu"
            />
          </div>

          <div className="diet-chips" role="group" aria-label="Dietary filters">
            <button
              type="button"
              className={`diet-chip ${dietFilter === 'all' ? 'active' : ''}`}
              onClick={() => setDietFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`diet-chip ${dietFilter === 'veg' ? 'active' : ''}`}
              onClick={() => setDietFilter(dietFilter === 'veg' ? 'all' : 'veg')}
            >
              <DietaryIcon type="veg" /> Veg
            </button>
            <button
              type="button"
              className={`diet-chip ${dietFilter === 'egg' ? 'active' : ''}`}
              onClick={() => setDietFilter(dietFilter === 'egg' ? 'all' : 'egg')}
            >
              <DietaryIcon type="egg" /> Egg
            </button>
            <button
              type="button"
              className={`diet-chip ${dietFilter === 'non-veg' ? 'active' : ''}`}
              onClick={() => setDietFilter(dietFilter === 'non-veg' ? 'all' : 'non-veg')}
            >
              <DietaryIcon type="non-veg" /> Non-Veg
            </button>
          </div>
        </div>
      </nav>

      {/* MENU CONTENT */}
      <main className="container">
        {totalVisibleItems === 0 ? (
          <div className="empty-state">
            <p style={{ fontSize: 16, fontWeight: 600 }}>No matching items found</p>
            <p style={{ fontSize: 13, marginTop: 4 }}>
              Try clearing your search or switching the dietary filter.
            </p>
          </div>
        ) : (
          menu.categories.map((cat) => {
            const items = filteredItemsByCat[cat.id] || [];
            if (!items.length) return null;

            return (
              <section key={cat.id} id={cat.id} className="menu-section">
                <div className="section-head">
                  <h2 className="section-title">{cat.name}</h2>
                  <div className="section-line" />
                </div>
                {cat.subtitle && <p className="section-sub">{cat.subtitle}</p>}
                {cat.callout && <div className="section-callout">🎂 {cat.callout}</div>}

                <div className="menu-grid">
                  {items.map((item) => {
                    const hasVariants = Boolean(item.variants && item.variants.length > 0);
                    const itemInCart = hasVariants
                      ? item.variants!.some((v) => Boolean(cart[`${item.id}:${v.id}`]))
                      : Boolean(cart[item.id]);

                    return (
                      <article
                        key={item.id}
                        className={`card ${hasVariants ? 'variant-card' : ''} ${
                          itemInCart ? 'in-cart' : ''
                        } ${!item.inStock ? 'out-of-stock' : ''}`}
                      >
                        <div className="card-img-wrap">
                          <img
                            src={item.image || '/logo.png'}
                            alt={item.name}
                            className="card-img"
                            loading="lazy"
                          />
                          {item.badge && item.inStock && (
                            <span className="card-badge">{item.badge}</span>
                          )}
                        </div>

                        <div className="card-body">
                          <div className="card-title-row">
                            <DietaryIcon type={item.dietary} />
                            <h3 className="card-name">{item.name}</h3>
                          </div>
                          {item.description && <p className="card-desc">{item.description}</p>}

                          {hasVariants ? (
                            <div className="variant-list">
                              {item.variants!.map((v) => {
                                const key = `${item.id}:${v.id}`;
                                const qty = cart[key]?.qty || 0;
                                return (
                                  <div key={v.id} className="variant-row">
                                    <div className="variant-info">
                                      <span className="variant-label">{v.label}</span>
                                      <span className="variant-price">₹{v.price}/-</span>
                                    </div>
                                    {!item.inStock ? (
                                      <span className="oos-pill">Out of Stock</span>
                                    ) : qty > 0 ? (
                                      <div className="stepper">
                                        <button
                                          type="button"
                                          aria-label={`Remove one ${item.name} ${v.label}`}
                                          onClick={() =>
                                            updateCart(
                                              {
                                                key,
                                                itemId: item.id,
                                                name: item.name,
                                                variantLabel: v.label,
                                                price: v.price,
                                                image: item.image,
                                              },
                                              -1
                                            )
                                          }
                                        >
                                          −
                                        </button>
                                        <span>{qty}</span>
                                        <button
                                          type="button"
                                          aria-label={`Add one ${item.name} ${v.label}`}
                                          onClick={() =>
                                            updateCart(
                                              {
                                                key,
                                                itemId: item.id,
                                                name: item.name,
                                                variantLabel: v.label,
                                                price: v.price,
                                                image: item.image,
                                              },
                                              1
                                            )
                                          }
                                        >
                                          +
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        className="add-btn"
                                        onClick={() =>
                                          updateCart(
                                            {
                                              key,
                                              itemId: item.id,
                                              name: item.name,
                                              variantLabel: v.label,
                                              price: v.price,
                                              image: item.image,
                                            },
                                            1
                                          )
                                        }
                                      >
                                        + Add
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="card-bottom">
                              <span className="price">₹{item.price ?? 0}/-</span>
                              {!item.inStock ? (
                                <span className="oos-pill">Out of Stock</span>
                              ) : (cart[item.id]?.qty || 0) > 0 ? (
                                <div className="stepper">
                                  <button
                                    type="button"
                                    aria-label={`Remove one ${item.name}`}
                                    onClick={() =>
                                      updateCart(
                                        {
                                          key: item.id,
                                          itemId: item.id,
                                          name: item.name,
                                          price: item.price ?? 0,
                                          image: item.image,
                                        },
                                        -1
                                      )
                                    }
                                  >
                                    −
                                  </button>
                                  <span>{cart[item.id].qty}</span>
                                  <button
                                    type="button"
                                    aria-label={`Add one ${item.name}`}
                                    onClick={() =>
                                      updateCart(
                                        {
                                          key: item.id,
                                          itemId: item.id,
                                          name: item.name,
                                          price: item.price ?? 0,
                                          image: item.image,
                                        },
                                        1
                                      )
                                    }
                                  >
                                    +
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="add-btn"
                                  onClick={() =>
                                    updateCart(
                                      {
                                        key: item.id,
                                        itemId: item.id,
                                        name: item.name,
                                        price: item.price ?? 0,
                                        image: item.image,
                                      },
                                      1
                                    )
                                  }
                                >
                                  + Add
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}

        {/* PARTY ORDERS PROMO */}
        <section id="party" className="party-card">
          <div className="party-eyebrow">WE TAKE ALL</div>
          <h2 className="party-title">Party &amp; Bulk Orders!</h2>
          <p className="party-sub">
            Custom birthday cakes, party snacks &amp; fresh puffs baked on order for every occasion
          </p>
          <div className="occasion-chips">
            {OCCASIONS.slice(0, 7).map((o) => (
              <span key={o.label} className="occasion-chip">
                {o.emoji} {o.label}
              </span>
            ))}
          </div>
          <p className="party-note">
            Tell us your theme, guest count &amp; budget — we&apos;ll bake it fresh just for you!
          </p>
          <div className="party-actions">
            <button type="button" className="btn-primary" onClick={() => openModal('party')}>
              <Calendar size={16} /> Book Party Order
            </button>
            <button type="button" className="btn-wa" onClick={() => openModal('query')}>
              <MessageCircle size={16} /> Send Query
            </button>
          </div>
        </section>

        {/* HOW TO ORDER */}
        <section className="menu-section" style={{ marginBottom: 8 }}>
          <div className="section-head">
            <h2 className="section-title">How to Order</h2>
            <div className="section-line" />
          </div>
          <div className="how-grid">
            <div className="how-card">
              <div className="how-icon">📱</div>
              <div className="how-title">1. Add to Cart &amp; Send on WhatsApp</div>
              <p className="how-desc">
                Pick your cakes, puffs &amp; pastries and send your order directly on WhatsApp.
              </p>
            </div>
            <div className="how-card">
              <div className="how-icon">📍</div>
              <div className="how-title">2. Share Location or Pickup Time</div>
              <p className="how-desc">
                Send your current location for delivery or let us know when you&apos;ll drop by.
              </p>
            </div>
            <div className="how-card">
              <div className="how-icon">🛵</div>
              <div className="how-title">3. Flexible Delivery or Store Pickup</div>
              <p className="how-desc">
                Uber / Rapido rider, local delivery, or quick store pickup at Chanda Nagar.{' '}
                <span className="how-highlight">Rider charges apply on delivery.</span>
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-brand">{menu.settings.name.toUpperCase()}</div>
        <div className="footer-sub">{menu.settings.subtitle}</div>
        <p className="footer-addr">{menu.settings.address}</p>
        {menu.settings.fssai && (
          <p className="footer-fssai">FSSAI License No: {menu.settings.fssai}</p>
        )}
        <div className="footer-links">
          <a href={waQuickUrl} target="_blank" rel="noopener noreferrer">
            WhatsApp: {formatPhone(menu.settings.whatsapp)}
          </a>
          {menu.settings.instagram && (
            <a
              href={`https://instagram.com/${menu.settings.instagram.replace(/^@/, '')}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram: @{menu.settings.instagram.replace(/^@/, '')}
            </a>
          )}
        </div>
      </footer>

      {/* FLOATING WHATSAPP FAB */}
      <a
        href={waQuickUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-fab"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
      >
        <WhatsAppIcon size={30} />
      </a>

      {/* FLOATING CART BUTTON */}
      {totalCount > 0 && (
        <button type="button" className="cart-fab" onClick={() => openModal('cart')}>
          <ShoppingBag size={18} />
          <span>Cart</span>
          <span className="cart-count">{totalCount}</span>
          <span>₹{totalPrice}</span>
        </button>
      )}

      {/* CART MODAL */}
      {modal === 'cart' && (
        <div className="modal-backdrop" onClick={() => setModal('none')}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="modal-title">🛒 Your Order</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setModal('none')}
                aria-label="Close cart"
              >
                <X size={18} />
              </button>
            </div>

            {cartItems.length === 0 ? (
              <p className="empty-state">Your cart is empty.</p>
            ) : (
              <>
                <div>
                  {cartItems.map((item) => (
                    <div key={item.key} className="cart-item-row">
                      <img src={item.image || '/logo.png'} alt={item.name} className="cart-thumb" />
                      <div className="cart-item-info">
                        <div className="cart-item-name">
                          {item.name}
                          {item.variantLabel ? ` (${item.variantLabel})` : ''}
                        </div>
                        <div className="cart-item-meta">
                          ₹{item.price} × {item.qty} = <strong>₹{item.price * item.qty}</strong>
                        </div>
                      </div>
                      <div className="stepper">
                        <button type="button" onClick={() => updateCart(item, -1)}>
                          −
                        </button>
                        <span>{item.qty}</span>
                        <button type="button" onClick={() => updateCart(item, 1)}>
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-total-bar">
                  <span>Grand Total</span>
                  <span className="cart-total-val">₹{totalPrice}/-</span>
                </div>

                <form onSubmit={handleOrderSubmit}>
                  <div className="field-grid two-col" style={{ marginBottom: 10 }}>
                    <div className="field">
                      <label htmlFor="cust-name">Your Name *</label>
                      <input
                        id="cust-name"
                        required
                        placeholder="e.g. Ravi Kumar"
                        value={custName}
                        onChange={(e) => setCustName(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="cust-phone">Phone Number *</label>
                      <input
                        id="cust-phone"
                        required
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={custPhone}
                        onChange={(e) => setCustPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field" style={{ marginBottom: 10 }}>
                    <label>Delivery / Pickup Option</label>
                    <div className="radio-chips">
                      {DELIVERY_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className={`radio-chip ${deliveryMode === m.id ? 'selected' : ''}`}
                          onClick={() => setDeliveryMode(m.id)}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-grid">
                    {deliveryMode !== 'Store Pickup' && (
                      <div className="field">
                        <label htmlFor="cust-addr">Delivery Address / Landmark</label>
                        <input
                          id="cust-addr"
                          placeholder="House no., street, landmark"
                          value={custAddress}
                          onChange={(e) => setCustAddress(e.target.value)}
                        />
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="cust-note">Cake Message / Special Note (optional)</label>
                      <textarea
                        id="cust-note"
                        rows={2}
                        placeholder="e.g. Write 'Happy Birthday Arjun' on the cake"
                        value={custNote}
                        onChange={(e) => setCustNote(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="modal-notice">
                    🛵 {menu.settings.deliveryNote}. Delivery / rider charges apply as per distance;
                    Store Pickup is free at Chanda Nagar.
                  </div>

                  <div className="modal-actions">
                    <button type="submit" className="btn-wa">
                      <WhatsAppIcon size={19} /> Send Order on WhatsApp
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        setCart({});
                        setModal('none');
                      }}
                    >
                      Clear Cart
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* PARTY BOOKING MODAL */}
      {modal === 'party' && (
        <div className="modal-backdrop" onClick={() => setModal('none')}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="modal-title">📅 Book Party / Bulk Order</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setModal('none')}
                aria-label="Close party modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePartySubmit} className="field-grid">
              <div className="field">
                <label>Occasion</label>
                <div className="radio-chips">
                  {OCCASIONS.map((o) => (
                    <button
                      key={o.label}
                      type="button"
                      className={`radio-chip ${occasion === o.label ? 'selected' : ''}`}
                      onClick={() => setOccasion(o.label)}
                    >
                      {o.emoji} {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <label htmlFor="ev-date">Event Date</label>
                  <input
                    id="ev-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="ev-time">Time</label>
                  <input
                    id="ev-time"
                    type="time"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <label htmlFor="p-name">Your Name *</label>
                  <input
                    id="p-name"
                    required
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="p-phone">Phone Number *</label>
                  <input
                    id="p-phone"
                    required
                    type="tel"
                    value={partyPhone}
                    onChange={(e) => setPartyPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <label htmlFor="p-guests">No. of People</label>
                  <input
                    id="p-guests"
                    type="number"
                    min="1"
                    placeholder="e.g. 40"
                    value={partyGuests}
                    onChange={(e) => setPartyGuests(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="p-budget">Budget ₹ (optional)</label>
                  <input
                    id="p-budget"
                    type="number"
                    min="0"
                    placeholder="e.g. 2500"
                    value={partyBudget}
                    onChange={(e) => setPartyBudget(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="p-venue">Venue / Delivery Address</label>
                <input
                  id="p-venue"
                  placeholder="Area, landmark, or Store Pickup"
                  value={partyVenue}
                  onChange={(e) => setPartyVenue(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="p-details">Cakes / Snacks Wanted &amp; Customization</label>
                <textarea
                  id="p-details"
                  rows={3}
                  placeholder="e.g. 2 kg Black Forest cake + 40 Veg & Egg puffs"
                  value={partyDetails}
                  onChange={(e) => setPartyDetails(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn-wa">
                  <WhatsAppIcon size={19} /> Send Booking on WhatsApp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUERY MODAL */}
      {modal === 'query' && (
        <div className="modal-backdrop" onClick={() => setModal('none')}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="modal-title">💬 Ask Us Anything</h3>
              <button
                type="button"
                className="close-btn"
                onClick={() => setModal('none')}
                aria-label="Close query modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleQuerySubmit} className="field-grid">
              <div className="field-grid two-col">
                <div className="field">
                  <label htmlFor="q-name">Your Name</label>
                  <input
                    id="q-name"
                    value={queryName}
                    onChange={(e) => setQueryName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="q-phone">Phone Number</label>
                  <input
                    id="q-phone"
                    type="tel"
                    value={queryPhone}
                    onChange={(e) => setQueryPhone(e.target.value)}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="q-text">Your Question *</label>
                <textarea
                  id="q-text"
                  required
                  rows={3}
                  placeholder="Ask about custom cake designs, eggless options, or bulk pricing..."
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button type="submit" className="btn-wa">
                  <WhatsAppIcon size={19} /> Send Query on WhatsApp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
