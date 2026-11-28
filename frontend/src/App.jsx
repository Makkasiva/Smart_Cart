import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { UserRound } from 'lucide-react';
import './App.css';

const API_URL = 'http://localhost:5000/api';
const PRODUCTS_PER_PAGE = 16;
const COUNTRY_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });
const COUNTRY_OPTIONS =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
    .map((code) => COUNTRY_NAMES.of(code))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

const readStoredValue = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
};

const readUser = () => readStoredValue('smartcart_user');

const formatMoney = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'%3E%3Crect width='800' height='600' fill='%23eef2ff'/%3E%3Cpath d='M320 260h160l24 190H296z' fill='%23dbe4ff' stroke='%235a67d8' stroke-width='12' stroke-linejoin='round'/%3E%3Cpath d='M355 265v-28a45 45 0 0 1 90 0v28' fill='none' stroke='%235a67d8' stroke-width='12'/%3E%3Ctext x='400' y='510' text-anchor='middle' font-family='Arial,sans-serif' font-size='28' fill='%234b5563'%3ESmartCart%3C/text%3E%3C/svg%3E";

const handleProductImageError = (event) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
};

function App() {
  return (
    <BrowserRouter>
      <SmartCartApp />
    </BrowserRouter>
  );
}

function SmartCartApp() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [user, setUser] = useState(readUser);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogHasMore, setCatalogHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem('smartcart_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (error) {
      return [];
    }
  });
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [status, setStatus] = useState('Loading SmartCart...');
  const [authStatus, setAuthStatus] = useState('');
  const [profileOrders, setProfileOrders] = useState([]);

  const token = localStorage.getItem('smartcart_token') || '';

  useEffect(() => {
    localStorage.setItem('smartcart_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const [productsRes, featuredRes, trendingRes] = await Promise.all([
          fetch(`${API_URL}/products?limit=${PRODUCTS_PER_PAGE}`),
          fetch(`${API_URL}/products/featured`),
          fetch(`${API_URL}/recommendations/trending`),
        ]);

        if (!productsRes.ok || !featuredRes.ok || !trendingRes.ok) {
          throw new Error('Catalog failed to load.');
        }

        const productsData = await productsRes.json();
        const featuredData = await featuredRes.json();
        const trendingData = await trendingRes.json();

        setProducts(Array.isArray(productsData.products) ? productsData.products : []);
        setCatalogPage(Number(productsData.page) || 1);
        setCatalogHasMore(Number(productsData.page) < Number(productsData.totalPages));
        setFeatured(Array.isArray(featuredData) ? featuredData : []);
        setTrending(Array.isArray(trendingData) ? trendingData : []);
        setStatus('SmartCart catalog is ready.');
      } catch (error) {
        setStatus(error.message || 'Unable to connect to the SmartCart API.');
      }
    };

    loadCatalog();
  }, []);

  const loadMoreProducts = async () => {
    if (!catalogHasMore || loadingMore) {
      return;
    }

    setLoadingMore(true);
    try {
      const nextPage = catalogPage + 1;
      const res = await fetch(`${API_URL}/products?page=${nextPage}&limit=${PRODUCTS_PER_PAGE}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Unable to load more products.');
      }

      const nextProducts = Array.isArray(data.products) ? data.products : [];
      setProducts((current) => {
        const existingIds = new Set(current.map((product) => product._id));
        return [...current, ...nextProducts.filter((product) => !existingIds.has(product._id))];
      });
      setCatalogPage(Number(data.page) || nextPage);
      setCatalogHasMore(Number(data.page) < Number(data.totalPages));
    } catch (error) {
      setStatus(error.message || 'Unable to load more products.');
    } finally {
      setLoadingMore(false);
    }
  };

  const exploreCatalog = async () => {
    setFilter('all');
    setSearch('');
    if (catalogHasMore) {
      await loadMoreProducts();
    }
    document.getElementById('product-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const loadRecommendations = async () => {
      if (!token) {
        setRecommendations(trending);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/recommendations`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          throw new Error('Recommendations unavailable.');
        }

        const data = await res.json();
        setRecommendations(Array.isArray(data) ? data : []);
      } catch (error) {
        setRecommendations(trending);
      }
    };

    loadRecommendations();
  }, [token, trending]);

  useEffect(() => {
    const loadWishlist = async () => {
      if (!token) {
        setWishlistIds([]);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/wishlist`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          return;
        }

        const data = await res.json();
        const items = Array.isArray(data.products) ? data.products : [];
        setWishlistIds(items.map((item) => (typeof item === 'string' ? item : item._id)));
      } catch (error) {
        setWishlistIds([]);
      }
    };

    loadWishlist();
  }, [token]);

  useEffect(() => {
    const loadProfileOrders = async () => {
      if (!token || !user) {
        setProfileOrders([]);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/orders/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          return;
        }

        const data = await res.json();
        setProfileOrders(Array.isArray(data) ? data : []);
      } catch (error) {
        setProfileOrders([]);
      }
    };

    loadProfileOrders();
  }, [token, user]);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart]
  );

  const syncCartToServer = async (itemsToSync = cart) => {
    if (!token) {
      throw new Error('Please sign in to complete checkout.');
    }

    try {
      const clearResponse = await fetch(`${API_URL}/cart/clear`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!clearResponse.ok) {
        const data = await clearResponse.json();
        throw new Error(data.message || 'Unable to prepare your cart for checkout.');
      }

      for (const item of itemsToSync) {
        const response = await fetch(`${API_URL}/cart`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productId: item._id, quantity: item.quantity }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || `Unable to add ${item.name} to checkout.`);
        }
      }
    } catch (error) {
      setStatus(error.message || 'Unable to sync your cart.');
      throw error;
    }
  };

  const addToCart = async (product, quantity = 1) => {
    setCart((current) => {
      const existing = current.find((item) => item._id === product._id);
      if (existing) {
        return current.map((item) =>
          item._id === product._id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }

      return [
        ...current,
        {
          _id: product._id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity,
          categoryName: product.categoryName || product.category,
        },
      ];
    });

    setStatus(`${product.name} added to cart.`);

    if (token) {
      try {
        const response = await fetch(`${API_URL}/cart`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productId: product._id, quantity }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || 'Unable to sync this item to your account.');
        }
      } catch (error) {
        setStatus(`${product.name} is in your local cart; server sync failed: ${error.message || 'please retry.'}`);
      }
    }
  };

  const updateCartItem = (productId, delta) => {
    setCart((current) =>
      current
        .map((item) =>
          item._id === productId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleAuthSubmit = async (event, mode = 'login') => {
    event.preventDefault();
    setAuthStatus('');

    const endpoint = mode === 'login' ? 'auth/login' : 'auth/register';
    const payload =
      mode === 'login'
        ? { email: formState.email, password: formState.password }
        : {
            name: formState.name,
            email: formState.email,
            phone: formState.phone,
            password: formState.password,
            confirmPassword: formState.confirmPassword,
          };

    try {
      const res = await fetch(`${API_URL}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Authentication failed.');
      }

      localStorage.setItem('smartcart_token', data.token);
      const signedInUser = {
        name: data.name,
        email: data.email,
        phone: data.phone || '',
        role: data.role,
        createdAt: data.createdAt,
      };
      localStorage.setItem('smartcart_user', JSON.stringify(signedInUser));
      setUser(signedInUser);
      const welcomeMessage = mode === 'signup' ? `Welcome to SmartCart, ${data.name}!` : `Welcome back, ${data.name}!`;
      setAuthStatus(welcomeMessage);
      setStatus(welcomeMessage);
      setFormState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
      navigate(mode === 'signup' ? '/profile' : '/');
    } catch (error) {
      setAuthStatus(error.message || 'Unable to authenticate.');
      setStatus(error.message || 'Unable to authenticate.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('smartcart_token');
    localStorage.removeItem('smartcart_user');
    setUser(null);
    setAuthStatus('');
    setWishlistIds([]);
    setProfileOrders([]);
    setStatus('Signed out. Browse as a guest.');
    navigate('/');
  };

  const toggleWishlist = async (product) => {
    if (!token) {
      setStatus('Please sign in to save items to your wishlist.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/wishlist/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId: product._id }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Unable to update wishlist.');
      }

      const nextIds = Array.isArray(data.products) ? data.products.map((item) => item._id || item) : [];
      setWishlistIds(nextIds);
      setStatus(nextIds.includes(product._id) ? `${product.name} saved for later.` : `${product.name} removed from wishlist.`);
    } catch (error) {
      setStatus(error.message || 'Wishlist update failed.');
    }
  };

  const placeOrder = async (shippingDetails) => {
    if (!token) {
      throw new Error('Please sign in to complete checkout.');
    }

    await syncCartToServer();

    const res = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ shippingDetails }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Unable to place order.');
    }

    setCart([]);
    setProfileOrders((current) => [data, ...current]);
    setStatus(`Order placed successfully. ${data._id}`);
    navigate('/profile');
  };

  return (
    <div className="smartcart-shell">
      <header className="topbar">
        <div className="brand-group">
          <div className="brand-mark">S</div>
          <div>
            <p className="eyebrow">SmartCart</p>
            <h1>Smarter shopping for daily life.</h1>
          </div>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Home
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            <UserRound size={17} aria-hidden="true" />
            <span>Profile</span>
          </NavLink>
          <button type="button" className="secondary" onClick={() => setDrawerOpen((value) => !value)}>
            Cart ({cartCount})
          </button>
          {user ? (
            <div className="user-pill">
              <span>{user.name}</span>
              <button type="button" className="secondary" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-nav-actions">
              <button type="button" className="secondary" onClick={() => {
                setAuthStatus('');
                navigate('/login');
              }}>
                Sign in
              </button>
              <button type="button" className="primary" onClick={() => {
                setAuthStatus('');
                navigate('/signup');
              }}>
                Sign up
              </button>
            </div>
          )}
        </nav>
      </header>

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              products={products}
              featured={featured}
              trending={trending}
              recommendations={recommendations}
              user={user}
              filter={filter}
              search={search}
              setFilter={setFilter}
              setSearch={setSearch}
              onExploreMore={exploreCatalog}
              onLoadMore={loadMoreProducts}
              catalogHasMore={catalogHasMore}
              loadingMore={loadingMore}
              status={status}
              handleLogout={handleLogout}
              addToCart={addToCart}
              toggleWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              cartTotal={cartTotal}
            />
          }
        />
        <Route
          path="/login"
          element={
            <AuthPage
              mode="login"
              formState={formState}
              setFormState={setFormState}
              handleAuthSubmit={handleAuthSubmit}
              status={authStatus}
            />
          }
        />
        <Route
          path="/signup"
          element={
            <AuthPage
              mode="signup"
              formState={formState}
              setFormState={setFormState}
              handleAuthSubmit={handleAuthSubmit}
              status={authStatus}
            />
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route
          path="/checkout"
          element={
            <CheckoutPage
              cart={cart}
              cartTotal={cartTotal}
              user={user}
              placeOrder={placeOrder}
              setStatus={setStatus}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ProfilePage
              user={user}
              orders={profileOrders}
              wishlistIds={wishlistIds}
              products={products}
            />
          }
        />
      </Routes>

      <aside className={drawerOpen ? 'cart-drawer open' : 'cart-drawer'}>
        <div className="drawer-header">
          <h3>Your cart</h3>
          <button type="button" className="text-button" onClick={() => setDrawerOpen(false)}>
            Close
          </button>
        </div>

        {cart.length === 0 ? (
          <p className="empty-state">Your cart is empty. Add your essentials and continue when ready.</p>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div key={item._id} className="cart-item">
                  <img src={item.image} alt={item.name} onError={handleProductImageError} />
                  <div className="cart-item-copy">
                    <strong>{item.name}</strong>
                    <span>{formatMoney(item.price)} each</span>
                  </div>
                  <div className="quantity-box">
                    <button type="button" onClick={() => updateCartItem(item._id, -1)}>
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => updateCartItem(item._id, 1)}>
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="checkout-box">
              <div>
                <span>Subtotal</span>
                <strong>{formatMoney(cartTotal)}</strong>
              </div>
              <Link to="/checkout" className="primary block checkout-link" onClick={() => setDrawerOpen(false)}>
                Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function HomePage({
  products,
  featured,
  trending,
  recommendations,
  user,
  filter,
  search,
  setFilter,
  setSearch,
  onExploreMore,
  onLoadMore,
  catalogHasMore,
  loadingMore,
  status,
  handleLogout,
  addToCart,
  toggleWishlist,
  wishlistIds,
  cartTotal,
}) {
  const categories = useMemo(() => {
    const values = new Set(products.map((product) => product.categoryName || product.category || 'Uncategorized'));
    return ['all', ...Array.from(values).filter(Boolean)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const categoryValue = product.categoryName || product.category || '';
      const matchesCategory = filter === 'all' || categoryValue === filter;
      const matchesSearch =
        !search ||
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        (product.description || '').toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [filter, products, search]);

  const activeRecommendations = recommendations.length ? recommendations : trending;

  return (
    <>
      <section className="hero-panel">
        <div>
          <p className="pill">AI-powered shopping</p>
          <h2>Find essentials, deals, and surprise favorites in one place.</h2>
          <p className="hero-copy">
            SmartCart learns from trending searches, category interest, and personal activity so each visit feels more tailored and efficient.
          </p>
          <div className="hero-actions">
            <Link to="/checkout" className="primary">
              Go to checkout
            </Link>
            <button type="button" className="secondary" onClick={onExploreMore}>
              Explore more
            </button>
          </div>
        </div>

        <div className="hero-metrics">
          <div>
            <strong>{featured.length || 6}</strong>
            <span>featured picks</span>
          </div>
          <div>
            <strong>{products.length}</strong>
            <span>catalog items</span>
          </div>
          <div>
            <strong>{activeRecommendations.length}</strong>
            <span>smart matches</span>
          </div>
        </div>
      </section>

      <section className="toolbar">
        <div className="search-box">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products, gadgets, and home essentials"
          />
        </div>
        <div className="filters">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={filter === category ? 'filter active' : 'filter'}
              onClick={() => setFilter(category)}
            >
              {category === 'all' ? 'All' : category}
            </button>
          ))}
        </div>
      </section>

      <main className="content-grid">
        <section className="catalog-column">
          <div className="section-heading" id="product-catalog">
            <h3>Shop all essentials</h3>
            <span>{status}</span>
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article key={product._id} className="product-card">
                <div className="image-wrap">
                  <img src={product.image} alt={product.name} onError={handleProductImageError} />
                </div>
                <div className="product-body">
                  <div className="product-topline">
                    <span>{product.categoryName || product.category}</span>
                    <span>{product.rating || 4.5} ★</span>
                  </div>
                  <h4>{product.name}</h4>
                  <p>{product.description}</p>
                  <div className="product-footer">
                    <strong>{formatMoney(product.price)}</strong>
                    <div className="action-pair">
                      <button type="button" className="text-button" onClick={() => toggleWishlist(product)}>
                        {wishlistIds.includes(product._id) ? 'Saved' : 'Save'}
                      </button>
                      <button type="button" className="primary" onClick={() => addToCart(product, 1)}>
                        Add to cart
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {catalogHasMore && (
            <button type="button" className="secondary load-more-button" onClick={onLoadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading products...' : 'Load more products'}
            </button>
          )}

          <div className="section-heading featured-heading">
            <h3>Featured collection</h3>
            <span>Handpicked favorites</span>
          </div>
          <div className="featured-grid">
            {featured.map((product) => (
              <article key={product._id} className="mini-card">
                <div className="image-wrap">
                  <img src={product.image} alt={product.name} onError={handleProductImageError} />
                </div>
                <div className="mini-card-body">
                  <h4>{product.name}</h4>
                  <p>{product.categoryName || product.category}</p>
                  <div className="card-row">
                    <strong>{formatMoney(product.price)}</strong>
                    <span>{product.rating || 4.5} ★</span>
                  </div>
                  <button type="button" className="primary block" onClick={() => addToCart(product, 1)}>
                    Add to cart
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="sidebar-column">
          <div className="panel">
            <div className="section-heading compact">
              <h3>Recommended for you</h3>
              <span>{user ? 'Personalized' : 'Trending'}</span>
            </div>
            <div className="recommendation-list">
              {activeRecommendations.slice(0, 4).map((product) => (
                <div key={product._id} className="recommendation-item">
                  <img src={product.image} alt={product.name} onError={handleProductImageError} />
                  <div>
                    <strong>{product.name}</strong>
                    <p>{product.reason || 'Popular this week'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel auth-panel">
            <div className="section-heading compact">
              <h3>{user ? 'Account' : 'Your SmartCart account'}</h3>
            </div>
            {user ? (
              <div className="account-box">
                <p>{user.name}</p>
                <small>{user.email}</small>
                <div className="inline-actions">
                  <Link to="/profile" className="secondary link-button">
                    View profile
                  </Link>
                  <button type="button" className="secondary" onClick={handleLogout}>
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="account-box">
                <p>Sign in to sync your cart, save favorites, and track orders.</p>
                <div className="inline-actions">
                  <Link to="/login" className="primary link-button">Sign in</Link>
                  <Link to="/signup" className="secondary link-button">Sign up</Link>
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      <div className="mini-summary">
        <div>
          <span>Cart total</span>
          <strong>{formatMoney(cartTotal)}</strong>
        </div>
        <Link to="/checkout" className="primary">
          Checkout
        </Link>
      </div>
    </>
  );
}

function AuthPage({ mode, formState, setFormState, handleAuthSubmit, status }) {
  const isSignup = mode === 'signup';

  return (
    <section className="page-shell account-page">
      <form className="panel account-form" onSubmit={(event) => handleAuthSubmit(event, mode)}>
        <p className="eyebrow">{isSignup ? 'Create your account' : 'Welcome back'}</p>
        <h2>{isSignup ? 'Join SmartCart' : 'Sign in to SmartCart'}</h2>
        <p className="muted-text">
          {isSignup ? 'Create an account to save favorites and follow your orders.' : 'Enter your account details to continue shopping.'}
        </p>
        {isSignup && (
          <label>
            Full name
            <input
              autoComplete="name"
              maxLength={80}
              required
              value={formState.name}
              onChange={(event) => setFormState({ ...formState, name: event.target.value })}
            />
          </label>
        )}
        {isSignup && (
          <label>
            Phone number
            <input
              type="tel"
              autoComplete="tel"
              minLength={7}
              maxLength={25}
              pattern="[+]?[0-9\\s().-]{7,25}"
              placeholder="+1 415 555 0133"
              required
              value={formState.phone}
              onChange={(event) => setFormState({ ...formState, phone: event.target.value })}
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={formState.email}
            onChange={(event) => setFormState({ ...formState, email: event.target.value })}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={6}
            required
            value={formState.password}
            onChange={(event) => setFormState({ ...formState, password: event.target.value })}
          />
        </label>
        {isSignup && (
          <label>
            Confirm password
            <input
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={formState.confirmPassword}
              onChange={(event) => setFormState({ ...formState, confirmPassword: event.target.value })}
            />
          </label>
        )}
        <button type="submit" className="primary block">
          {isSignup ? 'Create account' : 'Sign in'}
        </button>
        {!isSignup && <Link to="/forgot-password" className="text-button forgot-link">Forgot password?</Link>}
        <p className="form-status" role="status">{status}</p>
        <p className="account-switch">
          {isSignup ? 'Already have an account?' : 'New to SmartCart?'}{' '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </form>
    </section>
  );
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeReady, setCodeReady] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requestReset = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Unable to request a password reset.');
      }

      setMessage(data.message);
      if (data.resetToken) {
        setResetToken(data.resetToken);
        setCodeReady(true);
      } else {
        setMessage(`${data.message} Email delivery is not configured for this environment.`);
      }
    } catch (requestError) {
      setError(requestError.message || 'Unable to request a password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: resetToken, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Unable to reset your password.');
      }
      setMessage(data.message);
      setCodeReady(false);
      setResetToken('');
      setPassword('');
      setConfirmPassword('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to reset your password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-shell account-page">
      <div className="panel account-form">
        <p className="eyebrow">Account recovery</p>
        <h2>Reset your password</h2>
        {!codeReady ? (
          <form onSubmit={requestReset} className="auth-form">
            <p className="muted-text">Enter your account email to request a one-time reset code.</p>
            <label>
              Email
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <button type="submit" className="primary block" disabled={submitting}>
              {submitting ? 'Requesting...' : 'Request reset code'}
            </button>
          </form>
        ) : (
          <form onSubmit={submitReset} className="auth-form">
            <p className="muted-text">Your one-time code expires in 15 minutes.</p>
            <label>
              Reset code
              <input required value={resetToken} onChange={(event) => setResetToken(event.target.value)} />
            </label>
            <label>
              New password
              <input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <label>
              Confirm new password
              <input type="password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
            </label>
            <button type="submit" className="primary block" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}
        {message && <p className="form-status success-message" role="status">{message}</p>}
        {error && <p className="form-status error-message" role="alert">{error}</p>}
        <Link to="/login" className="text-button forgot-link">Back to sign in</Link>
      </div>
    </section>
  );
}

function CheckoutPage({ cart, cartTotal, user, placeOrder, setStatus }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      setStatus('Please sign in to complete your checkout.');
      navigate('/login');
    }
  }, [navigate, setStatus, user]);

  if (!user) {
    return (
      <section className="page-shell empty-page">
        <div className="panel">
          <h2>Account required</h2>
          <p>Sign in to access SmartCart checkout.</p>
          <Link to="/login" className="primary link-button">
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="page-shell empty-page">
        <div className="panel">
          <h2>Your cart is empty</h2>
          <p>Choose a few essentials and continue when you’re ready.</p>
          <Link to="/" className="primary link-button">
            Keep shopping
          </Link>
        </div>
      </section>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await placeOrder({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        country: form.country,
      });
    } catch (error) {
      setStatus(error.message || 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-shell checkout-shell">
      <div className="page-header">
        <div>
          <p className="eyebrow">Checkout</p>
          <h2>Complete your order</h2>
        </div>
        <Link to="/" className="secondary link-button">
          Continue shopping
        </Link>
      </div>

      <div className="checkout-layout">
        <form onSubmit={handleSubmit} className="checkout-form panel">
          <div className="field-grid">
            <label>
              Full name
              <input autoComplete="name" required maxLength={80} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
            </label>
            <label>
              Email
              <input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
            <label>
              Phone number
              <input type="tel" autoComplete="tel" minLength={7} maxLength={25} required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </label>
            <label className="full-width">
              Street address
              <input autoComplete="street-address" required maxLength={200} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </label>
            <label>
              City
              <input autoComplete="address-level2" required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
            </label>
            <label>
              State / province
              <input autoComplete="address-level1" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} />
            </label>
            <label>
              Postal code
              <input autoComplete="postal-code" required value={form.postalCode} onChange={(event) => setForm({ ...form, postalCode: event.target.value })} />
            </label>
            <label>
              Country
              <select required autoComplete="country-name" value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })}>
                {COUNTRY_OPTIONS.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </label>
          </div>

          <button type="submit" className="primary block" disabled={submitting}>
            {submitting ? 'Processing...' : 'Place order'}
          </button>
        </form>

        <aside className="panel order-summary">
          <h3>Order summary</h3>
          <div className="summary-list">
            {cart.map((item) => (
              <div key={item._id} className="summary-row">
                <div>
                  <strong>{item.name}</strong>
                  <span>
                    {item.quantity} × {formatMoney(item.price)}
                  </span>
                </div>
                <strong>{formatMoney(item.price * item.quantity)}</strong>
              </div>
            ))}
          </div>
          <div className="summary-total">
            <span>Subtotal</span>
            <strong>{formatMoney(cartTotal)}</strong>
          </div>
          <div className="summary-total muted">
            <span>Shipping</span>
            <strong>Free</strong>
          </div>
          <div className="summary-total grand-total">
            <span>Total</span>
            <strong>{formatMoney(cartTotal)}</strong>
          </div>
        </aside>
      </div>
    </section>
  );
}

function ProfilePage({ user, orders, wishlistIds, products }) {
  const wishlist = useMemo(
    () => (user ? products.filter((product) => wishlistIds.includes(product._id)) : []),
    [products, user, wishlistIds]
  );

  if (!user) {
    return (
      <section className="page-shell empty-page">
        <div className="panel">
          <h2>Account access</h2>
          <p>Sign in to access your profile, saved items, and order history.</p>
          <div className="inline-actions">
            <Link to="/login" className="primary link-button">Sign in</Link>
            <Link to="/signup" className="secondary link-button">Sign up</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell profile-shell">
      <div className="page-header">
        <div>
          <p className="eyebrow">Your account</p>
          <h2>Profile</h2>
        </div>
      </div>

      <div className="profile-grid">
        <div className="panel profile-card">
          <h3>Personal details</h3>
          <div className="profile-meta">
            <span>Name</span>
            <strong>{user.name}</strong>
          </div>
          <div className="profile-meta">
            <span>Email</span>
            <strong>{user.email}</strong>
          </div>
          <div className="profile-meta">
            <span>Phone</span>
            <strong>{user.phone || 'Not provided'}</strong>
          </div>
          <div className="profile-meta">
            <span>Role</span>
            <strong>{user.role || 'customer'}</strong>
          </div>
          {user.createdAt && (
            <div className="profile-meta">
              <span>Member since</span>
              <strong>{new Date(user.createdAt).toLocaleDateString()}</strong>
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Saved items</h3>
          <div className="wishlist-grid">
            {wishlist.length ? (
              wishlist.map((product) => (
                <div key={product._id} className="wishlist-item">
                  <img src={product.image} alt={product.name} onError={handleProductImageError} />
                  <div>
                    <strong>{product.name}</strong>
                    <span>{formatMoney(product.price)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="muted-text">No saved items yet. Save products you love while you browse.</p>
            )}
          </div>
        </div>
      </div>

      <div className="panel order-panel">
        <h3>Recent orders</h3>
        {orders.length ? (
          <div className="orders-list">
            {orders.map((order) => (
              <div key={order._id} className="order-row">
                <div>
                  <strong>Order {String(order._id).slice(-6).toUpperCase()}</strong>
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                  {order.shippingDetails?.phone && <span>{order.shippingDetails.phone}</span>}
                </div>
                <div>
                  <strong>{order.orderStatus || 'pending'}</strong>
                  <span>{formatMoney(order.totalAmount || 0)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted-text">No orders yet — your recent purchases will show up here.</p>
        )}
      </div>
    </section>
  );
}

export default App;
