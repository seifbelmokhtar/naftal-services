import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_STATE } from './src/data/initialData';
import { REAL_DEPOTS, REAL_LOCALITES } from './src/data/naftalCatalogAndNetwork';
import {
  ActiveUser,
  AnnexeInfo,
  AuditLogEntry,
  CategoryInfo,
  Claim,
  Delivery,
  DepotStation,
  LocaliteClient,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentRecord,
  PersistedState,
  Product,
  ReviewItem,
  RoleConfig,
  StockMovement,
  Supplier,
  UserAccount,
  UserRole,
} from './src/types';
import {
  extractClientCodeFromLabel,
  filterClaimsForUser,
  filterDeliveriesForUser,
  filterNotificationsForUser,
  filterOrdersForUser,
  filterPaymentsForUser,
} from './src/utils/rbac';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const STORE_DIR = process.env.NAFTAL_DATA_DIR
  ? path.resolve(process.env.NAFTAL_DATA_DIR)
  : IS_SERVERLESS
  ? path.join('/tmp', 'naftal-service-data')
  : path.resolve(__dirname, '.data');
const STORE_FILE = path.join(STORE_DIR, 'naftal-store.json');

export interface ServerUserRecord extends Omit<UserAccount, 'password'> {
  passwordHash: string;
}

export interface ServerStoreState {
  products: Product[];
  orders: Order[];
  deliveries: Delivery[];
  movements: StockMovement[];
  claims: Claim[];
  notifications: NotificationItem[];
  payments: PaymentRecord[];
  reviews: ReviewItem[];
  suppliers: Supplier[];
  auditLogs: AuditLogEntry[];
  users: ServerUserRecord[];
  categories: CategoryInfo[];
  roles: RoleConfig[];
  annexes: AnnexeInfo[];
  localites: LocaliteClient[];
  depots: DepotStation[];
}

export interface OtpChallenge {
  hash: string;
  targetCode: string;
  targetEmail: string;
  purpose: 'recover' | 'order';
  expiresAt: number;
  attempts: number;
}

const SCRYPT_PARAMS = { N: 8192, r: 8, p: 1 } as const;

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  if (!plain || !storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;
  try {
    const derived = crypto.scryptSync(plain, salt, 64, SCRYPT_PARAMS);
    const expected = Buffer.from(hexDigest, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashOtp(code: string, secretSalt: string): string {
  return crypto.createHash('sha256').update(`${secretSalt}:${code}`).digest('hex');
}

function getInitialSeedPassword(_account: UserAccount): string {
  return process.env.NAFTAL_SEED_PASSWORD?.trim() || 'Naftal@2026';
}

export function sanitizeUserPublic(u: ServerUserRecord): UserAccount {
  return {
    id: u.id,
    code: u.code,
    codeSecondary: u.codeSecondary,
    name: u.name,
    email: u.email,
    tel: u.tel,
    role: u.role,
    profilType: u.profilType,
    annexe: u.annexe,
    adresse: u.adresse,
    actif: u.actif,
  };
}

export function toActiveUser(u: ServerUserRecord): ActiveUser {
  return {
    authenticated: true,
    code: u.code,
    name: u.name,
    role: u.role,
    profilType: u.profilType,
    email: u.email,
    telephone: u.tel,
    annexe: u.annexe,
    adresse: u.adresse,
  };
}

export function createInitialServerState(): ServerStoreState {
  const users: ServerUserRecord[] = INITIAL_STATE.users.map((u) => {
    const clean = { ...u };
    delete clean.password;
    return {
      ...clean,
      passwordHash: hashPassword(getInitialSeedPassword(u)),
    };
  });

  return {
    products: structuredClone(INITIAL_STATE.products),
    orders: structuredClone(INITIAL_STATE.orders),
    deliveries: structuredClone(INITIAL_STATE.deliveries),
    movements: structuredClone(INITIAL_STATE.movements),
    claims: structuredClone(INITIAL_STATE.claims),
    notifications: structuredClone(INITIAL_STATE.notifications),
    payments: structuredClone(INITIAL_STATE.payments),
    reviews: structuredClone(INITIAL_STATE.reviews),
    suppliers: structuredClone(INITIAL_STATE.suppliers),
    auditLogs: structuredClone(INITIAL_STATE.auditLogs),
    users,
    categories: structuredClone(INITIAL_STATE.categories),
    roles: structuredClone(INITIAL_STATE.roles),
    annexes: structuredClone(INITIAL_STATE.annexes),
    localites: structuredClone(REAL_LOCALITES),
    depots: structuredClone(REAL_DEPOTS),
  };
}

export function loadOrInitServerState(): ServerStoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerStoreState>;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        parsed.users.length > 0 &&
        Array.isArray(parsed.products)
      ) {
        const base = createInitialServerState();
        return {
          ...base,
          ...parsed,
          orders: (parsed.orders || base.orders).map((o) => ({
            ...o,
            clientCode: o.clientCode || extractClientCodeFromLabel(o.client),
          })),
          deliveries: (parsed.deliveries || base.deliveries).map((d) => ({
            ...d,
            clientCode: d.clientCode || extractClientCodeFromLabel(d.client),
          })),
          claims: (parsed.claims || base.claims).map((c) => ({
            ...c,
            clientCode: c.clientCode || extractClientCodeFromLabel(c.client),
          })),
          payments: (parsed.payments || base.payments).map((p) => ({
            ...p,
            clientCode: p.clientCode || extractClientCodeFromLabel(p.client),
          })),
          localites:
            Array.isArray(parsed.localites) && parsed.localites.length > 0
              ? parsed.localites
              : base.localites,
          depots:
            Array.isArray(parsed.depots) && parsed.depots.length > 0
              ? parsed.depots
              : base.depots,
        };
      }
    }
  } catch {
    // Fall back to fresh initial store
  }
  const initial = createInitialServerState();
  saveServerState(initial);
  return initial;
}

export function saveServerState(state: ServerStoreState): void {
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    const tmp = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, STORE_FILE);
  } catch {
    // Non-fatal in read-only containers
  }
}

export function buildScopedPortalState(
  store: ServerStoreState,
  caller: ServerUserRecord
): Omit<PersistedState, 'cart'> {
  const activeUser = toActiveUser(caller);
  const role = caller.role;

  // Users directory scoping:
  // - Administrateur sees full user list (without password hashes)
  // - Employé commercial sees Livreurs & Clients (needed to assign drivers & create orders), never Admin/other staff credentials
  // - Livreur & Client see ONLY their own user record
  const visibleUsers: UserAccount[] =
    role === 'Administrateur'
      ? store.users.map(sanitizeUserPublic)
      : role === 'Employé commercial'
      ? store.users
          .filter((u) => u.role === 'Livreur' || u.role === 'Client' || u.code === caller.code)
          .map(sanitizeUserPublic)
      : [sanitizeUserPublic(caller)];

  const scopedOrders = filterOrdersForUser(store.orders, activeUser);
  const scopedPayments = filterPaymentsForUser(store.payments, store.orders, activeUser);
  const scopedDeliveries = filterDeliveriesForUser(store.deliveries, activeUser);
  const scopedClaims = filterClaimsForUser(store.claims, activeUser);
  const scopedNotifications = filterNotificationsForUser(store.notifications, activeUser);

  const canSeeSuppliers = role === 'Administrateur' || role === 'Employé commercial';
  const canSeeMovements = role === 'Administrateur' || role === 'Employé commercial';
  const canSeeAudit = role === 'Administrateur';
  const canSeeReviews = role !== 'Livreur';

  return {
    user: activeUser,
    products: store.products,
    orders: scopedOrders,
    deliveries: scopedDeliveries,
    movements: canSeeMovements ? store.movements : [],
    claims: scopedClaims,
    notifications: scopedNotifications,
    payments: scopedPayments,
    reviews: canSeeReviews ? store.reviews : [],
    suppliers: canSeeSuppliers ? store.suppliers : [],
    auditLogs: canSeeAudit ? store.auditLogs : [],
    users: visibleUsers,
    categories: store.categories,
    roles: store.roles,
    annexes: store.annexes,
    localites:
      role === 'Administrateur' || role === 'Employé commercial' || role === 'Client'
        ? store.localites
        : [],
    depots:
      role === 'Administrateur' || role === 'Employé commercial' ? store.depots : [],
  };
}

export function buildPublicBootstrap(store: ServerStoreState) {
  return {
    products: store.products,
    categories: store.categories,
    annexes: store.annexes,
    reviews: store.reviews.map((r) => ({
      ...r,
      // Mask full internal client code on public catalog page while keeping display label clean
      client: r.client.replace(/\s*\([A-Za-z0-9_-]+\)\s*$/, ''),
    })),
    localitesCount: store.localites.length,
    depotsCount: store.depots.length,
  };
}

export function formatServerDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatServerDateTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${formatServerDate()} ${hh}:${min}`;
}

export function hasRolePermission(
  store: ServerStoreState,
  role: UserRole,
  permissionKey: string
): boolean {
  if (role === 'Administrateur') return true;
  const roleId = role === 'Employé commercial' ? 'commercial' : role === 'Livreur' ? 'livreur' : '';
  if (!roleId) return false;
  const cfg = store.roles.find((r) => r.id === roleId);
  return Boolean(cfg?.permissions?.[permissionKey]);
}

export const ALLOWED_CLIENT_SELF_REG_PROFILS = new Map<string, string>([
  ['PVA (Point de Vente Agréé)', 'Client PVA'],
  ['Client PVA', 'Client PVA'],
  ['GL (Gérance Libre)', 'Client GL'],
  ['Client GL', 'Client GL'],
  ['GD (Gestion Directe)', 'Client GD'],
  ['Client GD', 'Client GD'],
  ['Station S/S GD', 'Station S/S GD'],
  ['Entreprise', 'Client Entreprise'],
  ['Client Entreprise', 'Client Entreprise'],
]);

export const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'en_attente',
  'acceptee',
  'en_preparation',
  'prete',
  'en_livraison',
  'livree',
  'refusee',
]);
