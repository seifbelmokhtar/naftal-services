import express from 'express';
import type { Request, Response, NextFunction, Express } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ALLOWED_CLIENT_SELF_REG_PROFILS,
  buildPublicBootstrap,
  buildScopedPortalState,
  createInitialServerState,
  formatServerDate,
  formatServerDateTime,
  hashOtp,
  hashPassword,
  hasRolePermission,
  loadOrInitServerState,
  OtpChallenge,
  saveServerState,
  ServerStoreState,
  ServerUserRecord,
  toActiveUser,
  VALID_ORDER_STATUSES,
  verifyPassword,
} from './serverAuthStore';
import {
  DeliveryStatus,
  OrderItem,
  OrderStatus,
  UserRole,
} from './src/types';
import {
  deliveryBelongsToDriver,
  extractClientCodeFromLabel,
  filterNotificationsForUser,
  isStaffRole,
  recordBelongsToClient,
} from './src/utils/rbac';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const AUTH_SECRET =
  process.env.NAFTAL_AUTH_SECRET && process.env.NAFTAL_AUTH_SECRET.length >= 16
    ? process.env.NAFTAL_AUTH_SECRET
    : crypto.randomBytes(32).toString('hex');
const OTP_SALT = crypto.randomBytes(16).toString('hex');
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const ALLOWED_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const ALLOWED_MYSQL_PORTS = new Set([3306, 3307, 3308, 3309, 33060]);
const ALLOWED_CHARSETS = new Set(['utf8mb4', 'utf8', 'latin1']);

interface RateBucket {
  count: number;
  resetAt: number;
}
interface LoginFailureBucket {
  count: number;
  lockedUntil: number;
  resetAt: number;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

interface SessionTokenPayload {
  sub: string;
  name: string;
  role: Exclude<UserRole, 'Visiteur'>;
  profilType: string;
  exp: number;
}

function signSessionToken(user: ServerUserRecord): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payloadObj: SessionTokenPayload = {
    sub: user.code,
    name: user.name,
    role: user.role,
    profilType: user.profilType,
    exp: expiresAt,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sigB64}`, expiresAt };
}

function verifyTokenRaw(token: string): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeEqualStr(sigB64, expectedSig)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as SessionTokenPayload;
    if (!parsed || !parsed.sub || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const hostHeader = (req.headers.host || '').split(':')[0].toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .split(':')[0]
      .trim()
      .toLowerCase();
    const originHost = parsed.hostname.toLowerCase();
    return (
      originHost === hostHeader ||
      (Boolean(forwardedHost) && originHost === forwardedHost) ||
      originHost === 'localhost' ||
      originHost === '127.0.0.1' ||
      originHost.endsWith('.vercel.app') ||
      originHost.endsWith('.run.app')
    );
  } catch {
    return false;
  }
}

const EXPECTED_TABLES = [
  'annexes',
  'users',
  'categories',
  'products',
  'orders',
  'order_items',
  'deliveries',
  'stock_movements',
  'claims',
  'payments',
  'reviews',
  'suppliers',
  'audit_logs',
];

interface DbConnParams {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  charset: string;
  timeoutMs: number;
}

function buildErrorHint(err: unknown): { code: string; safeMsg: string; hint: string } {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';

  let safeMsg = 'Impossible d’exécuter l’opération MySQL demandée.';
  let hint =
    'Vérifiez que le module MySQL est démarré dans XAMPP Control Panel et que le port correspond (3306 par défaut).';
  if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT') {
    safeMsg = 'Connexion au serveur MySQL local refusée ou expirée.';
    hint =
      'Aucun serveur MySQL local accessible depuis cet hôte. En local sur votre PC, démarrez MySQL dans XAMPP ; depuis l’aperçu cloud, utilisez le mode « Pont PHP XAMPP » vers http://localhost/...';
  } else if (code === 'ER_ACCESS_DENIED_ERROR') {
    safeMsg = 'Authentification MySQL refusée pour cet utilisateur.';
    hint =
      'Identifiants refusés par MySQL. Dans XAMPP par défaut, l’utilisateur est « root » avec un mot de passe vide.';
  } else if (code === 'ER_BAD_DB_ERROR') {
    safeMsg = 'Base de données MySQL introuvable.';
    hint = 'Cliquez sur « Auto-Init Base & Tables » pour créer automatiquement la base sur XAMPP.';
  }
  return { code, safeMsg, hint };
}

function cleanText(val: unknown, maxLen = 255): string {
  return String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>{}$\\^`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanCode(val: unknown, maxLen = 40): string {
  return String(val ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_.\-/]/g, '')
    .slice(0, maxLen);
}

function isValidEmailServer(val: string): boolean {
  return !/\s/.test(val) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
}

function isValidPhoneServer(val: string): boolean {
  const digits = val.replace(/[^\d+]/g, '');
  if (!digits) return false;
  if (digits.startsWith('+213')) {
    const nat = digits.slice(4);
    return /^[567]\d{8}$/.test(nat) || /^[234]\d{7,8}$/.test(nat);
  }
  if (digits.startsWith('+')) {
    return /^\+\d{8,15}$/.test(digits);
  }
  if (/^0[567]\d{8}$/.test(digits)) return true;
  if (/^0[234]\d{7,8}$/.test(digits)) return true;
  return false;
}

function isStrongPasswordServer(pwd: string): boolean {
  return (
    typeof pwd === 'string' &&
    pwd.length >= 8 &&
    pwd.length <= 128 &&
    /[A-Za-z\u0600-\u06FF]/.test(pwd) &&
    /\d/.test(pwd)
  );
}

function validateSyncPayload(payload: Record<string, unknown>): string | null {
  const allowedRoles = new Set(['Administrateur', 'Employé commercial', 'Livreur', 'Client']);
  const allowedOrderStatuses = new Set([
    'en_attente',
    'acceptee',
    'en_preparation',
    'prete',
    'en_livraison',
    'livree',
    'refusee',
  ]);
  const allowedDeliveryStatuses = new Set(['a_affecter', 'en_cours', 'livree', 'echec']);

  const annexes = Array.isArray(payload.annexes) ? payload.annexes : [];
  for (const a of annexes) {
    if (!a || typeof a !== 'object') return 'Données annexe invalides.';
    const row = a as Record<string, unknown>;
    if (!Number.isFinite(Number(row.id)) || cleanText(row.nom, 180).length < 2) {
      return 'Annexe invalide : identifiant ou nom manquant.';
    }
    const tel = cleanText(row.telephone, 40);
    if (tel && !isValidPhoneServer(tel)) {
      return `Téléphone d’annexe invalide (${tel}).`;
    }
  }

  const users = Array.isArray(payload.users) ? payload.users : [];
  for (const u of users) {
    if (!u || typeof u !== 'object') return 'Données utilisateur invalides.';
    const row = u as Record<string, unknown>;
    const code = cleanCode(row.code, 40);
    const name = cleanText(row.name, 160);
    const email = cleanText(row.email, 160).toLowerCase();
    const role = String(row.role ?? 'Client');
    if (!Number.isFinite(Number(row.id)) || code.length < 2 || name.length < 2) {
      return `Compte utilisateur invalide (${code || 'sans code'}).`;
    }
    if (!isValidEmailServer(email)) {
      return `Adresse e-mail invalide pour le compte ${code}.`;
    }
    if (!allowedRoles.has(role)) {
      return `Rôle non autorisé pour le compte ${code}.`;
    }
  }

  const products = Array.isArray(payload.products) ? payload.products : [];
  for (const p of products) {
    if (!p || typeof p !== 'object') return 'Données produit invalides.';
    const row = p as Record<string, unknown>;
    const prix = Number(row.prix ?? 0);
    const stock = Number(row.stock ?? 0);
    const stockC = Number(row.stockComptable ?? row.stock ?? 0);
    if (
      !Number.isFinite(Number(row.id)) ||
      cleanText(row.nom, 200).length < 2 ||
      !Number.isFinite(prix) ||
      prix < 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      !Number.isInteger(stockC) ||
      stockC < 0
    ) {
      return `Produit invalide ou montant/stock négatif (${cleanText(row.nom, 60)}).`;
    }
  }

  const orders = Array.isArray(payload.orders) ? payload.orders : [];
  for (const o of orders) {
    if (!o || typeof o !== 'object') return 'Données commande invalides.';
    const row = o as Record<string, unknown>;
    const orderId = cleanCode(row.id, 40);
    const total = Number(row.total ?? 0);
    const statut = String(row.statut ?? 'en_attente');
    if (!orderId || !Number.isFinite(total) || total < 0 || !allowedOrderStatuses.has(statut)) {
      return `Commande invalide (${orderId || 'sans référence'}).`;
    }
    const items = Array.isArray(row.items) ? row.items : [];
    for (const it of items) {
      if (!it || typeof it !== 'object') return `Article invalide dans ${orderId}.`;
      const item = it as Record<string, unknown>;
      const qty = Number(item.qty ?? 0);
      const pu = Number(item.pu ?? 0);
      if (!Number.isInteger(qty) || qty < 1 || !Number.isFinite(pu) || pu < 0) {
        return `Quantité ou prix article invalide dans ${orderId}.`;
      }
    }
  }

  const deliveries = Array.isArray(payload.deliveries) ? payload.deliveries : [];
  for (const d of deliveries) {
    if (!d || typeof d !== 'object') return 'Données livraison invalides.';
    const row = d as Record<string, unknown>;
    if (!allowedDeliveryStatuses.has(String(row.statut ?? 'a_affecter'))) {
      return 'Statut de livraison invalide.';
    }
  }

  const movements = Array.isArray(payload.movements) ? payload.movements : [];
  for (const m of movements) {
    if (!m || typeof m !== 'object') return 'Mouvement de stock invalide.';
    const row = m as Record<string, unknown>;
    const qty = Number(row.qty ?? 0);
    if (!Number.isInteger(qty) || qty < 1 || (row.type !== 'entree' && row.type !== 'sortie')) {
      return 'Mouvement de stock invalide (type ou quantité).';
    }
  }

  const reviews = Array.isArray(payload.reviews) ? payload.reviews : [];
  for (const rv of reviews) {
    if (!rv || typeof rv !== 'object') return 'Avis client invalide.';
    const row = rv as Record<string, unknown>;
    const rating = Number(row.rating ?? 5);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return 'Note d’avis invalide (doit être comprise entre 1 et 5).';
    }
  }

  const suppliers = Array.isArray(payload.suppliers) ? payload.suppliers : [];
  for (const sp of suppliers) {
    if (!sp || typeof sp !== 'object') return 'Données fournisseur invalides.';
    const row = sp as Record<string, unknown>;
    const email = cleanText(row.email, 160).toLowerCase();
    const tel = cleanText(row.telephone, 40);
    if (cleanCode(row.code, 40).length < 2 || cleanText(row.nom, 200).length < 2) {
      return 'Fournisseur invalide : code ou raison sociale manquant.';
    }
    if (email && !isValidEmailServer(email)) {
      return `E-mail fournisseur invalide (${email}).`;
    }
    if (tel && !isValidPhoneServer(tel)) {
      return `Téléphone fournisseur invalide (${tel}).`;
    }
  }

  return null;
}

async function ensureNaftalSchema(
  conn: mysql.Connection,
  database: string,
  charset: string
): Promise<void> {
  const collation = `${charset}_unicode_ci`;
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET ${charset} COLLATE ${collation}`
  );
  await conn.query(`USE \`${database}\``);

  const ddlStatements = [
    `CREATE TABLE IF NOT EXISTS \`annexes\` (
      \`id\` BIGINT PRIMARY KEY,
      \`nom\` VARCHAR(180) NOT NULL,
      \`adresse\` VARCHAR(255) NOT NULL,
      \`depots\` TEXT NOT NULL,
      \`responsable\` VARCHAR(120) NOT NULL,
      \`telephone\` VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`users\` (
      \`id\` BIGINT PRIMARY KEY,
      \`code\` VARCHAR(40) NOT NULL UNIQUE,
      \`code_secondary\` VARCHAR(40) NULL,
      \`name\` VARCHAR(160) NOT NULL,
      \`email\` VARCHAR(160) NOT NULL UNIQUE,
      \`tel\` VARCHAR(40) NOT NULL,
      \`password_hash\` VARCHAR(255) NULL,
      \`password_plain_demo\` VARCHAR(120) NULL,
      \`role\` ENUM('Administrateur','Employé commercial','Livreur','Client') NOT NULL,
      \`profil_type\` VARCHAR(80) NOT NULL,
      \`annexe\` VARCHAR(180) NOT NULL,
      \`adresse\` VARCHAR(255) NULL,
      \`actif\` TINYINT(1) NOT NULL DEFAULT 1,
      \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`categories\` (
      \`id\` BIGINT PRIMARY KEY,
      \`nom\` VARCHAR(100) NOT NULL UNIQUE,
      \`subs\` VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`products\` (
      \`id\` INT PRIMARY KEY,
      \`cds\` VARCHAR(16) NOT NULL DEFAULT '2278',
      \`ref\` VARCHAR(60) NOT NULL,
      \`nom\` VARCHAR(200) NOT NULL,
      \`cat\` VARCHAR(100) NOT NULL,
      \`sub\` VARCHAR(120) NOT NULL,
      \`prix\` DECIMAL(12,2) NOT NULL,
      \`unite\` VARCHAR(60) NOT NULL,
      \`stock\` INT NOT NULL DEFAULT 0,
      \`stock_comptable\` INT NOT NULL DEFAULT 0,
      \`description\` TEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`orders\` (
      \`id\` VARCHAR(40) PRIMARY KEY,
      \`date_cmd\` VARCHAR(30) NOT NULL,
      \`client\` VARCHAR(200) NOT NULL,
      \`client_code\` VARCHAR(40) NULL,
      \`total\` DECIMAL(12,2) NOT NULL,
      \`statut\` VARCHAR(40) NOT NULL,
      \`annexe\` VARCHAR(160) NOT NULL,
      \`mode_reception\` VARCHAR(80) NOT NULL,
      \`adresse\` VARCHAR(255) NOT NULL,
      \`payment_method\` VARCHAR(80) NOT NULL DEFAULT 'Virement bancaire',
      \`payment_status\` VARCHAR(40) NOT NULL DEFAULT 'en_attente',
      \`motif_refus\` TEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`order_items\` (
      \`id\` INT PRIMARY KEY AUTO_INCREMENT,
      \`order_id\` VARCHAR(40) NOT NULL,
      \`produit_nom\` VARCHAR(200) NOT NULL,
      \`depot\` VARCHAR(120) NOT NULL,
      \`qty\` INT NOT NULL,
      \`pu\` DECIMAL(12,2) NOT NULL,
      CONSTRAINT \`fk_order_items_order\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`deliveries\` (
      \`id\` BIGINT PRIMARY KEY,
      \`cmd\` VARCHAR(40) NOT NULL,
      \`client\` VARCHAR(200) NOT NULL,
      \`client_code\` VARCHAR(40) NULL,
      \`tel\` VARCHAR(40) NOT NULL,
      \`adresse\` VARCHAR(255) NOT NULL,
      \`prevue\` VARCHAR(30) NOT NULL,
      \`creneau\` VARCHAR(40) NOT NULL DEFAULT '08:00 - 12:00',
      \`livreur\` VARCHAR(120) NOT NULL,
      \`livreur_code\` VARCHAR(40) NULL,
      \`echec_motif\` TEXT NULL,
      \`statut\` VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`stock_movements\` (
      \`id\` BIGINT PRIMARY KEY,
      \`date_mvt\` VARCHAR(40) NOT NULL,
      \`produit\` VARCHAR(200) NOT NULL,
      \`depot\` VARCHAR(140) NOT NULL,
      \`type_mvt\` ENUM('entree','sortie') NOT NULL,
      \`qty\` INT NOT NULL,
      \`motif\` VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`claims\` (
      \`id\` BIGINT PRIMARY KEY,
      \`sujet\` VARCHAR(200) NOT NULL,
      \`client\` VARCHAR(200) NOT NULL,
      \`client_code\` VARCHAR(40) NULL,
      \`date_rec\` VARCHAR(40) NOT NULL,
      \`cmd\` VARCHAR(40) NOT NULL,
      \`statut\` VARCHAR(40) NOT NULL,
      \`description\` TEXT NOT NULL,
      \`reponse\` TEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`payments\` (
      \`id\` BIGINT PRIMARY KEY,
      \`reference\` VARCHAR(60) NOT NULL,
      \`order_id\` VARCHAR(40) NOT NULL,
      \`client\` VARCHAR(200) NOT NULL,
      \`client_code\` VARCHAR(40) NULL,
      \`date_pay\` VARCHAR(40) NOT NULL,
      \`montant\` DECIMAL(12,2) NOT NULL,
      \`methode\` VARCHAR(80) NOT NULL,
      \`statut\` VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`reviews\` (
      \`id\` BIGINT PRIMARY KEY,
      \`product_id\` INT NULL,
      \`product_name\` VARCHAR(200) NOT NULL,
      \`client\` VARCHAR(200) NOT NULL,
      \`client_code\` VARCHAR(40) NULL,
      \`rating\` TINYINT NOT NULL,
      \`comment\` TEXT NOT NULL,
      \`date_rev\` VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`suppliers\` (
      \`id\` BIGINT PRIMARY KEY,
      \`code\` VARCHAR(40) NOT NULL,
      \`nom\` VARCHAR(200) NOT NULL,
      \`categorie\` VARCHAR(120) NOT NULL,
      \`telephone\` VARCHAR(40) NOT NULL,
      \`email\` VARCHAR(160) NOT NULL,
      \`wilaya\` VARCHAR(80) NOT NULL,
      \`actif\` TINYINT(1) NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
    `CREATE TABLE IF NOT EXISTS \`audit_logs\` (
      \`id\` BIGINT PRIMARY KEY,
      \`date_op\` VARCHAR(40) NOT NULL,
      \`utilisateur\` VARCHAR(180) NOT NULL,
      \`role\` VARCHAR(60) NOT NULL,
      \`action\` VARCHAR(120) NOT NULL,
      \`cible\` VARCHAR(160) NOT NULL,
      \`details\` TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset}`,
  ];

  for (const ddl of ddlStatements) {
    await conn.query(ddl);
  }

  const alterColumns: Array<[string, string, string]> = [
    ['users', 'password_hash', 'VARCHAR(255) NULL AFTER `tel`'],
    ['orders', 'client_code', 'VARCHAR(40) NULL AFTER `client`'],
    ['deliveries', 'client_code', 'VARCHAR(40) NULL AFTER `client`'],
    ['deliveries', 'livreur_code', 'VARCHAR(40) NULL AFTER `livreur`'],
    ['deliveries', 'echec_motif', 'TEXT NULL AFTER `livreur_code`'],
    ['claims', 'client_code', 'VARCHAR(40) NULL AFTER `client`'],
    ['payments', 'client_code', 'VARCHAR(40) NULL AFTER `client`'],
    ['reviews', 'client_code', 'VARCHAR(40) NULL AFTER `client`'],
  ];

  for (const [table, col, def] of alterColumns) {
    const [existingCol] = await conn.execute<mysql.RowDataPacket[]>(
      'SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1',
      [database, table, col]
    );
    if (existingCol.length === 0) {
      await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${def}`);
    }
  }

  const secondaryIndexes: Array<[string, string, string]> = [
    ['products', 'idx_products_cat', '`cat`'],
    ['products', 'idx_products_ref', '`ref`'],
    ['orders', 'idx_orders_statut', '`statut`'],
    ['orders', 'idx_orders_date', '`date_cmd`'],
    ['orders', 'idx_orders_client_code', '`client_code`'],
    ['deliveries', 'idx_deliveries_cmd', '`cmd`'],
    ['deliveries', 'idx_deliveries_statut', '`statut`'],
    ['deliveries', 'idx_deliveries_livreur_code', '`livreur_code`'],
    ['payments', 'idx_payments_order_id', '`order_id`'],
    ['payments', 'idx_payments_statut', '`statut`'],
    ['payments', 'idx_payments_client_code', '`client_code`'],
    ['claims', 'idx_claims_statut', '`statut`'],
    ['claims', 'idx_claims_client_code', '`client_code`'],
    ['reviews', 'idx_reviews_product_id', '`product_id`'],
    ['audit_logs', 'idx_audit_logs_action', '`action`'],
  ];

  for (const [table, indexName, cols] of secondaryIndexes) {
    const [existingIdx] = await conn.execute<mysql.RowDataPacket[]>(
      'SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1',
      [database, table, indexName]
    );
    if (existingIdx.length === 0) {
      await conn.query(`ALTER TABLE \`${table}\` ADD INDEX \`${indexName}\` (${cols})`);
    }
  }
}

export function createNaftalApp(initialStore?: ServerStoreState): {
  app: Express;
  store: ServerStoreState;
} {
  const app = express();
  let store: ServerStoreState = initialStore ?? loadOrInitServerState();

  const rateBuckets = new Map<string, RateBucket>();
  const loginFailures = new Map<string, LoginFailureBucket>();
  const otpChallenges = new Map<string, OtpChallenge>();

  function createRateLimiter(maxRequests: number, windowMs: number) {
    return (req: Request, res: Response, next: NextFunction) => {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const key = `${req.path}:${ip}`;
      const now = Date.now();
      const bucket = rateBuckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
        return next();
      }
      if (bucket.count >= maxRequests) {
        const retrySec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retrySec));
        res.status(429).json({
          ok: false,
          latencyMs: 0,
          message: `Trop de requêtes effectuées. Réessayez dans ${retrySec} s.`,
        });
        return;
      }
      bucket.count += 1;
      return next();
    };
  }

  function authenticateRequest(req: Request): ServerUserRecord | null {
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) return null;
    const payload = verifyTokenRaw(bearer);
    if (!payload) return null;
    const user = store.users.find(
      (u) => u.code.toUpperCase() === payload.sub.toUpperCase() && u.actif
    );
    return user ?? null;
  }

  function requireAuth(
    req: Request,
    res: Response,
    allowedRoles?: Array<Exclude<UserRole, 'Visiteur'>>
  ): ServerUserRecord | null {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ ok: false, message: 'Origine de requête non autorisée.' });
      return null;
    }
    const caller = authenticateRequest(req);
    if (!caller) {
      res.status(401).json({
        ok: false,
        message: 'Authentification requise ou session expirée.',
      });
      return null;
    }
    if (allowedRoles && !allowedRoles.includes(caller.role)) {
      res.status(403).json({
        ok: false,
        message: `Accès refusé pour le rôle ${caller.role}.`,
      });
      return null;
    }
    return caller;
  }

  function pushAudit(
    actor: ServerUserRecord | { name: string; code?: string; role: string },
    action: string,
    cible: string,
    details: string
  ) {
    const nextId = (store.auditLogs[0]?.id ?? 0) + store.auditLogs.length + 1;
    store.auditLogs.unshift({
      id: nextId,
      date: formatServerDateTime(),
      utilisateur: actor.code ? `${actor.name} (${actor.code})` : actor.name,
      role: actor.role,
      action,
      cible,
      details,
    });
  }

  function pushNotification(params: {
    titre: string;
    msg: string;
    targetRoles: UserRole[];
    targetClientCode?: string;
    targetLivreurCode?: string;
  }) {
    const nextId =
      store.notifications.reduce((max, n) => Math.max(max, n.id), 0) + 1;
    store.notifications.unshift({
      id: nextId,
      titre: params.titre,
      msg: params.msg,
      date: formatServerDateTime(),
      lu: false,
      targetRoles: params.targetRoles,
      targetClientCode: params.targetClientCode,
      targetLivreurCode: params.targetLivreurCode,
    });
  }

  function validateDbRequest(
    req: Request,
    res: Response,
    requireDatabase = false
  ): DbConnParams | null {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({
        ok: false,
        latencyMs: 0,
        message: 'Origine de requête non autorisée.',
      });
      return null;
    }

    const requestedWith = req.headers['x-requested-with'];
    const caller = authenticateRequest(req);

    if (requestedWith !== 'XMLHttpRequest' || !caller || caller.role !== 'Administrateur') {
      res.status(401).json({
        ok: false,
        latencyMs: 0,
        message: 'Session administrateur expirée ou non authentifiée. Reconnectez-vous en tant qu’Administrateur.',
      });
      return null;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const host = typeof body.host === 'string' ? body.host.trim().toLowerCase() : '127.0.0.1';
    const port = Number(body.port ?? 3306);
    const database = typeof body.database === 'string' ? body.database.trim() : 'naftal_service';
    const username = typeof body.username === 'string' ? body.username.trim() : 'root';
    const password = typeof body.password === 'string' ? body.password : '';
    const charset = typeof body.charset === 'string' ? body.charset.trim() : 'utf8mb4';
    const timeoutMs = Math.min(5000, Math.max(500, Number(body.timeoutMs ?? 2500) || 2500));

    if (!ALLOWED_LOCAL_HOSTS.has(host)) {
      res.status(400).json({
        ok: false,
        latencyMs: 0,
        message:
          'Hôte refusé : seuls les serveurs locaux XAMPP (localhost, 127.0.0.1, ::1) sont autorisés.',
      });
      return null;
    }

    if (!Number.isInteger(port) || !ALLOWED_MYSQL_PORTS.has(port)) {
      res.status(400).json({
        ok: false,
        latencyMs: 0,
        message: 'Port MySQL invalide. Ports locaux autorisés : 3306, 3307, 3308, 3309 ou 33060.',
      });
      return null;
    }

    const dbPattern = requireDatabase ? /^[a-zA-Z0-9_]{1,64}$/ : /^[a-zA-Z0-9_]{0,64}$/;
    if (!dbPattern.test(database)) {
      res.status(400).json({
        ok: false,
        latencyMs: 0,
        message: 'Nom de base de données invalide (lettres, chiffres et _ uniquement).',
      });
      return null;
    }

    if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(username)) {
      res.status(400).json({
        ok: false,
        latencyMs: 0,
        message: 'Nom d’utilisateur MySQL invalide.',
      });
      return null;
    }

    if (password.length > 128) {
      res.status(400).json({
        ok: false,
        latencyMs: 0,
        message: 'Mot de passe trop long.',
      });
      return null;
    }

    if (!ALLOWED_CHARSETS.has(charset)) {
      res.status(400).json({
        ok: false,
        latencyMs: 0,
        message: 'Jeu de caractères non pris en charge (utf8mb4, utf8 ou latin1).',
      });
      return null;
    }

    return { host, port, database, username, password, charset, timeoutMs };
  }

  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (process.env.VERCEL && req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      (req as Request & { _body?: boolean })._body = true;
    }
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  app.use(['/database', '/xampp-php82', '/.data', '/.backups'], (_req: Request, res: Response) => {
    res.status(403).json({ ok: false, message: 'Accès direct interdit.' });
  });

  const authRateLimit = createRateLimiter(25, 60_000);
  const otpRateLimit = createRateLimiter(10, 60_000);
  const dbRateLimit = createRateLimiter(30, 60_000);

  app.use('/api/auth', authRateLimit);
  app.use('/api/db', dbRateLimit);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'naftal-service-portal', phase: 4 });
  });

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    res.json({ ok: true, ...buildPublicBootstrap(store) });
  });

  // Compatibility admin session endpoint (used by DatabaseSettingsView & existing tests)
  app.post('/api/auth/session', (req: Request, res: Response) => {
    if (!isAllowedOrigin(req) || req.headers['x-requested-with'] !== 'XMLHttpRequest') {
      res.status(403).json({ ok: false, message: 'Requête non autorisée.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!identifier || !password) {
      res.status(400).json({ ok: false, message: 'Identifiant et mot de passe administrateur requis.' });
      return;
    }
    const admin = store.users.find(
      (a) =>
        a.role === 'Administrateur' &&
        a.actif &&
        (a.code.toLowerCase() === identifier || a.email.toLowerCase() === identifier)
    );
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      res.status(401).json({ ok: false, message: 'Identifiants administrateur invalides.' });
      return;
    }
    const signed = signSessionToken(admin);
    res.json({
      ok: true,
      token: signed.token,
      expiresAt: signed.expiresAt,
      role: admin.role,
      code: admin.code,
    });
  });

  // Full 7-role authentication endpoint
  app.post('/api/auth/login', (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ ok: false, message: 'Requête non autorisée.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const rawMode = typeof body.loginMode === 'string' ? body.loginMode.trim().toLowerCase() : '';
    const validModes = new Set(['client', 'employe', 'directeur']);
    if (rawMode && !validModes.has(rawMode)) {
      res.status(400).json({ ok: false, message: 'Type de compte invalide.' });
      return;
    }
    if (!identifier || !password) {
      res.status(400).json({ ok: false, message: 'Identifiant et mot de passe requis.' });
      return;
    }

    const isEmailInput = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    if (rawMode === 'client' && identifier.includes('@')) {
      res.status(400).json({
        ok: false,
        message: 'Veuillez saisir votre code client (sans @).',
      });
      return;
    }
    if ((rawMode === 'employe' || rawMode === 'directeur') && !isEmailInput) {
      res.status(400).json({
        ok: false,
        message: 'Veuillez saisir votre adresse e-mail professionnelle.',
      });
      return;
    }

    const idLower = identifier.toLowerCase();
    const failKey = `login:${idLower}`;
    const now = Date.now();
    const failure = loginFailures.get(failKey);
    if (failure && failure.lockedUntil > now) {
      const waitSec = Math.max(1, Math.ceil((failure.lockedUntil - now) / 1000));
      res.status(429).json({
        ok: false,
        message: `Trop de tentatives infructueuses. Réessayez dans ${waitSec} s.`,
      });
      return;
    }

    const found = store.users.find(
      (u) =>
        u.code.toLowerCase() === idLower ||
        (u.codeSecondary && u.codeSecondary.toLowerCase() === idLower) ||
        u.email.toLowerCase() === idLower
    );

    if (!found) {
      // Constant-time mitigation: still exercise scrypt
      verifyPassword(password, 'scrypt$00000000000000000000000000000000$' + '0'.repeat(128));
      res.status(401).json({ ok: false, message: 'Identifiant ou mot de passe incorrect.' });
      return;
    }

    if (!found.actif) {
      res.status(403).json({
        ok: false,
        message: 'Ce compte est suspendu. Contactez votre administrateur.',
      });
      return;
    }

    if (!verifyPassword(password, found.passwordHash)) {
      const current =
        failure && now < failure.resetAt
          ? failure
          : { count: 0, lockedUntil: 0, resetAt: now + 10 * 60_000 };
      current.count += 1;
      if (current.count >= 5) {
        current.lockedUntil = now + 5 * 60_000;
      }
      loginFailures.set(failKey, current);
      res.status(401).json({ ok: false, message: 'Identifiant ou mot de passe incorrect.' });
      return;
    }

    // Enforce strict authentication method per role after verifying password
    const matchedByEmail = found.email.toLowerCase() === idLower;
    if (found.role === 'Client') {
      if (matchedByEmail) {
        res.status(400).json({
          ok: false,
          message: 'Les clients doivent se connecter avec leur code client remis par l’annexe Naftal.',
        });
        return;
      }
    } else if (!matchedByEmail) {
      res.status(400).json({
        ok: false,
        message: 'Le directeur et les employés doivent se connecter avec leur adresse e-mail.',
      });
      return;
    }

    if (rawMode === 'directeur' && found.role !== 'Administrateur') {
      res.status(403).json({
        ok: false,
        message: 'Ce compte ne correspond pas à l’espace Directeur.',
      });
      return;
    }
    if (
      rawMode === 'employe' &&
      found.role !== 'Employé commercial' &&
      found.role !== 'Livreur'
    ) {
      res.status(403).json({
        ok: false,
        message: 'Ce compte ne correspond pas à l’espace Employé.',
      });
      return;
    }
    if (rawMode === 'client' && found.role !== 'Client') {
      res.status(403).json({
        ok: false,
        message: 'Ce compte ne correspond pas à l’espace Client.',
      });
      return;
    }

    loginFailures.delete(failKey);
    const signed = signSessionToken(found);
    pushAudit(found, 'Connexion', found.code, `Authentification réussie (${found.profilType}).`);
    saveServerState(store);

    res.json({
      ok: true,
      token: signed.token,
      expiresAt: signed.expiresAt,
      user: toActiveUser(found),
      state: buildScopedPortalState(store, found),
    });
  });

  // Public self-registration — strictly Client profiles only
  app.post('/api/auth/register', (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ ok: false, message: 'Origine non autorisée.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 160).toLowerCase();
    const tel = cleanText(body.tel, 40);
    const annexe = cleanText(body.annexe, 160) || 'Annexe commerciale — Mostaganem (CDS 2278)';
    const adresse = cleanText(body.adresse, 255);
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedProfil = String(body.typeCompte || '').trim();

    if (name.length < 2 || !isValidEmailServer(email) || !isValidPhoneServer(tel) || adresse.length < 4) {
      res.status(400).json({ ok: false, message: 'Champs d’inscription invalides ou incomplets.' });
      return;
    }
    if (!isStrongPasswordServer(password)) {
      res.status(400).json({
        ok: false,
        message: 'Le mot de passe doit contenir au moins 8 caractères dont une lettre et un chiffre.',
      });
      return;
    }

    const mappedProfil = ALLOWED_CLIENT_SELF_REG_PROFILS.get(requestedProfil) ?? 'Client PVA';

    const rawCode = cleanCode(body.code, 24);
    const finalCode =
      rawCode.length >= 2
        ? rawCode
        : `N${Math.floor(8000 + Math.random() * 1900)}`;

    const duplicate = store.users.find(
      (u) => u.code.toUpperCase() === finalCode.toUpperCase() || u.email.toLowerCase() === email
    );
    if (duplicate) {
      res.status(409).json({
        ok: false,
        message: 'Un compte existe déjà avec ce code ou cette adresse e-mail.',
      });
      return;
    }

    const nextId = store.users.reduce((m, u) => Math.max(m, u.id), 0) + 1;
    const newUser: ServerUserRecord = {
      id: nextId,
      code: finalCode,
      name,
      email,
      tel,
      passwordHash: hashPassword(password),
      role: 'Client',
      profilType: mappedProfil,
      annexe,
      adresse,
      actif: true,
    };

    store.users.unshift(newUser);
    pushAudit(newUser, 'Inscription client', finalCode, `Nouveau compte ${mappedProfil} créé.`);
    saveServerState(store);

    const signed = signSessionToken(newUser);
    res.status(201).json({
      ok: true,
      token: signed.token,
      expiresAt: signed.expiresAt,
      user: toActiveUser(newUser),
      state: buildScopedPortalState(store, newUser),
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    res.json({ ok: true, user: toActiveUser(caller) });
  });

  app.post('/api/auth/change-password', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const currentPwd = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPwd = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!verifyPassword(currentPwd, caller.passwordHash)) {
      res.status(401).json({ ok: false, message: 'Le mot de passe actuel est incorrect.' });
      return;
    }
    if (!isStrongPasswordServer(newPwd)) {
      res.status(400).json({
        ok: false,
        message: 'Le nouveau mot de passe doit contenir au moins 8 caractères (lettre + chiffre).',
      });
      return;
    }
    caller.passwordHash = hashPassword(newPwd);
    pushAudit(caller, 'Modification mot de passe', caller.code, 'Mot de passe modifié par l’utilisateur.');
    saveServerState(store);
    res.json({ ok: true, message: 'Mot de passe mis à jour avec succès.' });
  });

  // Password recovery OTP — non-enumerating and never leaks OTP or email in default response
  app.post('/api/auth/recover/request', (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ ok: false, message: 'Origine non autorisée.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
    if (identifier.length < 2) {
      res.status(400).json({ ok: false, message: 'Code compte ou adresse e-mail requis.' });
      return;
    }
    const target = store.users.find(
      (u) =>
        u.actif &&
        (u.code.toLowerCase() === identifier ||
          (u.codeSecondary && u.codeSecondary.toLowerCase() === identifier) ||
          u.email.toLowerCase() === identifier)
    );

    let devOtp: string | undefined;
    if (target) {
      const code = String(crypto.randomInt(100000, 1000000));
      otpChallenges.set(`recover:${target.code.toUpperCase()}`, {
        hash: hashOtp(code, OTP_SALT),
        targetCode: target.code,
        targetEmail: target.email,
        purpose: 'recover',
        expiresAt: Date.now() + OTP_TTL_MS,
        attempts: 0,
      });
      if (process.env.NAFTAL_DEV_OTP_ECHO === '1') {
        devOtp = code;
      }
    }

    res.json({
      ok: true,
      message:
        'Si un compte actif correspond à cet identifiant, un code OTP valide 10 minutes a été émis par messagerie.',
      ...(devOtp ? { devOtp } : {}),
    });
  });

  app.post('/api/auth/recover/reset', (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ ok: false, message: 'Origine non autorisée.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
    const otpInput = typeof body.otp === 'string' ? body.otp.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!/^\d{6}$/.test(otpInput) || !isStrongPasswordServer(newPassword)) {
      res.status(400).json({
        ok: false,
        message: 'Code OTP à 6 chiffres et mot de passe robuste requis.',
      });
      return;
    }

    const target = store.users.find(
      (u) =>
        u.actif &&
        (u.code.toLowerCase() === identifier ||
          (u.codeSecondary && u.codeSecondary.toLowerCase() === identifier) ||
          u.email.toLowerCase() === identifier)
    );

    if (!target) {
      res.status(400).json({ ok: false, message: 'Code OTP invalide ou expiré.' });
      return;
    }

    const key = `recover:${target.code.toUpperCase()}`;
    const challenge = otpChallenges.get(key);
    if (!challenge || Date.now() > challenge.expiresAt) {
      otpChallenges.delete(key);
      res.status(400).json({ ok: false, message: 'Code OTP invalide ou expiré.' });
      return;
    }

    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      otpChallenges.delete(key);
      res.status(429).json({
        ok: false,
        message: 'Nombre maximal de tentatives OTP atteint. Demandez un nouveau code.',
      });
      return;
    }

    const candidateHash = hashOtp(otpInput, OTP_SALT);
    if (!timingSafeEqualStr(candidateHash, challenge.hash)) {
      challenge.attempts += 1;
      if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
        otpChallenges.delete(key);
      }
      res.status(400).json({ ok: false, message: 'Code OTP invalide ou expiré.' });
      return;
    }

    otpChallenges.delete(key);
    target.passwordHash = hashPassword(newPassword);
    pushAudit(target, 'Mot de passe oublié', target.code, 'Réinitialisation confirmée par OTP.');
    saveServerState(store);

    res.json({
      ok: true,
      code: target.code,
      message: 'Nouveau mot de passe enregistré. Vous pouvez maintenant vous connecter.',
    });
  });

  app.get('/api/portal/state', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  // Public single-order lookup with minimal non-PII masking
  app.get('/api/orders/track', (req: Request, res: Response) => {
    const rawRef = typeof req.query.ref === 'string' ? req.query.ref.trim() : '';
    const match = rawRef.match(/CMD-\d{4}-\d+/i);
    if (!match) {
      res.status(400).json({ ok: false, message: 'Référence de commande invalide (ex. CMD-2026-0412).' });
      return;
    }
    const targetId = match[0].toUpperCase();
    const order = store.orders.find((o) => o.id.toUpperCase() === targetId);
    if (!order) {
      res.status(404).json({ ok: false, message: 'Commande introuvable.' });
      return;
    }

    const caller = authenticateRequest(req);
    if (caller && (isStaffRole(caller.role) || recordBelongsToClient(order.clientCode, order.client, toActiveUser(caller)))) {
      res.json({ ok: true, order });
      return;
    }

    // Minimal public verification response (no address, no full client PII, no invoice totals)
    res.json({
      ok: true,
      order: {
        id: order.id,
        date: order.date,
        client: order.client.replace(/\s*\([A-Za-z0-9_-]+\)\s*$/, ''),
        statut: order.statut,
        annexe: order.annexe,
        mode: order.mode,
        itemsCount: order.items.reduce((s, it) => s + it.qty, 0),
        verifiedQr: `FAC-${order.id}`,
      },
    });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial', 'Client']);
    if (!caller) return;

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const adresse = cleanText(body.adresse, 255);
    const mode = cleanText(body.mode, 80) || 'Livraison à domicile';
    const paymentMethod = cleanText(body.paymentMethod, 80) || 'Virement bancaire';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (adresse.length < 4) {
      res.status(400).json({ ok: false, message: 'Adresse de livraison invalide.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ ok: false, message: 'Le panier est vide.' });
      return;
    }

    // Recompute prices & validate stock server-side
    const verifiedItems: OrderItem[] = [];
    const decrements: Array<{ productId: number; qty: number }> = [];
    let computedTotal = 0;

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') {
        res.status(400).json({ ok: false, message: 'Article invalide.' });
        return;
      }
      const productId = Number((entry as { productId?: unknown }).productId);
      const qty = Number((entry as { qty?: unknown }).qty);
      if (!Number.isInteger(productId) || !Number.isInteger(qty) || qty < 1 || qty > 10000) {
        res.status(400).json({ ok: false, message: 'Quantité ou produit invalide.' });
        return;
      }
      const prod = store.products.find((p) => p.id === productId);
      if (!prod) {
        res.status(404).json({ ok: false, message: `Produit #${productId} introuvable.` });
        return;
      }
      if (prod.stock < qty) {
        res.status(409).json({
          ok: false,
          message: `Stock insuffisant pour ${prod.nom} (${prod.stock} disponibles).`,
        });
        return;
      }
      verifiedItems.push({
        nom: prod.nom,
        depot: 'Dépôt Principal',
        qty,
        pu: prod.prix,
      });
      decrements.push({ productId: prod.id, qty });
      computedTotal += prod.prix * qty;
    }

    // Determine authoritative clientCode & client label
    let clientCode = caller.code;
    let clientLabel = `${caller.name} (${caller.code})`;
    if (isStaffRole(caller.role) && typeof body.client === 'string' && body.client.trim()) {
      const requestedLabel = cleanText(body.client, 180);
      const parsedCode = extractClientCodeFromLabel(requestedLabel);
      const matchedClient = parsedCode
        ? store.users.find((u) => u.code.toUpperCase() === parsedCode.toUpperCase())
        : undefined;
      clientCode = matchedClient ? matchedClient.code : parsedCode || caller.code;
      clientLabel = requestedLabel;
    }

    // Apply stock decrements atomically
    const nowTime = formatServerDateTime();
    for (const dec of decrements) {
      const prod = store.products.find((p) => p.id === dec.productId);
      if (!prod) continue;
      prod.stock -= dec.qty;
      const mvtId = store.movements.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      store.movements.unshift({
        id: mvtId,
        date: nowTime,
        produit: prod.nom,
        depot: 'Dépôt Principal',
        type: 'sortie',
        qty: dec.qty,
        motif: `Réservation commande client (${clientCode})`,
      });
      if (prod.stock < 20) {
        pushNotification({
          titre: `Seuil bas atteint — ${prod.nom}`,
          msg: `Le stock disponible est passé sous le seuil (${prod.stock} unités).`,
          targetRoles: ['Administrateur', 'Employé commercial'],
        });
      }
    }

    const newId = `CMD-2026-${String(413 + store.orders.length).padStart(4, '0')}`;
    const paymentStatus = paymentMethod === 'CIB / Edahabia' ? 'payee' : 'en_attente';
    const newOrder = {
      id: newId,
      date: formatServerDate(),
      client: clientLabel,
      clientCode,
      total: computedTotal,
      statut: 'en_attente' as OrderStatus,
      annexe: caller.annexe || 'Annexe Mostaganem',
      mode,
      adresse,
      paymentMethod,
      paymentStatus: paymentStatus as 'payee' | 'en_attente',
      items: verifiedItems,
    };

    store.orders.unshift(newOrder);
    const payId = store.payments.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    store.payments.unshift({
      id: payId,
      reference: `PAY-2026-${String(9015 + store.payments.length)}`,
      orderId: newId,
      client: clientLabel,
      clientCode,
      date: nowTime,
      montant: computedTotal,
      methode: paymentMethod,
      statut: paymentStatus,
    });

    pushNotification({
      titre: `Nouvelle commande ${newId}`,
      msg: `${clientLabel} a soumis une nouvelle commande à valider.`,
      targetRoles: ['Administrateur', 'Employé commercial'],
    });
    pushNotification({
      titre: `Commande ${newId} enregistrée`,
      msg: `Votre commande ${newId} est en attente de validation par votre agence commerciale.`,
      targetRoles: ['Client'],
      targetClientCode: clientCode,
    });

    pushAudit(caller, 'Création commande', newId, `Commande soumise (${computedTotal} DA).`);
    saveServerState(store);

    res.status(201).json({
      ok: true,
      order: newOrder,
      state: buildScopedPortalState(store, caller),
    });
  });

  app.patch('/api/orders/:id/status', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'valider_commandes')) {
      res.status(403).json({ ok: false, message: 'Permission « valider_commandes » requise.' });
      return;
    }

    const orderId = cleanCode(req.params.id, 40);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const status = String(body.status || '') as OrderStatus;
    const motifRefus = body.motifRefus ? cleanText(body.motifRefus, 400) : undefined;

    if (!VALID_ORDER_STATUSES.has(status)) {
      res.status(400).json({ ok: false, message: 'Statut de commande invalide.' });
      return;
    }

    const order = store.orders.find((o) => o.id.toUpperCase() === orderId);
    if (!order) {
      res.status(404).json({ ok: false, message: 'Commande introuvable.' });
      return;
    }

    const wasRefused = order.statut === 'refusee';
    order.statut = status;
    if (status === 'refusee') {
      order.motifRefus = motifRefus || 'Stock insuffisant ou demande incomplète';
      if (!wasRefused) {
        const nowTime = formatServerDateTime();
        for (const it of order.items) {
          const prod = store.products.find((p) => p.nom === it.nom);
          if (prod) {
            prod.stock += it.qty;
            const mvtId = store.movements.reduce((m, x) => Math.max(m, x.id), 0) + 1;
            store.movements.unshift({
              id: mvtId,
              date: nowTime,
              produit: prod.nom,
              depot: it.depot || 'Dépôt Principal',
              type: 'entree',
              qty: it.qty,
              motif: `Réintégration suite au refus ${order.id}`,
            });
          }
        }
      }
    }

    if (
      (status === 'prete' || status === 'en_livraison') &&
      !store.deliveries.some((d) => d.cmd === order.id)
    ) {
      const delivId = store.deliveries.reduce((m, d) => Math.max(m, d.id), 0) + 1;
      const clientCode = order.clientCode || extractClientCodeFromLabel(order.client);
      const clientRec = store.users.find((u) => u.code.toUpperCase() === clientCode.toUpperCase());
      store.deliveries.unshift({
        id: delivId,
        cmd: order.id,
        client: order.client,
        clientCode,
        tel: clientRec?.tel || '0550 00 00 00',
        adresse: order.adresse,
        prevue: formatServerDate(),
        creneau: '08:00 - 12:00',
        livreur: '',
        livreurCode: '',
        statut: 'a_affecter',
      });
    }

    const clientCode = order.clientCode || extractClientCodeFromLabel(order.client);
    pushNotification({
      titre: `Commande ${order.id} — ${status}`,
      msg: `Le statut de la commande ${order.id} est désormais « ${status} ».`,
      targetRoles: ['Client'],
      targetClientCode: clientCode,
    });
    pushAudit(caller, 'Mise à jour commande', order.id, `Statut modifié vers « ${status} ».`);
    saveServerState(store);

    res.json({ ok: true, order, state: buildScopedPortalState(store, caller) });
  });

  app.get('/api/orders/:id/document', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    const orderId = cleanCode(req.params.id, 40);
    const order = store.orders.find((o) => o.id.toUpperCase() === orderId);
    if (!order) {
      res.status(404).json({ ok: false, message: 'Document introuvable.' });
      return;
    }

    if (caller.role === 'Client') {
      if (!recordBelongsToClient(order.clientCode, order.client, toActiveUser(caller))) {
        res.status(403).json({ ok: false, message: 'Accès refusé à cette facture.' });
        return;
      }
      res.json({ ok: true, docType: 'facture', order });
      return;
    }

    if (caller.role === 'Livreur') {
      const assigned = store.deliveries.find(
        (d) =>
          d.cmd.toUpperCase() === order.id.toUpperCase() &&
          deliveryBelongsToDriver(d, toActiveUser(caller))
      );
      if (!assigned) {
        res.status(403).json({
          ok: false,
          message: 'Accès limité aux bons de livraison de vos tournées assignées.',
        });
        return;
      }
      // Strip financial prices/totals for Livreur BL view
      res.json({
        ok: true,
        docType: 'bl',
        order: {
          id: order.id,
          date: order.date,
          client: order.client,
          adresse: order.adresse,
          mode: order.mode,
          statut: order.statut,
          items: order.items.map((it) => ({ nom: it.nom, depot: it.depot, qty: it.qty })),
        },
        delivery: assigned,
      });
      return;
    }

    res.json({ ok: true, docType: 'facture', order });
  });

  app.post('/api/payments/:orderId/confirm', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    const orderId = cleanCode(req.params.orderId, 40);
    const order = store.orders.find((o) => o.id.toUpperCase() === orderId);
    if (!order) {
      res.status(404).json({ ok: false, message: 'Commande introuvable.' });
      return;
    }
    order.paymentStatus = 'payee';
    const existingPay = store.payments.find((p) => p.orderId.toUpperCase() === orderId);
    if (existingPay) {
      existingPay.statut = 'payee';
    } else {
      const payId = store.payments.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      store.payments.unshift({
        id: payId,
        reference: `PAY-2026-${String(9015 + store.payments.length)}`,
        orderId: order.id,
        client: order.client,
        clientCode: order.clientCode || extractClientCodeFromLabel(order.client),
        date: formatServerDateTime(),
        montant: order.total,
        methode: order.paymentMethod || 'Virement bancaire',
        statut: 'payee',
      });
    }
    pushAudit(caller, 'Paiement enregistré', order.id, `Encaissement confirmé (${order.total} DA).`);
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/deliveries/:id/assign', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'affecter_livreurs')) {
      res.status(403).json({ ok: false, message: 'Permission « affecter_livreurs » requise.' });
      return;
    }
    const delivId = Number(req.params.id);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const driverInput = cleanText(body.livreur, 120);
    const driverCodeInput = cleanCode(body.livreurCode, 40);

    const delivery = store.deliveries.find((d) => d.id === delivId);
    if (!delivery) {
      res.status(404).json({ ok: false, message: 'Livraison introuvable.' });
      return;
    }

    const driver = store.users.find(
      (u) =>
        u.role === 'Livreur' &&
        u.actif &&
        ((driverCodeInput && u.code.toUpperCase() === driverCodeInput) ||
          (driverInput && u.name.toLowerCase() === driverInput.toLowerCase()))
    );

    if (!driver) {
      res.status(400).json({ ok: false, message: 'Livreur actif introuvable.' });
      return;
    }

    delivery.livreur = driver.name;
    delivery.livreurCode = driver.code;
    delivery.statut = 'en_cours';
    delivery.echecMotif = undefined;

    const order = store.orders.find((o) => o.id === delivery.cmd);
    if (order) order.statut = 'en_livraison';

    pushNotification({
      titre: `Tournée assignée — ${delivery.cmd}`,
      msg: `${driver.name} a été affecté à la livraison chez ${delivery.client}.`,
      targetRoles: ['Livreur', 'Client'],
      targetClientCode: delivery.clientCode || extractClientCodeFromLabel(delivery.client),
      targetLivreurCode: driver.code,
    });
    pushAudit(caller, 'Affectation livreur', delivery.cmd, `Livreur ${driver.name} (${driver.code}) affecté.`);
    saveServerState(store);

    res.json({ ok: true, delivery, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/deliveries/:id/schedule', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    const delivId = Number(req.params.id);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const prevue = cleanText(body.prevue, 30);
    const creneau = cleanText(body.creneau, 40);
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(prevue) || creneau.length < 3) {
      res.status(400).json({ ok: false, message: 'Date (JJ/MM/AAAA) et créneau invalides.' });
      return;
    }
    const delivery = store.deliveries.find((d) => d.id === delivId);
    if (!delivery) {
      res.status(404).json({ ok: false, message: 'Livraison introuvable.' });
      return;
    }
    delivery.prevue = prevue;
    delivery.creneau = creneau;
    pushNotification({
      titre: `Créneau planifié — ${delivery.cmd}`,
      msg: `Livraison prévue le ${prevue} (${creneau}) pour ${delivery.client}.`,
      targetRoles: ['Livreur', 'Client'],
      targetClientCode: delivery.clientCode || extractClientCodeFromLabel(delivery.client),
      targetLivreurCode: delivery.livreurCode,
    });
    pushAudit(caller, 'Planification livraison', delivery.cmd, `Date ${prevue} (${creneau}).`);
    saveServerState(store);

    res.json({ ok: true, delivery, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/deliveries/:id/complete', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial', 'Livreur']);
    if (!caller) return;
    const delivId = Number(req.params.id);
    const delivery = store.deliveries.find((d) => d.id === delivId);
    if (!delivery) {
      res.status(404).json({ ok: false, message: 'Livraison introuvable.' });
      return;
    }

    if (caller.role === 'Livreur' && !deliveryBelongsToDriver(delivery, toActiveUser(caller))) {
      res.status(403).json({
        ok: false,
        message: 'Accès refusé : cette livraison est assignée à un autre livreur.',
      });
      return;
    }

    delivery.statut = 'livree';
    delivery.echecMotif = undefined;
    const order = store.orders.find((o) => o.id === delivery.cmd);
    if (order) order.statut = 'livree';

    pushNotification({
      titre: `Livraison confirmée — ${delivery.cmd}`,
      msg: `${delivery.livreur || caller.name} a clôturé la livraison chez ${delivery.client}.`,
      targetRoles: ['Administrateur', 'Employé commercial', 'Client'],
      targetClientCode: delivery.clientCode || extractClientCodeFromLabel(delivery.client),
    });
    pushAudit(caller, 'Clôture livraison', delivery.cmd, `Livraison marquée comme livrée.`);
    saveServerState(store);

    res.json({ ok: true, delivery, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/deliveries/:id/fail', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial', 'Livreur']);
    if (!caller) return;
    const delivId = Number(req.params.id);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const motif = cleanText(body.motif, 400);
    if (motif.length < 3) {
      res.status(400).json({ ok: false, message: 'Un motif d’échec détaillé (min. 3 car.) est requis.' });
      return;
    }

    const delivery = store.deliveries.find((d) => d.id === delivId);
    if (!delivery) {
      res.status(404).json({ ok: false, message: 'Livraison introuvable.' });
      return;
    }

    if (caller.role === 'Livreur' && !deliveryBelongsToDriver(delivery, toActiveUser(caller))) {
      res.status(403).json({
        ok: false,
        message: 'Accès refusé : cette livraison est assignée à un autre livreur.',
      });
      return;
    }

    delivery.statut = 'echec' as DeliveryStatus;
    delivery.echecMotif = motif;

    pushNotification({
      titre: `Incident / Échec livraison — ${delivery.cmd}`,
      msg: `${delivery.livreur || caller.name} signale un échec pour ${delivery.client} : ${motif}`,
      targetRoles: ['Administrateur', 'Employé commercial', 'Client'],
      targetClientCode: delivery.clientCode || extractClientCodeFromLabel(delivery.client),
    });
    pushAudit(caller, 'Échec livraison', delivery.cmd, `Motif signalé : ${motif}`);
    saveServerState(store);

    res.json({ ok: true, delivery, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/stocks/movements', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'gerer_stocks')) {
      res.status(403).json({ ok: false, message: 'Permission « gerer_stocks » requise.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const productId = Number(body.productId);
    const depot = cleanText(body.depot, 120) || 'Dépôt Principal';
    const type = body.type === 'sortie' ? 'sortie' : 'entree';
    const qty = Number(body.qty);
    const motif = cleanText(body.motif, 255);

    if (!Number.isInteger(productId) || !Number.isInteger(qty) || qty < 1 || motif.length < 3) {
      res.status(400).json({ ok: false, message: 'Paramètres de mouvement de stock invalides.' });
      return;
    }
    const prod = store.products.find((p) => p.id === productId);
    if (!prod) {
      res.status(404).json({ ok: false, message: 'Produit introuvable.' });
      return;
    }
    if (type === 'sortie' && qty > prod.stock) {
      res.status(409).json({ ok: false, message: `Stock insuffisant (${prod.stock} disponibles).` });
      return;
    }
    prod.stock = type === 'entree' ? prod.stock + qty : prod.stock - qty;
    prod.stockComptable = type === 'entree' ? prod.stockComptable + qty : Math.max(0, prod.stockComptable - qty);

    const mvtId = store.movements.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    store.movements.unshift({
      id: mvtId,
      date: formatServerDateTime(),
      produit: prod.nom,
      depot,
      type,
      qty,
      motif,
    });

    if (prod.stock < 20) {
      pushNotification({
        titre: `Seuil bas atteint — ${prod.nom}`,
        msg: `Le stock disponible est passé sous le seuil (${prod.stock} unités).`,
        targetRoles: ['Administrateur', 'Employé commercial'],
      });
    }
    pushAudit(caller, 'Mouvement stock', prod.nom, `${type === 'entree' ? '+' : '-'}${qty} (${depot}) — ${motif}`);
    saveServerState(store);

    res.status(201).json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/stocks/reconcile', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'gerer_stocks')) {
      res.status(403).json({ ok: false, message: 'Permission « gerer_stocks » requise.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const prod = store.products.find((p) => p.id === Number(body.productId));
    if (!prod) {
      res.status(404).json({ ok: false, message: 'Produit introuvable.' });
      return;
    }
    prod.stockComptable = prod.stock;
    pushAudit(caller, 'Régularisation inventaire', prod.nom, `Stock comptable aligné sur physique (${prod.stock}).`);
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/claims', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial', 'Client']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const sujet = cleanText(body.sujet, 200);
    const cmd = cleanCode(body.cmd, 40) || cleanText(body.cmd, 40) || 'Général';
    const desc = cleanText(body.desc, 1000);
    if (sujet.length < 3 || desc.length < 5) {
      res.status(400).json({ ok: false, message: 'Sujet et description détaillés requis.' });
      return;
    }

    const claimId = store.claims.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    const clientLabel = `${caller.name} (${caller.code})`;
    const claim = {
      id: claimId,
      sujet,
      client: clientLabel,
      clientCode: caller.code,
      date: formatServerDateTime(),
      cmd,
      statut: 'en_cours' as const,
      desc,
      reponse: '',
    };
    store.claims.unshift(claim);
    pushNotification({
      titre: `Nouvelle réclamation — ${cmd}`,
      msg: `${clientLabel} : ${sujet}`,
      targetRoles: ['Administrateur', 'Employé commercial'],
    });
    pushAudit(caller, 'Réclamation ouverte', cmd, sujet);
    saveServerState(store);

    res.status(201).json({ ok: true, claim, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/claims/:id/reply', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'traiter_reclamations')) {
      res.status(403).json({ ok: false, message: 'Permission « traiter_reclamations » requise.' });
      return;
    }
    const claimId = Number(req.params.id);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const reponse = cleanText(body.reponse, 1000);
    if (reponse.length < 3) {
      res.status(400).json({ ok: false, message: 'Réponse trop courte.' });
      return;
    }
    const claim = store.claims.find((c) => c.id === claimId);
    if (!claim) {
      res.status(404).json({ ok: false, message: 'Réclamation introuvable.' });
      return;
    }
    claim.reponse = reponse;
    claim.statut = 'traitee';

    const clientCode = claim.clientCode || extractClientCodeFromLabel(claim.client);
    pushNotification({
      titre: `Réponse à votre réclamation (${claim.cmd})`,
      msg: reponse,
      targetRoles: ['Client'],
      targetClientCode: clientCode,
    });
    pushAudit(caller, 'Réponse réclamation', claim.cmd, reponse);
    saveServerState(store);

    res.json({ ok: true, claim, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/reviews', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial', 'Client']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const productId = body.productId ? Number(body.productId) : undefined;
    const productName = cleanText(body.productName, 200);
    const rating = Number(body.rating);
    const comment = cleanText(body.comment, 600);
    if (!productName || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 3) {
      res.status(400).json({ ok: false, message: 'Note (1-5) et commentaire valide requis.' });
      return;
    }
    const revId = store.reviews.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    const rev = {
      id: revId,
      productId,
      productName,
      client: `${caller.name} (${caller.code})`,
      clientCode: caller.code,
      rating,
      comment,
      date: formatServerDate(),
    };
    store.reviews.unshift(rev);
    pushAudit(caller, 'Avis client publié', productName, `Note ${rating}/5 : ${comment}`);
    saveServerState(store);
    res.status(201).json({ ok: true, review: rev, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/products', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'gerer_catalogue')) {
      res.status(403).json({ ok: false, message: 'Permission « gerer_catalogue » requise.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const ref = cleanCode(body.ref, 40);
    const nom = cleanText(body.nom, 200);
    const cat = cleanText(body.cat, 100);
    const sub = cleanText(body.sub, 120) || 'Standard';
    const prix = Number(body.prix);
    const unite = cleanText(body.unite, 40) || 'Unité';
    const stock = Number(body.stock ?? 0);
    if (!ref || nom.length < 2 || !cat || !Number.isFinite(prix) || prix < 1 || !Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ ok: false, message: 'Données produit invalides.' });
      return;
    }
    if (store.products.some((p) => p.ref.toUpperCase() === ref)) {
      res.status(409).json({ ok: false, message: `La référence "${ref}" existe déjà.` });
      return;
    }
    const nextId = store.products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    const prod = {
      id: nextId,
      cds: '2278',
      ref,
      nom,
      cat,
      sub,
      prix,
      unite,
      stock,
      stockComptable: stock,
      icon: cleanText(body.icon, 40) || 'oil_barrel',
      image: typeof body.image === 'string' ? body.image.trim() : undefined,
      desc: cleanText(body.desc, 600) || 'Produit commercialisé par NAFTAL SERVICE Mostaganem.',
    };
    store.products.unshift(prod);
    pushAudit(caller, 'Ajout produit', ref, `${nom} (${prix} DA)`);
    saveServerState(store);
    res.status(201).json({ ok: true, product: prod, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/products/:id', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'gerer_catalogue')) {
      res.status(403).json({ ok: false, message: 'Permission « gerer_catalogue » requise.' });
      return;
    }
    const prod = store.products.find((p) => p.id === Number(req.params.id));
    if (!prod) {
      res.status(404).json({ ok: false, message: 'Produit introuvable.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (body.nom !== undefined) {
      const nom = cleanText(body.nom, 180);
      if (nom.length < 2) {
        res.status(400).json({ ok: false, message: 'Nom du produit invalide.' });
        return;
      }
      prod.nom = nom;
    }
    if (body.cat !== undefined) {
      const cat = cleanText(body.cat, 100);
      if (!cat) {
        res.status(400).json({ ok: false, message: 'Catégorie invalide.' });
        return;
      }
      prod.cat = cat;
    }
    if (body.sub !== undefined) prod.sub = cleanText(body.sub, 120) || prod.sub;
    if (body.prix !== undefined) {
      const prix = Number(body.prix);
      if (!Number.isFinite(prix) || prix < 1) {
        res.status(400).json({ ok: false, message: 'Prix invalide.' });
        return;
      }
      prod.prix = prix;
    }
    if (body.unite !== undefined) prod.unite = cleanText(body.unite, 40) || prod.unite;
    if (body.desc !== undefined) prod.desc = cleanText(body.desc, 600) || prod.desc;
    pushAudit(caller, 'Modification produit', prod.ref, `${prod.nom} (${prod.prix} DA) mis à jour.`);
    saveServerState(store);
    res.json({ ok: true, product: prod, state: buildScopedPortalState(store, caller) });
  });

  app.delete('/api/products/:id', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    if (!hasRolePermission(store, caller.role, 'gerer_catalogue')) {
      res.status(403).json({ ok: false, message: 'Permission « gerer_catalogue » requise.' });
      return;
    }
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      res.status(400).json({ ok: false, message: 'Identifiant produit invalide.' });
      return;
    }
    const idx = store.products.findIndex((p) => p.id === targetId);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Produit introuvable.' });
      return;
    }
    const [removed] = store.products.splice(idx, 1);
    pushAudit(caller, 'Suppression produit', removed.ref, `${removed.nom} supprimé du catalogue.`);
    saveServerState(store);
    res.json({ ok: true, deletedId: removed.id, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/suppliers', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const code = cleanCode(body.code, 40);
    const nom = cleanText(body.nom, 200);
    const categorie = cleanText(body.categorie, 120);
    const telephone = cleanText(body.telephone, 40);
    const email = cleanText(body.email, 160).toLowerCase();
    const wilaya = cleanText(body.wilaya, 80);
    if (code.length < 3 || nom.length < 2 || !isValidPhoneServer(telephone) || !isValidEmailServer(email)) {
      res.status(400).json({ ok: false, message: 'Données fournisseur invalides.' });
      return;
    }
    if (store.suppliers.some((s) => s.code.toUpperCase() === code)) {
      res.status(409).json({ ok: false, message: `Le code fournisseur ${code} existe déjà.` });
      return;
    }
    const id = store.suppliers.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    const sup = { id, code, nom, categorie, telephone, email, wilaya, actif: true };
    store.suppliers.unshift(sup);
    pushAudit(caller, 'Ajout fournisseur', code, `${nom} (${wilaya}).`);
    saveServerState(store);
    res.status(201).json({ ok: true, supplier: sup, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/suppliers/:id/toggle', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur', 'Employé commercial']);
    if (!caller) return;
    const sup = store.suppliers.find((s) => s.id === Number(req.params.id));
    if (!sup) {
      res.status(404).json({ ok: false, message: 'Fournisseur introuvable.' });
      return;
    }
    sup.actif = !sup.actif;
    pushAudit(caller, 'Statut fournisseur', sup.code, `Passé à ${sup.actif ? 'Actif' : 'Suspendu'}.`);
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/notifications/:id/read', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    const id = Number(req.params.id);
    const visible = filterNotificationsForUser(store.notifications, toActiveUser(caller));
    const target = visible.find((n) => n.id === id);
    if (!target) {
      res.status(404).json({ ok: false, message: 'Notification introuvable.' });
      return;
    }
    target.lu = true;
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/notifications/read-all', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    const visibleIds = new Set(
      filterNotificationsForUser(store.notifications, toActiveUser(caller)).map((n) => n.id)
    );
    store.notifications.forEach((n) => {
      if (visibleIds.has(n.id)) n.lu = true;
    });
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/profile', (req: Request, res: Response) => {
    const caller = requireAuth(req, res);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 160).toLowerCase();
    const telephone = cleanText(body.telephone, 40);
    const adresse = cleanText(body.adresse, 255);
    const annexe = cleanText(body.annexe, 160);

    if (name.length < 2 || !isValidEmailServer(email) || !isValidPhoneServer(telephone)) {
      res.status(400).json({ ok: false, message: 'Données du profil invalides.' });
      return;
    }
    const emailConflict = store.users.find(
      (u) => u.id !== caller.id && u.email.toLowerCase() === email
    );
    if (emailConflict) {
      res.status(409).json({ ok: false, message: 'Cette adresse e-mail est déjà utilisée par un autre compte.' });
      return;
    }

    caller.name = name;
    caller.email = email;
    caller.tel = telephone;
    caller.adresse = adresse;
    if (annexe) caller.annexe = annexe;
    saveServerState(store);

    res.json({ ok: true, user: toActiveUser(caller), state: buildScopedPortalState(store, caller) });
  });

  // Strict Administrateur-only endpoints
  app.post('/api/admin/categories', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nom = cleanText(body.nom, 100);
    const subs = cleanText(body.subs, 255);
    if (nom.length < 2) {
      res.status(400).json({ ok: false, message: 'Nom de catégorie invalide.' });
      return;
    }
    const id = store.categories.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    store.categories.push({ id, nom, subs });
    pushAudit(caller, 'Ajout catégorie', nom, subs);
    saveServerState(store);
    res.status(201).json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/admin/users', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const role = String(body.role || 'Client') as Exclude<UserRole, 'Visiteur'>;
    if (!['Administrateur', 'Employé commercial', 'Livreur', 'Client'].includes(role)) {
      res.status(400).json({ ok: false, message: 'Rôle invalide.' });
      return;
    }
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 160).toLowerCase();
    const tel = cleanText(body.tel, 40);
    const annexe = cleanText(body.annexe, 160) || 'Annexe commerciale — Mostaganem (CDS 2278)';
    const adresse = cleanText(body.adresse, 255);
    const password = typeof body.password === 'string' ? body.password : '';
    const profilType = cleanText(body.profilType, 80) || role;

    if (name.length < 2 || !isValidEmailServer(email) || !isValidPhoneServer(tel) || !isStrongPasswordServer(password)) {
      res.status(400).json({ ok: false, message: 'Données utilisateur ou mot de passe invalides.' });
      return;
    }

    const prefix =
      role === 'Administrateur'
        ? 'ADM'
        : role === 'Employé commercial'
        ? 'EMP'
        : role === 'Livreur'
        ? 'LIV'
        : 'CLT';
    const code = cleanCode(body.code, 24) || `${prefix}-${Math.floor(100 + Math.random() * 900)}`;

    if (store.users.some((u) => u.code.toUpperCase() === code || u.email.toLowerCase() === email)) {
      res.status(409).json({ ok: false, message: `Un compte existe déjà avec ce code (${code}) ou cet e-mail.` });
      return;
    }

    const id = store.users.reduce((m, u) => Math.max(m, u.id), 0) + 1;
    const created: ServerUserRecord = {
      id,
      code,
      name,
      email,
      tel,
      passwordHash: hashPassword(password),
      role,
      profilType,
      annexe,
      adresse,
      actif: true,
    };
    store.users.unshift(created);
    pushAudit(caller, 'Création utilisateur', code, `${name} (${role} / ${profilType}).`);
    saveServerState(store);
    res.status(201).json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/admin/users/:id/toggle', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const target = store.users.find((u) => u.id === Number(req.params.id));
    if (!target) {
      res.status(404).json({ ok: false, message: 'Utilisateur introuvable.' });
      return;
    }
    const activeAdmins = store.users.filter((u) => u.role === 'Administrateur' && u.actif).length;
    if (target.role === 'Administrateur' && target.actif && activeAdmins <= 1) {
      res.status(409).json({ ok: false, message: 'Impossible de désactiver le dernier Administrateur actif.' });
      return;
    }
    target.actif = !target.actif;
    pushAudit(caller, 'Statut utilisateur', target.code, `Statut : ${target.actif ? 'Actif' : 'Suspendu'}.`);
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/admin/users/:id/role', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const newRole = String(body.role || '') as Exclude<UserRole, 'Visiteur'>;
    if (!['Administrateur', 'Employé commercial', 'Livreur', 'Client'].includes(newRole)) {
      res.status(400).json({ ok: false, message: 'Rôle cible invalide.' });
      return;
    }
    const target = store.users.find((u) => u.id === Number(req.params.id));
    if (!target) {
      res.status(404).json({ ok: false, message: 'Utilisateur introuvable.' });
      return;
    }
    const activeAdmins = store.users.filter((u) => u.role === 'Administrateur' && u.actif).length;
    if (target.role === 'Administrateur' && newRole !== 'Administrateur' && target.actif && activeAdmins <= 1) {
      res.status(409).json({ ok: false, message: 'Au moins un Administrateur actif doit rester dans le système.' });
      return;
    }
    target.role = newRole;
    if (typeof body.profilType === 'string' && body.profilType.trim()) {
      target.profilType = cleanText(body.profilType, 80);
    } else if (newRole === 'Administrateur') {
      target.profilType = 'Directeur';
    } else if (newRole === 'Employé commercial') {
      target.profilType = 'Agent Commercial';
    } else if (newRole === 'Livreur') {
      target.profilType = 'Livreur';
    } else if (!target.profilType.startsWith('Client') && !target.profilType.startsWith('Station')) {
      target.profilType = 'Client PVA';
    }
    pushAudit(caller, 'Modification rôle', target.code, `Nouveau rôle : ${target.role} (${target.profilType}).`);
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/admin/users/:id/reset-password', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!isStrongPasswordServer(newPassword)) {
      res.status(400).json({
        ok: false,
        message: 'Mot de passe requis (minimum 8 caractères dont lettre et chiffre).',
      });
      return;
    }
    const target = store.users.find((u) => u.id === Number(req.params.id));
    if (!target) {
      res.status(404).json({ ok: false, message: 'Utilisateur introuvable.' });
      return;
    }
    target.passwordHash = hashPassword(newPassword);
    pushAudit(caller, 'Réinitialisation mot de passe', target.code, 'Mot de passe réinitialisé par l’Administrateur.');
    saveServerState(store);
    res.json({ ok: true, message: `Mot de passe mis à jour pour ${target.code}.` });
  });

  app.post('/api/admin/annexes', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nom = cleanText(body.nom, 180);
    const adresse = cleanText(body.adresse, 255);
    const responsable = cleanText(body.responsable, 120);
    const telephone = cleanText(body.telephone, 40);
    const depots = Array.isArray(body.depots)
      ? body.depots.map((d: unknown) => cleanText(d, 80)).filter(Boolean)
      : [];
    if (nom.length < 2 || adresse.length < 4 || responsable.length < 2 || !isValidPhoneServer(telephone)) {
      res.status(400).json({ ok: false, message: 'Données d’annexe invalides.' });
      return;
    }
    const id = store.annexes.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    store.annexes.push({ id, nom, adresse, depots, responsable, telephone });
    pushAudit(caller, 'Ajout annexe', nom, `${adresse} (${responsable}).`);
    saveServerState(store);
    res.status(201).json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  // Admin CRUD: Localités & Clients (المناطق والعملاء)
  const ALLOWED_LOCALITE_TYPES = new Set(['PVA', 'GL', 'GD']);
  app.post('/api/admin/localites', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const code = cleanCode(body.code, 24);
    const codeSecondary = cleanCode(body.codeSecondary, 24);
    const nom = cleanText(body.nom, 180);
    const type = cleanText(body.type, 10).toUpperCase();
    if (code.length < 3 || nom.length < 2 || !ALLOWED_LOCALITE_TYPES.has(type)) {
      res.status(400).json({ ok: false, message: 'Données de localité / client invalides (code, nom, type PVA/GL/GD).' });
      return;
    }
    if (store.localites.some((l) => l.code.toUpperCase() === code)) {
      res.status(409).json({ ok: false, message: `Le code client ${code} existe déjà.` });
      return;
    }
    const id = `${type.toLowerCase()}-${Date.now()}`;
    const entry = {
      id,
      code,
      ...(codeSecondary ? { codeSecondary } : {}),
      nom,
      type: type as 'PVA' | 'GL' | 'GD',
    };
    store.localites.unshift(entry);
    pushAudit(caller, 'Ajout localité / client', code, `${nom} (${type}).`);
    saveServerState(store);
    res.status(201).json({ ok: true, localite: entry, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/admin/localites/:id', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const target = store.localites.find((l) => l.id === req.params.id);
    if (!target) {
      res.status(404).json({ ok: false, message: 'Localité / client introuvable.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nextCode = body.code !== undefined ? cleanCode(body.code, 24) : target.code;
    const nextSecondary =
      body.codeSecondary !== undefined ? cleanCode(body.codeSecondary, 24) : target.codeSecondary || '';
    const nextNom = body.nom !== undefined ? cleanText(body.nom, 180) : target.nom;
    const nextType = body.type !== undefined ? cleanText(body.type, 10).toUpperCase() : target.type;
    if (nextCode.length < 3 || nextNom.length < 2 || !ALLOWED_LOCALITE_TYPES.has(nextType)) {
      res.status(400).json({ ok: false, message: 'Données de mise à jour invalides.' });
      return;
    }
    if (
      nextCode.toUpperCase() !== target.code.toUpperCase() &&
      store.localites.some((l) => l.id !== target.id && l.code.toUpperCase() === nextCode)
    ) {
      res.status(409).json({ ok: false, message: `Le code client ${nextCode} est déjà utilisé.` });
      return;
    }
    target.code = nextCode;
    if (nextSecondary) target.codeSecondary = nextSecondary;
    else delete target.codeSecondary;
    target.nom = nextNom;
    target.type = nextType as 'PVA' | 'GL' | 'GD';
    pushAudit(caller, 'Modification localité / client', target.code, `${target.nom} (${target.type}).`);
    saveServerState(store);
    res.json({ ok: true, localite: target, state: buildScopedPortalState(store, caller) });
  });

  app.delete('/api/admin/localites/:id', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const idx = store.localites.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Localité / client introuvable.' });
      return;
    }
    const [removed] = store.localites.splice(idx, 1);
    pushAudit(caller, 'Suppression localité / client', removed.code, `${removed.nom} (${removed.type}).`);
    saveServerState(store);
    res.json({ ok: true, deletedId: removed.id, state: buildScopedPortalState(store, caller) });
  });

  // Admin CRUD: Stations-Services & Dépôts (المحطات والمستودعات)
  const ALLOWED_DEPOT_REGIONS = new Set(['Mostaganem', 'Oran', 'SBA']);
  app.post('/api/admin/depots', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const code = cleanCode(body.code, 24);
    const raisonSociale = cleanText(body.raisonSociale, 200);
    const di = cleanText(body.di || '222', 16) || '222';
    const secteur = cleanText(body.secteur || '25', 16) || '25';
    const unite = cleanText(body.unite || '822', 16) || '822';
    const region = cleanText(body.region, 40);
    if (code.length < 3 || raisonSociale.length < 3 || !ALLOWED_DEPOT_REGIONS.has(region)) {
      res.status(400).json({ ok: false, message: 'Données de station invalides (code, raison sociale, région).' });
      return;
    }
    if (store.depots.some((d) => d.code.toUpperCase() === code)) {
      res.status(409).json({ ok: false, message: `Le code station ${code} existe déjà.` });
      return;
    }
    const entry = {
      id: `d-${Date.now()}`,
      code,
      raisonSociale,
      di,
      secteur,
      unite,
      region: region as 'Mostaganem' | 'Oran' | 'SBA',
    };
    store.depots.unshift(entry);
    pushAudit(caller, 'Ajout station / dépôt', code, `${raisonSociale} (${region}, unité ${unite}).`);
    saveServerState(store);
    res.status(201).json({ ok: true, depot: entry, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/admin/depots/:id', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const target = store.depots.find((d) => d.id === req.params.id);
    if (!target) {
      res.status(404).json({ ok: false, message: 'Station / dépôt introuvable.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nextCode = body.code !== undefined ? cleanCode(body.code, 24) : target.code;
    const nextRaison =
      body.raisonSociale !== undefined ? cleanText(body.raisonSociale, 200) : target.raisonSociale;
    const nextDi = body.di !== undefined ? cleanText(body.di, 16) : target.di;
    const nextSecteur = body.secteur !== undefined ? cleanText(body.secteur, 16) : target.secteur;
    const nextUnite = body.unite !== undefined ? cleanText(body.unite, 16) : target.unite;
    const nextRegion = body.region !== undefined ? cleanText(body.region, 40) : target.region;
    if (nextCode.length < 3 || nextRaison.length < 3 || !ALLOWED_DEPOT_REGIONS.has(nextRegion)) {
      res.status(400).json({ ok: false, message: 'Données de mise à jour invalides.' });
      return;
    }
    if (
      nextCode.toUpperCase() !== target.code.toUpperCase() &&
      store.depots.some((d) => d.id !== target.id && d.code.toUpperCase() === nextCode)
    ) {
      res.status(409).json({ ok: false, message: `Le code station ${nextCode} est déjà utilisé.` });
      return;
    }
    target.code = nextCode;
    target.raisonSociale = nextRaison;
    target.di = nextDi || '222';
    target.secteur = nextSecteur || '25';
    target.unite = nextUnite || '822';
    target.region = nextRegion as 'Mostaganem' | 'Oran' | 'SBA';
    pushAudit(caller, 'Modification station / dépôt', target.code, `${target.raisonSociale} (${target.region}).`);
    saveServerState(store);
    res.json({ ok: true, depot: target, state: buildScopedPortalState(store, caller) });
  });

  app.delete('/api/admin/depots/:id', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const idx = store.depots.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ ok: false, message: 'Station / dépôt introuvable.' });
      return;
    }
    const [removed] = store.depots.splice(idx, 1);
    pushAudit(caller, 'Suppression station / dépôt', removed.code, `${removed.raisonSociale} (${removed.region}).`);
    saveServerState(store);
    res.json({ ok: true, deletedId: removed.id, state: buildScopedPortalState(store, caller) });
  });

  app.patch('/api/admin/roles/:id/permission', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const roleCfg = store.roles.find((r) => r.id === req.params.id);
    if (!roleCfg) {
      res.status(404).json({ ok: false, message: 'Rôle introuvable.' });
      return;
    }
    const key = cleanText(req.body?.permKey, 60);
    if (!Object.prototype.hasOwnProperty.call(roleCfg.permissions, key)) {
      res.status(400).json({ ok: false, message: 'Clé de permission invalide.' });
      return;
    }
    roleCfg.permissions[key] = !roleCfg.permissions[key];
    pushAudit(caller, 'Modification permission', roleCfg.nom, `${key} = ${roleCfg.permissions[key]}`);
    saveServerState(store);
    res.json({ ok: true, state: buildScopedPortalState(store, caller) });
  });

  app.post('/api/admin/reset-demo', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    store = createInitialServerState();
    saveServerState(store);
    const refreshedAdmin = store.users.find((u) => u.code === caller.code) ?? store.users[0];
    res.json({ ok: true, state: buildScopedPortalState(store, refreshedAdmin) });
  });

  // Protected download endpoint replacing public /database static exposure
  app.get('/api/admin/download/:file', (req: Request, res: Response) => {
    const caller = requireAuth(req, res, ['Administrateur']);
    if (!caller) return;
    const allowedFiles = new Set([
      'naftal-service-xampp-php82.zip',
      'naftal_service_xampp.sql',
      'api.php',
      'test-db.php',
    ]);
    const file = String(req.params.file || '');
    if (!allowedFiles.has(file)) {
      res.status(404).json({ ok: false, message: 'Ressource introuvable.' });
      return;
    }
    const candidatePaths = [
      path.resolve(__dirname, 'database', file),
      path.resolve(process.cwd(), 'database', file),
    ];
    const absPath = candidatePaths.find((p) => fs.existsSync(p));
    if (!absPath) {
      res.status(404).json({ ok: false, message: 'Fichier introuvable sur le serveur.' });
      return;
    }
    res.download(absPath, file);
  });

  app.post('/api/db/test', async (req: Request, res: Response) => {
    const params = validateDbRequest(req, res, false);
    if (!params) return;

    const startedAt = Date.now();
    let conn: mysql.Connection | null = null;

    try {
      conn = await mysql.createConnection({
        host: params.host,
        port: params.port,
        user: params.username,
        password: params.password,
        charset: params.charset,
        connectTimeout: params.timeoutMs,
      });

      const [versionRows] = await conn.query<mysql.RowDataPacket[]>('SELECT VERSION() AS version');
      const serverVersion = String(versionRows[0]?.version ?? 'Inconnue');

      let databaseExists = false;
      const tableMap = new Map<string, number>();

      if (params.database) {
        const [schemaRows] = await conn.execute<mysql.RowDataPacket[]>(
          'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?',
          [params.database]
        );
        databaseExists = schemaRows.length > 0;

        if (databaseExists) {
          const [tableRows] = await conn.execute<mysql.RowDataPacket[]>(
            'SELECT TABLE_NAME, TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?',
            [params.database]
          );
          for (const row of tableRows) {
            tableMap.set(String(row.TABLE_NAME), Number(row.TABLE_ROWS ?? 0));
          }
        }
      }

      const tables = EXPECTED_TABLES.map((name) => ({
        name,
        exists: tableMap.has(name),
        rows: tableMap.get(name) ?? 0,
      }));
      const tablesFound = tables.filter((t) => t.exists).length;
      const latencyMs = Date.now() - startedAt;

      res.json({
        ok: true,
        latencyMs,
        serverVersion,
        databaseExists,
        tablesFound,
        expectedTablesCount: EXPECTED_TABLES.length,
        tables,
        message: databaseExists
          ? `Connexion réussie à ${params.host}:${params.port} (${serverVersion}) — Base « ${params.database} » prête (${tablesFound}/${EXPECTED_TABLES.length} tables).`
          : `Serveur MySQL joint (${serverVersion}), mais la base « ${params.database} » n’existe pas encore.`,
        hint: databaseExists
          ? tablesFound === EXPECTED_TABLES.length
            ? 'Toutes les tables NAFTAL SERVICE sont présentes.'
            : 'Cliquez sur « Auto-Init Base & Tables » pour créer les tables manquantes.'
          : 'Cliquez sur « Auto-Init Base & Tables » pour créer automatiquement la base sur XAMPP.',
      });
    } catch (err) {
      const latencyMs = Date.now() - startedAt;
      const { code, safeMsg, hint } = buildErrorHint(err);
      res.status(200).json({
        ok: false,
        latencyMs,
        message: code ? `${code} : ${safeMsg}` : safeMsg,
        hint,
      });
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
  });

  app.post('/api/db/provision', async (req: Request, res: Response) => {
    const params = validateDbRequest(req, res, true);
    if (!params) return;

    const startedAt = Date.now();
    let conn: mysql.Connection | null = null;

    try {
      conn = await mysql.createConnection({
        host: params.host,
        port: params.port,
        user: params.username,
        password: params.password,
        charset: params.charset,
        connectTimeout: params.timeoutMs,
      });

      await ensureNaftalSchema(conn, params.database, params.charset);

      const [versionRows] = await conn.query<mysql.RowDataPacket[]>('SELECT VERSION() AS version');
      const serverVersion = String(versionRows[0]?.version ?? 'Inconnue');

      const [tableRows] = await conn.execute<mysql.RowDataPacket[]>(
        'SELECT TABLE_NAME, TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?',
        [params.database]
      );
      const tableMap = new Map<string, number>();
      for (const row of tableRows) {
        tableMap.set(String(row.TABLE_NAME), Number(row.TABLE_ROWS ?? 0));
      }

      const tables = EXPECTED_TABLES.map((name) => ({
        name,
        exists: tableMap.has(name),
        rows: tableMap.get(name) ?? 0,
      }));

      res.json({
        ok: true,
        latencyMs: Date.now() - startedAt,
        serverVersion,
        databaseExists: true,
        tablesFound: tables.filter((t) => t.exists).length,
        expectedTablesCount: EXPECTED_TABLES.length,
        tables,
        message: `Base « ${params.database} » et 13 tables InnoDB créées / prêtes sur ${params.host}:${params.port}.`,
      });
    } catch (err) {
      const { code, safeMsg, hint } = buildErrorHint(err);
      res.status(200).json({
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: code ? `${code} : ${safeMsg}` : safeMsg,
        hint,
      });
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
  });

  app.post('/api/db/sync-push', async (req: Request, res: Response) => {
    const params = validateDbRequest(req, res, true);
    if (!params) return;

    const payload =
      req.body && typeof req.body === 'object' && req.body.state && typeof req.body.state === 'object'
        ? req.body.state
        : null;

    if (!payload) {
      res.status(400).json({ ok: false, latencyMs: 0, message: 'Données à synchroniser manquantes.' });
      return;
    }

    const validationError = validateSyncPayload(payload as Record<string, unknown>);
    if (validationError) {
      res.status(400).json({ ok: false, latencyMs: 0, message: validationError });
      return;
    }

    const startedAt = Date.now();
    let conn: mysql.Connection | null = null;

    try {
      conn = await mysql.createConnection({
        host: params.host,
        port: params.port,
        user: params.username,
        password: params.password,
        charset: params.charset,
        connectTimeout: params.timeoutMs,
      });

      await ensureNaftalSchema(conn, params.database, params.charset);
      await conn.beginTransaction();

      const counts: Record<string, number> = {};

      const annexes = Array.isArray(payload.annexes) ? payload.annexes : [];
      for (const a of annexes) {
        await conn.execute(
          `INSERT INTO \`annexes\` (\`id\`, \`nom\`, \`adresse\`, \`depots\`, \`responsable\`, \`telephone\`)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`nom\`=VALUES(\`nom\`), \`adresse\`=VALUES(\`adresse\`), \`depots\`=VALUES(\`depots\`), \`responsable\`=VALUES(\`responsable\`), \`telephone\`=VALUES(\`telephone\`)`,
          [
            Number(a.id),
            cleanText(a.nom, 180),
            cleanText(a.adresse, 255),
            Array.isArray(a.depots)
              ? a.depots.map((d: unknown) => cleanText(d, 80)).filter(Boolean).join(', ')
              : '',
            cleanText(a.responsable, 120),
            cleanText(a.telephone, 40),
          ]
        );
      }
      counts.annexes = annexes.length;

      const users = Array.isArray(payload.users) ? payload.users : [];
      for (const u of users) {
        const uCode = cleanCode(u.code, 40);
        const serverUser = store.users.find((su) => su.code.toUpperCase() === uCode);
        const pwHash = serverUser?.passwordHash ?? hashPassword(crypto.randomBytes(16).toString('hex'));
        await conn.execute(
          `INSERT INTO \`users\` (\`id\`, \`code\`, \`code_secondary\`, \`name\`, \`email\`, \`tel\`, \`password_hash\`, \`role\`, \`profil_type\`, \`annexe\`, \`adresse\`, \`actif\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`name\`=VALUES(\`name\`), \`email\`=VALUES(\`email\`), \`tel\`=VALUES(\`tel\`), \`password_hash\`=VALUES(\`password_hash\`), \`role\`=VALUES(\`role\`), \`profil_type\`=VALUES(\`profil_type\`), \`annexe\`=VALUES(\`annexe\`), \`adresse\`=VALUES(\`adresse\`), \`actif\`=VALUES(\`actif\`)`,
          [
            Number(u.id),
            uCode,
            u.codeSecondary ? cleanCode(u.codeSecondary, 40) : null,
            cleanText(u.name, 160),
            cleanText(u.email, 160).toLowerCase(),
            cleanText(u.tel, 40),
            pwHash,
            cleanText(u.role ?? 'Client', 40),
            cleanText(u.profilType ?? 'Client', 80),
            cleanText(u.annexe, 180),
            u.adresse ? cleanText(u.adresse, 255) : '',
            u.actif ? 1 : 0,
          ]
        );
      }
      counts.users = users.length;

      const categories = Array.isArray(payload.categories) ? payload.categories : [];
      for (const c of categories) {
        await conn.execute(
          `INSERT INTO \`categories\` (\`id\`, \`nom\`, \`subs\`)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE \`nom\`=VALUES(\`nom\`), \`subs\`=VALUES(\`subs\`)`,
          [Number(c.id), cleanText(c.nom, 100), cleanText(c.subs, 255)]
        );
      }
      counts.categories = categories.length;

      const products = Array.isArray(payload.products) ? payload.products : [];
      for (const p of products) {
        await conn.execute(
          `INSERT INTO \`products\` (\`id\`, \`cds\`, \`ref\`, \`nom\`, \`cat\`, \`sub\`, \`prix\`, \`unite\`, \`stock\`, \`stock_comptable\`, \`description\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`nom\`=VALUES(\`nom\`), \`cat\`=VALUES(\`cat\`), \`sub\`=VALUES(\`sub\`), \`prix\`=VALUES(\`prix\`), \`unite\`=VALUES(\`unite\`), \`stock\`=VALUES(\`stock\`), \`stock_comptable\`=VALUES(\`stock_comptable\`), \`description\`=VALUES(\`description\`)`,
          [
            Number(p.id),
            cleanCode(p.cds ?? '2278', 16),
            cleanCode(p.ref, 60),
            cleanText(p.nom, 200),
            cleanText(p.cat, 100),
            cleanText(p.sub, 120),
            Number(p.prix ?? 0),
            cleanText(p.unite ?? 'Unité', 60),
            Number(p.stock ?? 0),
            Number(p.stockComptable ?? p.stock ?? 0),
            cleanText(p.desc, 1000),
          ]
        );
      }
      counts.products = products.length;

      const orders = Array.isArray(payload.orders) ? payload.orders : [];
      for (const o of orders) {
        const orderId = cleanCode(o.id, 40);
        const clientLabel = cleanText(o.client, 200);
        const clientCode = o.clientCode ? cleanCode(o.clientCode, 40) : extractClientCodeFromLabel(clientLabel);
        await conn.execute(
          `INSERT INTO \`orders\` (\`id\`, \`date_cmd\`, \`client\`, \`client_code\`, \`total\`, \`statut\`, \`annexe\`, \`mode_reception\`, \`adresse\`, \`payment_method\`, \`payment_status\`, \`motif_refus\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`client_code\`=VALUES(\`client_code\`), \`statut\`=VALUES(\`statut\`), \`total\`=VALUES(\`total\`), \`adresse\`=VALUES(\`adresse\`), \`payment_method\`=VALUES(\`payment_method\`), \`payment_status\`=VALUES(\`payment_status\`), \`motif_refus\`=VALUES(\`motif_refus\`)`,
          [
            orderId,
            cleanText(o.date, 30),
            clientLabel,
            clientCode || null,
            Number(o.total ?? 0),
            cleanText(o.statut ?? 'en_attente', 40),
            cleanText(o.annexe, 160),
            cleanText(o.mode, 80),
            cleanText(o.adresse, 255),
            cleanText(o.paymentMethod ?? 'Virement bancaire', 80),
            o.paymentStatus === 'payee' ? 'payee' : 'en_attente',
            o.motifRefus ? cleanText(o.motifRefus, 500) : null,
          ]
        );
        await conn.execute('DELETE FROM `order_items` WHERE `order_id` = ?', [orderId]);
        const items = Array.isArray(o.items) ? o.items : [];
        for (const it of items) {
          await conn.execute(
            'INSERT INTO `order_items` (`order_id`, `produit_nom`, `depot`, `qty`, `pu`) VALUES (?, ?, ?, ?, ?)',
            [
              orderId,
              cleanText(it.nom, 200),
              cleanText(it.depot ?? 'Dépôt Principal', 120),
              Number(it.qty ?? 1),
              Number(it.pu ?? 0),
            ]
          );
        }
      }
      counts.orders = orders.length;

      const deliveries = Array.isArray(payload.deliveries) ? payload.deliveries : [];
      for (const d of deliveries) {
        const clientLabel = cleanText(d.client, 200);
        const clientCode = d.clientCode ? cleanCode(d.clientCode, 40) : extractClientCodeFromLabel(clientLabel);
        await conn.execute(
          `INSERT INTO \`deliveries\` (\`id\`, \`cmd\`, \`client\`, \`client_code\`, \`tel\`, \`adresse\`, \`prevue\`, \`creneau\`, \`livreur\`, \`livreur_code\`, \`echec_motif\`, \`statut\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`client_code\`=VALUES(\`client_code\`), \`prevue\`=VALUES(\`prevue\`), \`creneau\`=VALUES(\`creneau\`), \`livreur\`=VALUES(\`livreur\`), \`livreur_code\`=VALUES(\`livreur_code\`), \`echec_motif\`=VALUES(\`echec_motif\`), \`statut\`=VALUES(\`statut\`)`,
          [
            Number(d.id),
            cleanCode(d.cmd, 40),
            clientLabel,
            clientCode || null,
            cleanText(d.tel, 40),
            cleanText(d.adresse, 255),
            cleanText(d.prevue, 30),
            cleanText(d.creneau ?? '08:00 - 12:00', 40),
            cleanText(d.livreur, 120),
            d.livreurCode ? cleanCode(d.livreurCode, 40) : null,
            d.echecMotif ? cleanText(d.echecMotif, 400) : null,
            cleanText(d.statut ?? 'a_affecter', 40),
          ]
        );
      }
      counts.deliveries = deliveries.length;

      const movements = Array.isArray(payload.movements) ? payload.movements : [];
      for (const m of movements) {
        await conn.execute(
          `INSERT INTO \`stock_movements\` (\`id\`, \`date_mvt\`, \`produit\`, \`depot\`, \`type_mvt\`, \`qty\`, \`motif\`)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`motif\`=VALUES(\`motif\`)`,
          [
            Number(m.id),
            cleanText(m.date, 40),
            cleanText(m.produit, 200),
            cleanText(m.depot, 140),
            m.type === 'sortie' ? 'sortie' : 'entree',
            Number(m.qty ?? 0),
            cleanText(m.motif, 255),
          ]
        );
      }
      counts.movements = movements.length;

      const claims = Array.isArray(payload.claims) ? payload.claims : [];
      for (const cl of claims) {
        const clientLabel = cleanText(cl.client, 200);
        const clientCode = cl.clientCode ? cleanCode(cl.clientCode, 40) : extractClientCodeFromLabel(clientLabel);
        await conn.execute(
          `INSERT INTO \`claims\` (\`id\`, \`sujet\`, \`client\`, \`client_code\`, \`date_rec\`, \`cmd\`, \`statut\`, \`description\`, \`reponse\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`statut\`=VALUES(\`statut\`), \`reponse\`=VALUES(\`reponse\`)`,
          [
            Number(cl.id),
            cleanText(cl.sujet, 200),
            clientLabel,
            clientCode || null,
            cleanText(cl.date, 40),
            cleanCode(cl.cmd, 40) || cleanText(cl.cmd, 40),
            cl.statut === 'traitee' ? 'traitee' : 'en_cours',
            cleanText(cl.desc, 1000),
            cleanText(cl.reponse, 1000),
          ]
        );
      }
      counts.claims = claims.length;

      const payments = Array.isArray(payload.payments) ? payload.payments : [];
      for (const pay of payments) {
        const clientLabel = cleanText(pay.client, 200);
        const clientCode = pay.clientCode ? cleanCode(pay.clientCode, 40) : extractClientCodeFromLabel(clientLabel);
        await conn.execute(
          `INSERT INTO \`payments\` (\`id\`, \`reference\`, \`order_id\`, \`client\`, \`client_code\`, \`date_pay\`, \`montant\`, \`methode\`, \`statut\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`statut\`=VALUES(\`statut\`), \`methode\`=VALUES(\`methode\`), \`montant\`=VALUES(\`montant\`)`,
          [
            Number(pay.id),
            cleanCode(pay.reference, 60),
            cleanCode(pay.orderId, 40),
            clientLabel,
            clientCode || null,
            cleanText(pay.date, 40),
            Math.max(0, Number(pay.montant ?? 0)),
            cleanText(pay.methode ?? 'Virement bancaire', 80),
            pay.statut === 'payee' ? 'payee' : 'en_attente',
          ]
        );
      }
      counts.payments = payments.length;

      const reviews = Array.isArray(payload.reviews) ? payload.reviews : [];
      for (const rv of reviews) {
        const clientLabel = cleanText(rv.client, 200);
        const clientCode = rv.clientCode ? cleanCode(rv.clientCode, 40) : extractClientCodeFromLabel(clientLabel);
        await conn.execute(
          `INSERT INTO \`reviews\` (\`id\`, \`product_id\`, \`product_name\`, \`client\`, \`client_code\`, \`rating\`, \`comment\`, \`date_rev\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`rating\`=VALUES(\`rating\`), \`comment\`=VALUES(\`comment\`)`,
          [
            Number(rv.id),
            rv.productId ? Number(rv.productId) : null,
            cleanText(rv.productName, 200),
            clientLabel,
            clientCode || null,
            Math.min(5, Math.max(1, Number(rv.rating ?? 5))),
            cleanText(rv.comment, 1000),
            cleanText(rv.date, 40),
          ]
        );
      }
      counts.reviews = reviews.length;

      const suppliers = Array.isArray(payload.suppliers) ? payload.suppliers : [];
      for (const sp of suppliers) {
        await conn.execute(
          `INSERT INTO \`suppliers\` (\`id\`, \`code\`, \`nom\`, \`categorie\`, \`telephone\`, \`email\`, \`wilaya\`, \`actif\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`nom\`=VALUES(\`nom\`), \`actif\`=VALUES(\`actif\`)`,
          [
            Number(sp.id),
            cleanCode(sp.code, 40),
            cleanText(sp.nom, 200),
            cleanText(sp.categorie, 120),
            cleanText(sp.telephone, 40),
            cleanText(sp.email, 160).toLowerCase(),
            cleanText(sp.wilaya, 80),
            sp.actif ? 1 : 0,
          ]
        );
      }
      counts.suppliers = suppliers.length;

      const auditLogs = Array.isArray(payload.auditLogs) ? payload.auditLogs : [];
      for (const log of auditLogs) {
        await conn.execute(
          `INSERT INTO \`audit_logs\` (\`id\`, \`date_op\`, \`utilisateur\`, \`role\`, \`action\`, \`cible\`, \`details\`)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`details\`=VALUES(\`details\`)`,
          [
            Number(log.id),
            cleanText(log.date, 40),
            cleanText(log.utilisateur, 180),
            cleanText(log.role, 60),
            cleanText(log.action, 120),
            cleanText(log.cible, 160),
            cleanText(log.details, 1000),
          ]
        );
      }
      counts.auditLogs = auditLogs.length;

      await conn.commit();
      const totalRecords = Object.values(counts).reduce((s, n) => s + n, 0);

      res.json({
        ok: true,
        latencyMs: Date.now() - startedAt,
        counts,
        message: `Synchronisation Push réussie vers « ${params.database} » (${totalRecords} enregistrements envoyés).`,
      });
    } catch (err) {
      if (conn) await conn.rollback().catch(() => {});
      const { code, safeMsg, hint } = buildErrorHint(err);
      res.status(200).json({
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: code ? `${code} : ${safeMsg}` : safeMsg,
        hint,
      });
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
  });

  app.post('/api/db/sync-pull', async (req: Request, res: Response) => {
    const params = validateDbRequest(req, res, true);
    if (!params) return;

    const startedAt = Date.now();
    let conn: mysql.Connection | null = null;

    try {
      conn = await mysql.createConnection({
        host: params.host,
        port: params.port,
        user: params.username,
        password: params.password,
        charset: params.charset,
        connectTimeout: params.timeoutMs,
      });

      const [schemaRows] = await conn.execute<mysql.RowDataPacket[]>(
        'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?',
        [params.database]
      );
      if (schemaRows.length === 0) {
        res.status(200).json({
          ok: false,
          latencyMs: Date.now() - startedAt,
          message: `La base « ${params.database} » n'existe pas encore sur MySQL.`,
          hint: 'Exécutez d’abord « Auto-Init Base & Tables » puis « Envoyer vers MySQL ».',
        });
        return;
      }

      await conn.query(`USE \`${params.database}\``);

      const [annexRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `annexes` ORDER BY `id` ASC'
      );
      const [userRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT `id`,`code`,`code_secondary`,`name`,`email`,`tel`,`role`,`profil_type`,`annexe`,`adresse`,`actif` FROM `users` ORDER BY `id` ASC'
      );
      const [catRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `categories` ORDER BY `id` ASC'
      );
      const [prodRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `products` ORDER BY `id` ASC'
      );
      const [orderRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `orders` ORDER BY `id` DESC'
      );
      const [orderItemRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `order_items` ORDER BY `id` ASC'
      );
      const [deliveryRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `deliveries` ORDER BY `id` DESC'
      );
      const [movementRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `stock_movements` ORDER BY `id` DESC'
      );
      const [claimRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `claims` ORDER BY `id` DESC'
      );
      const [paymentRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `payments` ORDER BY `id` DESC'
      );
      const [reviewRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `reviews` ORDER BY `id` DESC'
      );
      const [supplierRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `suppliers` ORDER BY `id` ASC'
      );
      const [auditRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT * FROM `audit_logs` ORDER BY `id` DESC'
      );

      const itemsByOrder = new Map<
        string,
        Array<{ nom: string; depot: string; qty: number; pu: number }>
      >();
      for (const r of orderItemRows) {
        const oid = String(r.order_id);
        const list = itemsByOrder.get(oid) ?? [];
        list.push({
          nom: String(r.produit_nom),
          depot: String(r.depot),
          qty: Number(r.qty),
          pu: Number(r.pu),
        });
        itemsByOrder.set(oid, list);
      }

      // Never return passwords from pulled state
      const pulledState = {
        annexes: annexRows.map((a) => ({
          id: Number(a.id),
          nom: String(a.nom),
          adresse: String(a.adresse),
          depots: String(a.depots ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          responsable: String(a.responsable),
          telephone: String(a.telephone),
        })),
        users: userRows.map((u) => ({
          id: Number(u.id),
          code: String(u.code),
          codeSecondary: u.code_secondary ? String(u.code_secondary) : undefined,
          name: String(u.name),
          email: String(u.email),
          tel: String(u.tel),
          role: String(u.role),
          profilType: String(u.profil_type),
          annexe: String(u.annexe),
          adresse: u.adresse ? String(u.adresse) : '',
          actif: Number(u.actif) === 1,
        })),
        categories: catRows.map((c) => ({
          id: Number(c.id),
          nom: String(c.nom),
          subs: String(c.subs),
        })),
        products: prodRows.map((p) => ({
          id: Number(p.id),
          cds: String(p.cds ?? '2278'),
          ref: String(p.ref),
          nom: String(p.nom),
          cat: String(p.cat),
          sub: String(p.sub),
          prix: Number(p.prix),
          unite: String(p.unite),
          stock: Number(p.stock),
          stockComptable: Number(p.stock_comptable ?? p.stock),
          desc: String(p.description ?? ''),
        })),
        orders: orderRows.map((o) => ({
          id: String(o.id),
          date: String(o.date_cmd),
          client: String(o.client),
          clientCode: o.client_code ? String(o.client_code) : extractClientCodeFromLabel(String(o.client)),
          total: Number(o.total),
          statut: String(o.statut),
          annexe: String(o.annexe),
          mode: String(o.mode_reception),
          adresse: String(o.adresse),
          paymentMethod: o.payment_method ? String(o.payment_method) : 'Virement bancaire',
          paymentStatus: o.payment_status === 'payee' ? 'payee' : 'en_attente',
          motifRefus: o.motif_refus ? String(o.motif_refus) : undefined,
          items: itemsByOrder.get(String(o.id)) ?? [],
        })),
        deliveries: deliveryRows.map((d) => ({
          id: Number(d.id),
          cmd: String(d.cmd),
          client: String(d.client),
          clientCode: d.client_code ? String(d.client_code) : extractClientCodeFromLabel(String(d.client)),
          tel: String(d.tel),
          adresse: String(d.adresse),
          prevue: String(d.prevue),
          creneau: d.creneau ? String(d.creneau) : '08:00 - 12:00',
          livreur: String(d.livreur),
          livreurCode: d.livreur_code ? String(d.livreur_code) : undefined,
          echecMotif: d.echec_motif ? String(d.echec_motif) : undefined,
          statut: String(d.statut),
        })),
        movements: movementRows.map((m) => ({
          id: Number(m.id),
          date: String(m.date_mvt),
          produit: String(m.produit),
          depot: String(m.depot),
          type: m.type_mvt === 'sortie' ? 'sortie' : 'entree',
          qty: Number(m.qty),
          motif: String(m.motif),
        })),
        claims: claimRows.map((cl) => ({
          id: Number(cl.id),
          sujet: String(cl.sujet),
          client: String(cl.client),
          clientCode: cl.client_code ? String(cl.client_code) : extractClientCodeFromLabel(String(cl.client)),
          date: String(cl.date_rec),
          cmd: String(cl.cmd),
          statut: String(cl.statut),
          desc: String(cl.description),
          reponse: String(cl.reponse ?? ''),
        })),
        payments: paymentRows.map((pay) => ({
          id: Number(pay.id),
          reference: String(pay.reference),
          orderId: String(pay.order_id),
          client: String(pay.client),
          clientCode: pay.client_code ? String(pay.client_code) : extractClientCodeFromLabel(String(pay.client)),
          date: String(pay.date_pay),
          montant: Number(pay.montant),
          methode: String(pay.methode),
          statut: pay.statut === 'payee' ? 'payee' : 'en_attente',
        })),
        reviews: reviewRows.map((rv) => ({
          id: Number(rv.id),
          productId: rv.product_id ? Number(rv.product_id) : undefined,
          productName: String(rv.product_name),
          client: String(rv.client),
          clientCode: rv.client_code ? String(rv.client_code) : extractClientCodeFromLabel(String(rv.client)),
          rating: Number(rv.rating),
          comment: String(rv.comment),
          date: String(rv.date_rev),
        })),
        suppliers: supplierRows.map((sp) => ({
          id: Number(sp.id),
          code: String(sp.code),
          nom: String(sp.nom),
          categorie: String(sp.categorie),
          telephone: String(sp.telephone),
          email: String(sp.email),
          wilaya: String(sp.wilaya),
          actif: Number(sp.actif) === 1,
        })),
        auditLogs: auditRows.map((log) => ({
          id: Number(log.id),
          date: String(log.date_op),
          utilisateur: String(log.utilisateur),
          role: String(log.role),
          action: String(log.action),
          cible: String(log.cible),
          details: String(log.details),
        })),
      };

      res.json({
        ok: true,
        latencyMs: Date.now() - startedAt,
        state: pulledState,
        message: `Chargement réussi depuis MySQL « ${params.database} » (${pulledState.products.length} produits, ${pulledState.orders.length} commandes, ${pulledState.users.length} comptes).`,
      });
    } catch (err) {
      const { code, safeMsg, hint } = buildErrorHint(err);
      res.status(200).json({
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: code ? `${code} : ${safeMsg}` : safeMsg,
        hint,
      });
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
  });

  return { app, store };
}

async function startServer() {
  const { app } = createNaftalApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const publicDir = path.resolve(__dirname, 'public');
    app.use(express.static(distDir));
    app.use(express.static(publicDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`NAFTAL SERVICE server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution && process.env.NAFTAL_NO_LISTEN !== '1' && process.env.VERCEL !== '1') {
  startServer().catch((err) => {
    console.error('Failed to start NAFTAL SERVICE server:', err);
    process.exit(1);
  });
}
