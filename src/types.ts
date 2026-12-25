export type LoginMode = 'client' | 'employe' | 'directeur';

export type Route =
  | 'accueil'
  | 'catalogue'
  | 'produit-detail'
  | 'panier'
  | 'connexion'
  | 'inscription'
  | 'localites'
  | 'depots'
  | 'schema'
  | 'suivi'
  | 'dashboard'
  | 'commandes'
  | 'commande-detail'
  | 'facture'
  | 'paiements'
  | 'livraisons'
  | 'reclamations'
  | 'avis'
  | 'stocks'
  | 'fournisseurs'
  | 'categories'
  | 'utilisateurs'
  | 'roles'
  | 'annexes'
  | 'rapports'
  | 'journal'
  | 'notifications'
  | 'profil'
  | 'database'
  | 'produit-form';

export type OrderStatus =
  | 'en_attente'
  | 'acceptee'
  | 'en_preparation'
  | 'prete'
  | 'en_livraison'
  | 'livree'
  | 'refusee';

export type DeliveryStatus = 'a_affecter' | 'en_cours' | 'livree' | 'echec';

export type ClaimStatus = 'en_cours' | 'traitee';

export type PaymentStatus = 'payee' | 'en_attente';

export interface Product {
  id: number;
  nom: string;
  ref: string;
  cat: string;
  sub: string;
  prix: number;
  unite: string;
  stock: number;
  stockComptable: number;
  icon: string;
  image?: string;
  desc: string;
  cds?: string;
}

export interface CartItem {
  productId: number;
  qty: number;
}

export interface OrderItem {
  nom: string;
  depot: string;
  qty: number;
  pu: number;
}

export interface Order {
  id: string;
  date: string;
  client: string;
  clientCode?: string;
  total: number;
  statut: OrderStatus;
  annexe: string;
  mode: string;
  adresse: string;
  paymentMethod?: string;
  paymentStatus?: PaymentStatus;
  motifRefus?: string;
  items: OrderItem[];
}

export interface Delivery {
  id: number;
  cmd: string;
  client: string;
  clientCode?: string;
  tel: string;
  adresse: string;
  prevue: string;
  creneau?: string;
  livreur: string;
  livreurCode?: string;
  echecMotif?: string;
  statut: DeliveryStatus;
}

export interface StockMovement {
  id: number;
  date: string;
  produit: string;
  depot: string;
  type: 'entree' | 'sortie';
  qty: number;
  motif: string;
}

export interface Claim {
  id: number;
  sujet: string;
  client: string;
  clientCode?: string;
  date: string;
  cmd: string;
  statut: ClaimStatus;
  desc: string;
  reponse: string;
}

export interface NotificationItem {
  id: number;
  titre: string;
  msg: string;
  date: string;
  lu: boolean;
  targetRoles?: UserRole[];
  targetClientCode?: string;
  targetLivreurCode?: string;
}

export interface PaymentRecord {
  id: number;
  reference: string;
  orderId: string;
  client: string;
  clientCode?: string;
  date: string;
  montant: number;
  methode: string;
  statut: PaymentStatus;
}

export interface ReviewItem {
  id: number;
  productId?: number;
  productName: string;
  client: string;
  clientCode?: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Supplier {
  id: number;
  code: string;
  nom: string;
  categorie: string;
  telephone: string;
  email: string;
  wilaya: string;
  actif: boolean;
}

export interface AuditLogEntry {
  id: number;
  date: string;
  utilisateur: string;
  role: string;
  action: string;
  cible: string;
  details: string;
}

export type UserRole =
  | 'Administrateur'
  | 'Employé commercial'
  | 'Livreur'
  | 'Client'
  | 'Visiteur';

export interface UserAccount {
  id: number;
  code: string;
  codeSecondary?: string;
  name: string;
  email: string;
  tel: string;
  password?: string;
  role: Exclude<UserRole, 'Visiteur'>;
  profilType: string;
  annexe: string;
  adresse?: string;
  actif: boolean;
}

export interface CategoryInfo {
  id: number;
  nom: string;
  subs: string;
}

export interface RoleConfig {
  id: string;
  nom: string;
  description: string;
  permissions: Record<string, boolean>;
}

export interface AnnexeInfo {
  id: number;
  nom: string;
  adresse: string;
  depots: string[];
  responsable: string;
  telephone: string;
}

export interface ActiveUser {
  authenticated: boolean;
  code?: string;
  name: string;
  role: UserRole;
  profilType?: string;
  email: string;
  telephone: string;
  annexe: string;
  adresse?: string;
}

export interface LocaliteClient {
  id: string;
  code: string;
  codeSecondary?: string;
  nom: string;
  type: 'PVA' | 'GL' | 'GD';
}

export interface DepotStation {
  id: string;
  code: string;
  raisonSociale: string;
  di: string;
  secteur: string;
  unite: string;
  region: 'Mostaganem' | 'Oran' | 'SBA';
}

export interface DatabaseConfig {
  mode: 'node_mysql' | 'php_bridge';
  host: string;
  port: number;
  database: string;
  username: string;
  charset: 'utf8mb4' | 'utf8' | 'latin1';
  timeoutMs: number;
  phpBridgeUrl: string;
}

export interface DatabaseTableStatus {
  name: string;
  exists: boolean;
  rows: number;
}

export interface DatabaseTestResult {
  ok: boolean;
  testedAt: string;
  mode: 'node_mysql' | 'php_bridge';
  latencyMs: number;
  serverVersion?: string;
  databaseExists?: boolean;
  tablesFound?: number;
  expectedTablesCount?: number;
  tables?: DatabaseTableStatus[];
  message: string;
  hint?: string;
}

export interface PersistedState {
  user: ActiveUser;
  products: Product[];
  cart: CartItem[];
  orders: Order[];
  deliveries: Delivery[];
  movements: StockMovement[];
  claims: Claim[];
  notifications: NotificationItem[];
  payments: PaymentRecord[];
  reviews: ReviewItem[];
  suppliers: Supplier[];
  auditLogs: AuditLogEntry[];
  users: UserAccount[];
  categories: CategoryInfo[];
  roles: RoleConfig[];
  annexes: AnnexeInfo[];
  localites?: LocaliteClient[];
  depots?: DepotStation[];
}
