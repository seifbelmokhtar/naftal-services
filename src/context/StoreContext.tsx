import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  ActiveUser,
  AnnexeInfo,
  DepotStation,
  LocaliteClient,
  LoginMode,
  OrderStatus,
  PersistedState,
  Product,
  Route,
  Supplier,
  UserAccount,
  UserRole,
} from '../types';
import { INITIAL_STATE } from '../data/initialData';
import { REAL_DEPOTS, REAL_LOCALITES } from '../data/naftalCatalogAndNetwork';
import { generateXamppMySqlDump } from '../utils/sqlExport';
import { getStoredLang, trProfil, trRole } from '../i18n/domain';
import { translate } from '../i18n/translations';
import {
  filterNotificationsForUser,
  isRouteAllowedForRole,
  isStaffRole,
} from '../utils/rbac';

export { isRouteAllowedForRole };

const CART_STORAGE_KEY = 'naftal_cart_v2';
const LEGACY_STORAGE_KEY = 'naftal_service_portal_v4';
const TOKEN_STORAGE_KEY = 'naftal_auth_token_v1';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

const VALID_ROUTES = new Set<Route>([
  'accueil',
  'catalogue',
  'produit-detail',
  'panier',
  'connexion',
  'inscription',
  'localites',
  'depots',
  'schema',
  'suivi',
  'dashboard',
  'commandes',
  'commande-detail',
  'facture',
  'paiements',
  'livraisons',
  'reclamations',
  'avis',
  'stocks',
  'fournisseurs',
  'categories',
  'utilisateurs',
  'roles',
  'annexes',
  'rapports',
  'journal',
  'notifications',
  'profil',
  'database',
  'produit-form',
]);

function buildRouteHash(r: Route, productId?: number, orderId?: string): string {
  if (r === 'produit-detail' && productId) return `#produit-detail/${productId}`;
  if ((r === 'commande-detail' || r === 'facture') && orderId) {
    return `#${r}/${encodeURIComponent(orderId)}`;
  }
  return `#${r}`;
}

function parseRouteHash(rawHash: string): {
  route?: Route;
  productId?: number;
  orderId?: string;
} {
  const clean = rawHash.replace(/^#/, '').trim();
  if (!clean) return {};
  const [seg, param] = clean.split('/');
  if (!seg || !VALID_ROUTES.has(seg as Route)) return {};
  const parsedRoute = seg as Route;
  if (parsedRoute === 'produit-detail' && param && /^\d+$/.test(param)) {
    return { route: parsedRoute, productId: Number(param) };
  }
  if ((parsedRoute === 'commande-detail' || parsedRoute === 'facture') && param) {
    return { route: parsedRoute, orderId: decodeURIComponent(param) };
  }
  return { route: parsedRoute };
}

function loadCartFromStorage(): PersistedState['cart'] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is { productId: number; qty: number } =>
        Boolean(x) &&
        typeof x.productId === 'number' &&
        typeof x.qty === 'number' &&
        x.qty > 0
    );
  } catch {
    return [];
  }
}

function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveStoredToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage restrictions
  }
}

function createVisitorState(): PersistedState {
  return {
    ...INITIAL_STATE,
    cart: loadCartFromStorage(),
    orders: [],
    deliveries: [],
    movements: [],
    claims: [],
    notifications: [],
    payments: [],
    auditLogs: [],
    suppliers: [],
    users: [],
  };
}

interface StoreContextValue extends PersistedState {
  route: Route;
  selectedProductId: number;
  productEditMode: boolean;
  setProductEditMode: (editing: boolean) => void;
  selectedOrderId: string;
  catalogCategory: string;
  catalogQuery: string;
  orderFilter: string;
  prefillLoginCode: string;
  preferredLoginMode: LoginMode;
  authReady: boolean;
  toastMessage: string | null;
  toastTone: ToastTone;
  cartCount: number;
  unreadNotificationsCount: number;
  scopedNotifications: PersistedState['notifications'];
  localites: LocaliteClient[];
  depots: DepotStation[];
  hasPermission: (permKey: string) => boolean;
  go: (
    route: Route,
    options?: { productId?: number; orderId?: string; category?: string; edit?: boolean }
  ) => void;
  setCatalogCategory: (cat: string) => void;
  setCatalogQuery: (q: string) => void;
  setOrderFilter: (status: string) => void;
  setPrefillLoginCode: (code: string) => void;
  setPreferredLoginMode: (mode: LoginMode) => void;
  navigateToLoginWithCode: (code: string, mode?: LoginMode) => void;
  showToast: (msg: string, tone?: ToastTone) => void;
  ensureAdminAuthToken: () => Promise<string | null>;
  addToCart: (productId: number, qty?: number) => void;
  buyNow: (productId: number, qty?: number) => void;
  updateCartQty: (productId: number, delta: number) => void;
  removeFromCart: (productId: number) => void;
  submitOrder: (details: {
    client: string;
    mode: string;
    adresse: string;
    paymentMethod?: string;
  }) => Promise<{ ok: boolean; orderId?: string; error?: string }>;
  updateOrderStatus: (orderId: string, statut: OrderStatus, motifRefus?: string) => Promise<void>;
  recordPayment: (orderId: string, methode: string) => Promise<void>;
  assignDriver: (deliveryId: number, driverName: string, driverCode?: string) => Promise<void>;
  updateDeliverySchedule: (deliveryId: number, prevue: string, creneau: string) => Promise<void>;
  markDeliveryCompleted: (deliveryId: number) => Promise<void>;
  reportDeliveryFailed: (deliveryId: number, motif: string) => Promise<{ ok: boolean; error?: string }>;
  recordStockMovement: (payload: {
    productId: number;
    type: 'entree' | 'sortie';
    qty: number;
    depot: string;
    motif: string;
  }) => Promise<void>;
  reconcileInventoryGap: (productId: number) => Promise<void>;
  createClaim: (payload: { sujet: string; client: string; cmd: string; desc: string }) => Promise<void>;
  replyClaim: (claimId: number, reponse: string) => Promise<void>;
  addReview: (payload: {
    productId?: number;
    productName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  addSupplier: (payload: Omit<Supplier, 'id' | 'actif'>) => Promise<{ ok: boolean; error?: string }>;
  toggleSupplierActive: (supplierId: number) => Promise<void>;
  markNotificationRead: (notifId: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addProduct: (payload: Omit<Product, 'id'>) => Promise<void>;
  updateProduct: (
    productId: number,
    patch: Partial<Pick<Product, 'nom' | 'prix' | 'unite' | 'cat' | 'sub' | 'desc'>>
  ) => Promise<void>;
  deleteProduct: (productId: number) => Promise<boolean>;
  addCategory: (nom: string, subs: string) => Promise<void>;
  addUser: (payload: Omit<UserAccount, 'id' | 'actif'>) => Promise<{ ok: boolean; error?: string }>;
  toggleUserActive: (userId: number) => Promise<void>;
  updateUserRole: (userId: number, role: UserAccount['role']) => Promise<void>;
  resetUserPassword: (userId: number, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  forgotPasswordReset: (
    identifier: string,
    otp: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string; code?: string }>;
  lookupRecoveryAccount: (
    identifier: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  toggleRolePermission: (roleId: string, permKey: string) => Promise<void>;
  addAnnexe: (payload: Omit<AnnexeInfo, 'id'>) => Promise<void>;
  addLocalite: (payload: Omit<LocaliteClient, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateLocalite: (
    id: string,
    payload: Partial<Omit<LocaliteClient, 'id'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteLocalite: (id: string) => Promise<boolean>;
  addDepot: (payload: Omit<DepotStation, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateDepot: (
    id: string,
    payload: Partial<Omit<DepotStation, 'id'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteDepot: (id: string) => Promise<boolean>;
  updateProfile: (profile: ActiveUser) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginUser: (
    identifier: string,
    password: string,
    loginMode?: LoginMode
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => void;
  registerUser: (payload: {
    code?: string;
    name: string;
    email: string;
    tel: string;
    typeCompte: string;
    annexe?: string;
    adresse: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  exportXamppSql: () => void;
  applySyncedDatabaseState: (pulled: Partial<PersistedState>) => void;
  resetDemoData: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PersistedState>(createVisitorState);
  const [authToken, setAuthToken] = useState<string | null>(getStoredToken);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const initialHash = typeof window !== 'undefined' ? parseRouteHash(window.location.hash) : {};
  const [route, setRoute] = useState<Route>(() => {
    if (!initialHash.route) return 'accueil';
    if (!getStoredToken() && !isRouteAllowedForRole('Visiteur', initialHash.route)) {
      return 'connexion';
    }
    return initialHash.route;
  });
  const [selectedProductId, setSelectedProductId] = useState<number>(initialHash.productId ?? 1);
  const [productEditMode, setProductEditMode] = useState<boolean>(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialHash.orderId ?? 'CMD-2026-0411'
  );
  const [catalogCategory, setCatalogCategory] = useState<string>('Toutes');
  const [catalogQuery, setCatalogQuery] = useState<string>('');
  const [orderFilter, setOrderFilter] = useState<string>('');
  const [prefillLoginCode, setPrefillLoginCode] = useState<string>('');
  const [preferredLoginMode, setPreferredLoginMode] = useState<LoginMode>('client');
  const [toastState, setToastState] = useState<{ message: string; tone: ToastTone } | null>(null);

  const tokenRef = useRef<string | null>(authToken);
  tokenRef.current = authToken;

  // Purge legacy insecure localStorage cache containing old seed passwords
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Persist ONLY cart in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(data.cart));
    } catch {
      // ignore storage quota
    }
  }, [data.cart]);

  const showToast = useCallback((msg: string, tone: ToastTone = 'success') => {
    setToastState({ message: msg, tone });
  }, []);

  useEffect(() => {
    if (!toastState) return;
    const timer = window.setTimeout(() => setToastState(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastState]);

  const applyServerState = useCallback((serverState: Partial<PersistedState>) => {
    setData((prev) => ({
      ...prev,
      ...serverState,
      cart: prev.cart,
    }));
  }, []);

  const syncHash = useCallback((nextRoute: Route, prodId?: number, ordId?: string) => {
    if (typeof window === 'undefined') return;
    const nextHash = buildRouteHash(nextRoute, prodId, ordId);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  const apiFetch = useCallback(
    async <T extends Record<string, unknown>>(
      url: string,
      options: RequestInit = {}
    ): Promise<{ ok: boolean; status: number; body: T }> => {
      const headers = new Headers(options.headers || {});
      headers.set('X-Requested-With', 'XMLHttpRequest');
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (tokenRef.current) {
        headers.set('Authorization', `Bearer ${tokenRef.current}`);
      }
      const res = await fetch(url, { ...options, headers });
      const body = (await res.json().catch(() => ({ ok: false }))) as T;
      return { ok: res.ok && Boolean(body?.ok), status: res.status, body };
    },
    []
  );

  // Initial bootstrap (public catalog + restore session if token exists)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const bootRes = await fetch('/api/bootstrap');
        if (bootRes.ok) {
          const boot = await bootRes.json();
          if (active && boot?.ok) {
            setData((prev) => ({
              ...prev,
              products: Array.isArray(boot.products) ? boot.products : prev.products,
              categories: Array.isArray(boot.categories) ? boot.categories : prev.categories,
              annexes: Array.isArray(boot.annexes) ? boot.annexes : prev.annexes,
              reviews: Array.isArray(boot.reviews) ? boot.reviews : prev.reviews,
            }));
          }
        }
      } catch {
        // offline fallback to initial public catalog
      }

      const existingToken = getStoredToken();
      if (existingToken) {
        try {
          const res = await fetch('/api/portal/state', {
            headers: {
              Authorization: `Bearer ${existingToken}`,
              'X-Requested-With': 'XMLHttpRequest',
            },
          });
          if (res.ok) {
            const payload = await res.json();
            if (active && payload?.ok && payload.state) {
              applyServerState(payload.state);
              const parsed = parseRouteHash(window.location.hash);
              const targetRole = payload.state.user?.role as UserRole;
              if (parsed.route && targetRole && !isRouteAllowedForRole(targetRole, parsed.route)) {
                setRoute('dashboard');
                syncHash('dashboard');
              }
            }
          } else {
            saveStoredToken(null);
            if (active) {
              setAuthToken(null);
              setData(createVisitorState());
              if (!isRouteAllowedForRole('Visiteur', route)) {
                setRoute('connexion');
                syncHash('connexion');
              }
            }
          }
        } catch {
          // ignore network error during initial restore
        }
      }
      if (active) setAuthReady(true);
    })();
    return () => {
      active = false;
    };
  }, [applyServerState, route, syncHash]);

  const ensureAdminAuthToken = useCallback(async (): Promise<string | null> => {
    if (!data.user.authenticated || data.user.role !== 'Administrateur') {
      return null;
    }
    return tokenRef.current;
  }, [data.user.authenticated, data.user.role]);

  const hasPermission = useCallback(
    (permKey: string): boolean => {
      if (!data.user.authenticated) return false;
      if (data.user.role === 'Administrateur') return true;
      if (data.user.role === 'Client') return false;
      const roleEntry = data.roles.find((r) => r.nom === data.user.role);
      if (!roleEntry) return false;
      return Boolean(roleEntry.permissions[permKey]);
    },
    [data.roles, data.user.authenticated, data.user.role]
  );

  const go = useCallback(
    (
      nextRoute: Route,
      options?: { productId?: number; orderId?: string; category?: string; edit?: boolean }
    ) => {
      const targetProdId = options?.productId ?? selectedProductId;
      const targetOrdId = options?.orderId ?? selectedOrderId;
      if (options?.productId !== undefined) setSelectedProductId(options.productId);
      if (options?.orderId !== undefined) setSelectedOrderId(options.orderId);
      if (options?.category !== undefined) setCatalogCategory(options.category);
      setProductEditMode(Boolean(nextRoute === 'produit-detail' && options?.edit));

      if (!data.user.authenticated && !isRouteAllowedForRole('Visiteur', nextRoute)) {
        const lang = getStoredLang();
        showToast(translate(lang, 'toastLoginRequired'), 'warning');
        setRoute('connexion');
        syncHash('connexion');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (!isRouteAllowedForRole(data.user.role, nextRoute)) {
        const lang = getStoredLang();
        showToast(translate(lang, 'toastRoleLimited', { role: trRole(data.user.role, lang) }), 'warning');
        const fallback: Route = data.user.authenticated ? 'dashboard' : 'accueil';
        setRoute(fallback);
        syncHash(fallback);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (nextRoute === 'produit-form' && !hasPermission('gerer_catalogue')) {
        const lang = getStoredLang();
        showToast(translate(lang, 'toastCatalogPermRequired'), 'error');
        setRoute('catalogue');
        syncHash('catalogue');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setRoute(nextRoute);
      syncHash(nextRoute, targetProdId, targetOrdId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      data.user.authenticated,
      data.user.role,
      hasPermission,
      selectedOrderId,
      selectedProductId,
      showToast,
      syncHash,
    ]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      const parsed = parseRouteHash(window.location.hash);
      if (!parsed.route) return;
      if (parsed.productId !== undefined) setSelectedProductId(parsed.productId);
      if (parsed.orderId !== undefined) setSelectedOrderId(parsed.orderId);
      if (!data.user.authenticated && !isRouteAllowedForRole('Visiteur', parsed.route)) {
        setRoute('connexion');
        return;
      }
      if (!isRouteAllowedForRole(data.user.role, parsed.route)) {
        setRoute(data.user.authenticated ? 'dashboard' : 'accueil');
        return;
      }
      setRoute(parsed.route);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [data.user.authenticated, data.user.role]);

  const navigateToLoginWithCode = useCallback(
    (code: string, mode?: LoginMode) => {
      setPrefillLoginCode(code);
      setPreferredLoginMode(mode ?? (code.includes('@') ? 'employe' : 'client'));
      setRoute('connexion');
      syncHash('connexion');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncHash]
  );

  const addToCart = useCallback(
    (productId: number, qty = 1) => {
      const lang = getStoredLang();
      if (data.user.authenticated && isStaffRole(data.user.role)) {
        showToast(translate(lang, 'toastStaffCannotShop'), 'warning');
        return;
      }
      if (data.user.authenticated && data.user.role === 'Livreur') {
        showToast(translate(lang, 'toastRoleLimited', { role: trRole(data.user.role, lang) }), 'warning');
        return;
      }
      const safeQty = Math.max(1, qty);
      const prod = data.products.find((p) => p.id === productId);
      if (!prod) return;
      if (prod.stock <= 0) {
        showToast(translate(lang, 'toastOutOfStockProduct', { nom: prod.nom }), 'warning');
        return;
      }
      setData((prev) => {
        const current = prev.products.find((p) => p.id === productId);
        if (!current || current.stock <= 0) return prev;
        const existing = prev.cart.find((c) => c.productId === productId);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.productId === productId
                ? { ...c, qty: Math.min(current.stock, c.qty + safeQty) }
                : c
            )
          : [...prev.cart, { productId, qty: Math.min(current.stock, safeQty) }];
        return { ...prev, cart: nextCart };
      });
      showToast(translate(lang, 'toastAddedToCart'));
    },
    [data.products, data.user.authenticated, data.user.role, showToast]
  );

  const buyNow = useCallback(
    (productId: number, qty = 1) => {
      const lang = getStoredLang();
      if (data.user.authenticated && isStaffRole(data.user.role)) {
        showToast(translate(lang, 'toastStaffCannotShop'), 'warning');
        return;
      }
      if (data.user.authenticated && data.user.role === 'Livreur') {
        showToast(translate(lang, 'toastRoleLimited', { role: trRole(data.user.role, lang) }), 'warning');
        return;
      }
      const safeQty = Math.max(1, qty);
      const prod = data.products.find((p) => p.id === productId);
      if (!prod || prod.stock <= 0) {
        showToast(translate(lang, 'toastProductUnavailable'), 'warning');
        return;
      }
      setData((prev) => {
        const current = prev.products.find((p) => p.id === productId);
        if (!current || current.stock <= 0) return prev;
        const existing = prev.cart.find((c) => c.productId === productId);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.productId === productId
                ? { ...c, qty: Math.min(current.stock, c.qty + safeQty) }
                : c
            )
          : [...prev.cart, { productId, qty: Math.min(current.stock, safeQty) }];
        return { ...prev, cart: nextCart };
      });
      go('panier');
    },
    [data.products, data.user.authenticated, data.user.role, go, showToast]
  );

  const updateCartQty = useCallback((productId: number, delta: number) => {
    setData((prev) => {
      const prod = prev.products.find((p) => p.id === productId);
      const maxStock = prod ? Math.max(1, prod.stock) : 99999;
      return {
        ...prev,
        cart: prev.cart.map((c) =>
          c.productId === productId
            ? { ...c, qty: Math.max(1, Math.min(maxStock, c.qty + delta)) }
            : c
        ),
      };
    });
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setData((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.productId !== productId),
    }));
  }, []);

  const submitOrder = useCallback(
    async (details: {
      client: string;
      mode: string;
      adresse: string;
      paymentMethod?: string;
    }): Promise<{ ok: boolean; orderId?: string; error?: string }> => {
      const lang = getStoredLang();
      if (!data.user.authenticated) {
        showToast(translate(lang, 'toastLoginBeforeOrder'), 'warning');
        go('connexion');
        return { ok: false, error: translate(lang, 'toastLoginBeforeOrder') };
      }
      if (data.cart.length === 0) return { ok: false, error: 'Panier vide.' };

      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          order?: { id: string };
          state?: Partial<PersistedState>;
        }>('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            client: details.client,
            mode: details.mode,
            adresse: details.adresse,
            paymentMethod: details.paymentMethod,
            items: data.cart.map((c) => ({ productId: c.productId, qty: c.qty })),
          }),
        });

        if (!ok || !body.order) {
          const msg = body.message || (lang === 'ar' ? 'تعذر إرسال الطلبية.' : 'Impossible d’enregistrer la commande.');
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }

        setData((prev) => ({
          ...prev,
          ...(body.state || {}),
          cart: [],
        }));
        showToast(translate(lang, 'toastOrderSubmittedOtp', { id: body.order.id }));
        setSelectedOrderId(body.order.id);
        go('suivi');
        return { ok: true, orderId: body.order.id };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de la soumission.' };
      }
    },
    [apiFetch, data.cart, data.user.authenticated, go, showToast]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, statut: OrderStatus, motifRefus?: string) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/orders/${encodeURIComponent(orderId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: statut, motifRefus }),
        });
        if (!ok) {
          showToast(body.message || 'Action refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastOrderStatusUpdated'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const recordPayment = useCallback(
    async (orderId: string, methode: string) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/payments/${encodeURIComponent(orderId)}/confirm`, {
          method: 'POST',
          body: JSON.stringify({ methode }),
        });
        if (!ok) {
          showToast(body.message || 'Erreur lors de la validation du paiement.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastPaymentRecorded', { id: orderId }));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const assignDriver = useCallback(
    async (deliveryId: number, driverName: string, driverCode?: string) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/deliveries/${deliveryId}/assign`, {
          method: 'PATCH',
          body: JSON.stringify({ livreur: driverName, livreurCode: driverCode }),
        });
        if (!ok) {
          showToast(body.message || 'Affectation impossible.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastDriverAssigned', { name: driverName }));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const updateDeliverySchedule = useCallback(
    async (deliveryId: number, prevue: string, creneau: string) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/deliveries/${deliveryId}/schedule`, {
          method: 'PATCH',
          body: JSON.stringify({ prevue, creneau }),
        });
        if (!ok) {
          showToast(body.message || 'Planification invalide.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastDeliveryScheduled'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const markDeliveryCompleted = useCallback(
    async (deliveryId: number) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/deliveries/${deliveryId}/complete`, {
          method: 'PATCH',
        });
        if (!ok) {
          showToast(body.message || 'Action non autorisée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastDeliveryCompleted'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const reportDeliveryFailed = useCallback(
    async (deliveryId: number, motif: string): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/deliveries/${deliveryId}/fail`, {
          method: 'PATCH',
          body: JSON.stringify({ motif }),
        });
        if (!ok) {
          const msg = body.message || 'Impossible de signaler cet échec.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastDeliveryFailed'), 'warning');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const recordStockMovement = useCallback(
    async (payload: {
      productId: number;
      type: 'entree' | 'sortie';
      qty: number;
      depot: string;
      motif: string;
    }) => {
      const lang = getStoredLang();
      const prod = data.products.find((p) => p.id === payload.productId);
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/stocks/movements', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          showToast(body.message || 'Mouvement refusé.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastStockMoveSaved', { nom: prod?.nom || '' }));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, data.products, showToast]
  );

  const reconcileInventoryGap = useCallback(
    async (productId: number) => {
      const lang = getStoredLang();
      const prod = data.products.find((p) => p.id === productId);
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/stocks/reconcile', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        if (!ok) {
          showToast(body.message || 'Régularisation impossible.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastGapReconciled', { nom: prod?.nom || '' }));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, data.products, showToast]
  );

  const createClaim = useCallback(
    async (payload: { sujet: string; client: string; cmd: string; desc: string }) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/claims', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          showToast(body.message || 'Réclamation refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastClaimCreated'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const replyClaim = useCallback(
    async (claimId: number, reponse: string) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/claims/${claimId}/reply`, {
          method: 'PATCH',
          body: JSON.stringify({ reponse }),
        });
        if (!ok) {
          showToast(body.message || 'Réponse refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastClaimReplied'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addReview = useCallback(
    async (payload: { productId?: number; productName: string; rating: number; comment: string }) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/reviews', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          showToast(body.message || 'Avis non publié.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastReviewPublished'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addSupplier = useCallback(
    async (payload: Omit<Supplier, 'id' | 'actif'>): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/suppliers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          return { ok: false, error: body.message || 'Erreur fournisseur.' };
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastSupplierAdded', { nom: payload.nom }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const toggleSupplierActive = useCallback(
    async (supplierId: number) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/suppliers/${supplierId}/toggle`, { method: 'PATCH' });
        if (!ok) {
          showToast(body.message || 'Action impossible.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastSupplierToggled'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const markNotificationRead = useCallback(
    async (notifId: number) => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          state?: Partial<PersistedState>;
        }>(`/api/notifications/${notifId}/read`, { method: 'PATCH' });
        if (ok && body.state) applyServerState(body.state);
      } catch {
        // ignore
      }
    },
    [apiFetch, applyServerState]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const lang = getStoredLang();
    try {
      const { ok, body } = await apiFetch<{
        ok: boolean;
        state?: Partial<PersistedState>;
      }>('/api/notifications/read-all', { method: 'POST' });
      if (ok && body.state) {
        applyServerState(body.state);
        showToast(translate(lang, 'toastNotifAllRead'));
      }
    } catch {
      // ignore
    }
  }, [apiFetch, applyServerState, showToast]);

  const addProduct = useCallback(
    async (payload: Omit<Product, 'id'>) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          showToast(body.message || 'Erreur lors de la création.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastProductAdded'));
        go('catalogue');
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, go, showToast]
  );

  const updateProduct = useCallback(
    async (
      productId: number,
      patch: Partial<Pick<Product, 'nom' | 'prix' | 'unite' | 'cat' | 'sub' | 'desc'>>
    ) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/products/${productId}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        if (!ok) {
          showToast(body.message || 'Mise à jour refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastProductUpdated'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const deleteProduct = useCallback(
    async (productId: number): Promise<boolean> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/products/${productId}`, {
          method: 'DELETE',
        });
        if (!ok) {
          showToast(body.message || 'Suppression refusée.', 'error');
          return false;
        }
        if (body.state) applyServerState(body.state);
        setData((prev) => ({
          ...prev,
          cart: prev.cart.filter((c) => c.productId !== productId),
        }));
        showToast(translate(lang, 'toastProductDeleted'));
        return true;
      } catch {
        showToast('Erreur réseau.', 'error');
        return false;
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addCategory = useCallback(
    async (nom: string, subs: string) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify({ nom, subs }),
        });
        if (!ok) {
          showToast(body.message || 'Action refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastCategoryAdded', { nom }));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addUser = useCallback(
    async (payload: Omit<UserAccount, 'id' | 'actif'>): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          const msg = body.message || 'Création refusée.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastUserCreated', { name: payload.name }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const toggleUserActive = useCallback(
    async (userId: number) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/users/${userId}/toggle`, { method: 'PATCH' });
        if (!ok) {
          showToast(body.message || 'Action refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastUserStatusUpdated'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const updateUserRole = useCallback(
    async (userId: number, role: UserAccount['role']) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/users/${userId}/role`, {
          method: 'PATCH',
          body: JSON.stringify({ role }),
        });
        if (!ok) {
          showToast(body.message || 'Modification refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastRoleUpdated'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const resetUserPassword = useCallback(
    async (userId: number, newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{ ok: boolean; message?: string }>(
          `/api/admin/users/${userId}/reset-password`,
          {
            method: 'POST',
            body: JSON.stringify({ newPassword }),
          }
        );
        if (!ok) {
          const msg = body.message || 'Réinitialisation impossible.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        showToast(translate(lang, 'toastPwdResetAdmin'));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, showToast]
  );

  const lookupRecoveryAccount = useCallback(
    async (identifier: string): Promise<{ ok: boolean; message?: string; error?: string }> => {
      try {
        const { ok, body } = await apiFetch<{ ok: boolean; message?: string }>(
          '/api/auth/recover/request',
          {
            method: 'POST',
            body: JSON.stringify({ identifier }),
          }
        );
        if (!ok) {
          return { ok: false, error: body.message || 'Demande refusée.' };
        }
        return { ok: true, message: body.message };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch]
  );

  const forgotPasswordReset = useCallback(
    async (
      identifier: string,
      otp: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string; code?: string }> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          code?: string;
          message?: string;
        }>('/api/auth/recover/reset', {
          method: 'POST',
          body: JSON.stringify({ identifier, otp, newPassword }),
        });
        if (!ok) {
          return { ok: false, error: body.message || translate(lang, 'forgotVerifyInvalid') };
        }
        showToast(translate(lang, 'toastForgotPwdSaved', { code: body.code || identifier }));
        return { ok: true, code: body.code };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, showToast]
  );

  const toggleRolePermission = useCallback(
    async (roleId: string, permKey: string) => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/roles/${encodeURIComponent(roleId)}/permission`, {
          method: 'PATCH',
          body: JSON.stringify({ permKey }),
        });
        if (!ok) {
          showToast(body.message || 'Modification refusée.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addAnnexe = useCallback(
    async (payload: Omit<AnnexeInfo, 'id'>) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/admin/annexes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          showToast(body.message || 'Enregistrement impossible.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastAnnexeSaved', { nom: payload.nom }));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addLocalite = useCallback(
    async (payload: Omit<LocaliteClient, 'id'>): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/admin/localites', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          const msg = body.message || 'Ajout impossible.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        if (body.state) applyServerState(body.state);
        showToast(
          getStoredLang() === 'ar'
            ? `تمت إضافة ${payload.code} — ${payload.nom}`
            : `Localité ajoutée : ${payload.code} — ${payload.nom}`
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const updateLocalite = useCallback(
    async (
      id: string,
      payload: Partial<Omit<LocaliteClient, 'id'>>
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/localites/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          const msg = body.message || 'Mise à jour impossible.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        if (body.state) applyServerState(body.state);
        showToast(
          getStoredLang() === 'ar' ? 'تم تحديث المنطقة / الزبون بنجاح.' : 'Localité / client mis à jour.'
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const deleteLocalite = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/localites/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (!ok) {
          showToast(body.message || 'Suppression impossible.', 'error');
          return false;
        }
        if (body.state) applyServerState(body.state);
        showToast(
          getStoredLang() === 'ar' ? 'تم حذف المنطقة / الزبون.' : 'Localité / client supprimé.'
        );
        return true;
      } catch {
        showToast('Erreur réseau.', 'error');
        return false;
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const addDepot = useCallback(
    async (payload: Omit<DepotStation, 'id'>): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/admin/depots', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          const msg = body.message || 'Ajout impossible.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        if (body.state) applyServerState(body.state);
        showToast(
          getStoredLang() === 'ar'
            ? `تمت إضافة المحطة ${payload.code}`
            : `Station / dépôt ajouté : ${payload.code}`
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const updateDepot = useCallback(
    async (
      id: string,
      payload: Partial<Omit<DepotStation, 'id'>>
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/depots/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        if (!ok) {
          const msg = body.message || 'Mise à jour impossible.';
          showToast(msg, 'error');
          return { ok: false, error: msg };
        }
        if (body.state) applyServerState(body.state);
        showToast(
          getStoredLang() === 'ar' ? 'تم تحديث المحطة / المستودع بنجاح.' : 'Station / dépôt mis à jour.'
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const deleteDepot = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>(`/api/admin/depots/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (!ok) {
          showToast(body.message || 'Suppression impossible.', 'error');
          return false;
        }
        if (body.state) applyServerState(body.state);
        showToast(
          getStoredLang() === 'ar' ? 'تم حذف المحطة / المستودع.' : 'Station / dépôt supprimé.'
        );
        return true;
      } catch {
        showToast('Erreur réseau.', 'error');
        return false;
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const updateProfile = useCallback(
    async (profile: ActiveUser) => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{
          ok: boolean;
          message?: string;
          state?: Partial<PersistedState>;
        }>('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify(profile),
        });
        if (!ok) {
          showToast(body.message || 'Mise à jour impossible.', 'error');
          return;
        }
        if (body.state) applyServerState(body.state);
        showToast(translate(lang, 'toastProfileSaved'));
      } catch {
        showToast('Erreur réseau.', 'error');
      }
    },
    [apiFetch, applyServerState, showToast]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      try {
        const { ok, body } = await apiFetch<{ ok: boolean; message?: string }>(
          '/api/auth/change-password',
          {
            method: 'POST',
            body: JSON.stringify({ currentPassword, newPassword }),
          }
        );
        if (!ok) {
          return { ok: false, error: body.message || translate(lang, 'errCurrentPwdWrong') };
        }
        showToast(translate(lang, 'toastPwdChanged'));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau.' };
      }
    },
    [apiFetch, showToast]
  );

  const loginUser = useCallback(
    async (
      identifier: string,
      password: string,
      loginMode: LoginMode = 'client'
    ): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      if (!identifier.trim()) {
        return {
          ok: false,
          error:
            loginMode === 'client'
              ? lang === 'ar'
                ? 'يرجى إدخال رمز الزبون المسلّم من ملحقة نفطال.'
                : 'Veuillez saisir votre code client remis par l’annexe Naftal.'
              : lang === 'ar'
              ? 'يرجى إدخال البريد الإلكتروني المهني.'
              : 'Veuillez saisir votre adresse e-mail professionnelle.',
        };
      }
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ identifier: identifier.trim(), password, loginMode }),
        });
        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const body = isJson ? await res.json().catch(() => null) : null;
        if (!res.ok || !body?.ok || !body.token || !body.state) {
          if (!isJson || !body?.message) {
            return {
              ok: false,
              error:
                lang === 'ar'
                  ? `تعذر الاتصال بخادم تسجيل الدخول (HTTP ${res.status}). تحقق من نشر /api/index.js على Vercel.`
                  : `API d’authentification inaccessible (HTTP ${res.status}). Vérifiez le déploiement de /api/index.js sur Vercel.`,
            };
          }
          const serverMsg = String(body.message);
          const arErrorMap: Record<string, string> = {
            'Identifiant ou mot de passe incorrect.': 'المعرّف أو كلمة المرور غير صحيحة.',
            'Ce compte est suspendu. Contactez votre administrateur.': 'هذا الحساب موقوف. تواصل مع المدير.',
            'Veuillez saisir votre code client (sans @).': 'يرجى إدخال رمز الزبون فقط (بدون @).',
            'Veuillez saisir votre adresse e-mail professionnelle.': 'يرجى إدخال البريد الإلكتروني المهني.',
            'Le directeur et les employés doivent se connecter avec leur adresse e-mail.': 'المدير والموظف يسجلان الدخول بالبريد الإلكتروني فقط.',
            'Les clients doivent se connecter avec leur code client remis par l’annexe Naftal.': 'الزبون يسجل الدخول برمز الزبون المسلّم من ملحقة نفطال فقط.',
            'Ce compte ne correspond pas à l’espace Directeur.': 'هذا الحساب لا ينتمي إلى فضاء المدير.',
            'Ce compte ne correspond pas à l’espace Employé.': 'هذا الحساب لا ينتمي إلى فضاء الموظف.',
            'Ce compte ne correspond pas à l’espace Client.': 'هذا الحساب لا ينتمي إلى فضاء الزبون.',
          };
          const localizedMsg = lang === 'ar' ? (arErrorMap[serverMsg] || serverMsg) : serverMsg;
          return { ok: false, error: localizedMsg };
        }

        saveStoredToken(body.token);
        setAuthToken(body.token);
        tokenRef.current = body.token;
        applyServerState(body.state);
        setPrefillLoginCode('');

        const u = body.user as ActiveUser;
        showToast(
          translate(lang, 'toastConnected', {
            name: u.name,
            profil: trProfil(u.profilType || u.role, lang),
          })
        );
        setRoute('dashboard');
        syncHash('dashboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Impossible de joindre le serveur d’authentification.' };
      }
    },
    [applyServerState, showToast, syncHash]
  );

  const logoutUser = useCallback(() => {
    const lang = getStoredLang();
    saveStoredToken(null);
    setAuthToken(null);
    tokenRef.current = null;
    setData((prev) => ({
      ...createVisitorState(),
      products: prev.products,
      categories: prev.categories,
      annexes: prev.annexes,
      reviews: prev.reviews,
      cart: prev.cart,
    }));
    showToast(translate(lang, 'toastDisconnected'), 'info');
    setRoute('connexion');
    syncHash('connexion');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [showToast, syncHash]);

  const registerUser = useCallback(
    async (payload: {
      code?: string;
      name: string;
      email: string;
      tel: string;
      typeCompte: string;
      annexe?: string;
      adresse: string;
      password: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const lang = getStoredLang();
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify(payload),
        });
        const body = await res.json().catch(() => ({ ok: false }));
        if (!res.ok || !body?.ok || !body.token || !body.state) {
          return { ok: false, error: body?.message || 'Inscription refusée.' };
        }
        saveStoredToken(body.token);
        setAuthToken(body.token);
        tokenRef.current = body.token;
        applyServerState(body.state);

        const u = body.user as ActiveUser;
        showToast(
          translate(lang, 'toastRegistered', {
            code: u.code || '',
            profil: trProfil(u.profilType || u.role, lang),
          })
        );
        setRoute('dashboard');
        syncHash('dashboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de l’inscription.' };
      }
    },
    [applyServerState, showToast, syncHash]
  );

  const exportXamppSql = useCallback(() => {
    const sqlContent = generateXamppMySqlDump(data);
    const blob = new Blob([sqlContent], { type: 'application/sql;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'naftal_service_xampp.sql';
    link.click();
    URL.revokeObjectURL(url);
    showToast(translate(getStoredLang(), 'toastSqlExported'));
  }, [data, showToast]);

  const applySyncedDatabaseState = useCallback(
    (pulled: Partial<PersistedState>) => {
      setData((prev) => ({
        ...prev,
        ...pulled,
        cart: prev.cart,
      }));
      showToast(translate(getStoredLang(), 'toastDbSynced'));
    },
    [showToast]
  );

  const resetDemoData = useCallback(async () => {
    const lang = getStoredLang();
    try {
      const { ok, body } = await apiFetch<{
        ok: boolean;
        message?: string;
        state?: Partial<PersistedState>;
      }>('/api/admin/reset-demo', { method: 'POST' });
      if (!ok) {
        showToast(body.message || 'Action réservée à l’Administrateur.', 'error');
        return;
      }
      if (body.state) applyServerState(body.state);
      showToast(translate(lang, 'toastDemoReset'));
    } catch {
      showToast('Erreur réseau.', 'error');
    }
  }, [apiFetch, applyServerState, showToast]);

  const scopedNotifications = filterNotificationsForUser(data.notifications, data.user);
  const cartCount = data.cart.reduce((s, i) => s + i.qty, 0);
  const unreadNotificationsCount = scopedNotifications.filter((n) => !n.lu).length;

  return (
    <StoreContext.Provider
      value={{
        ...data,
        route,
        selectedProductId,
        productEditMode,
        setProductEditMode,
        selectedOrderId,
        catalogCategory,
        catalogQuery,
        orderFilter,
        prefillLoginCode,
        preferredLoginMode,
        authReady,
        toastMessage: toastState?.message ?? null,
        toastTone: toastState?.tone ?? 'success',
        cartCount,
        unreadNotificationsCount,
        scopedNotifications,
        localites:
          Array.isArray(data.localites) && data.localites.length > 0
            ? data.localites
            : REAL_LOCALITES,
        depots:
          Array.isArray(data.depots) && data.depots.length > 0
            ? data.depots
            : REAL_DEPOTS,
        hasPermission,
        go,
        setCatalogCategory,
        setCatalogQuery,
        setOrderFilter,
        setPrefillLoginCode,
        setPreferredLoginMode,
        navigateToLoginWithCode,
        showToast,
        ensureAdminAuthToken,
        addToCart,
        buyNow,
        updateCartQty,
        removeFromCart,
        submitOrder,
        updateOrderStatus,
        recordPayment,
        assignDriver,
        updateDeliverySchedule,
        markDeliveryCompleted,
        reportDeliveryFailed,
        recordStockMovement,
        reconcileInventoryGap,
        createClaim,
        replyClaim,
        addReview,
        addSupplier,
        toggleSupplierActive,
        markNotificationRead,
        markAllNotificationsRead,
        addProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        addUser,
        toggleUserActive,
        updateUserRole,
        resetUserPassword,
        forgotPasswordReset,
        lookupRecoveryAccount,
        toggleRolePermission,
        addAnnexe,
        addLocalite,
        updateLocalite,
        deleteLocalite,
        addDepot,
        updateDepot,
        deleteDepot,
        updateProfile,
        changePassword,
        loginUser,
        logoutUser,
        registerUser,
        exportXamppSql,
        applySyncedDatabaseState,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
