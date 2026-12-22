import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { AppShell } from '../components/Shells';
import { DatabaseConfig, DatabaseTestResult } from '../types';
import { FieldFeedback, getValidationInputClass } from '../components/FormControls';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { sanitizeByRule, validateField } from '../utils/validation';

const DB_CONFIG_KEY = 'naftal_xampp_db_config_v1';
const DB_HISTORY_KEY = 'naftal_xampp_db_history_v1';

const DEFAULT_DB_CONFIG: DatabaseConfig = {
  mode: 'node_mysql',
  host: '127.0.0.1',
  port: 3306,
  database: 'naftal_service',
  username: 'root',
  charset: 'utf8mb4',
  timeoutMs: 2500,
  phpBridgeUrl: 'http://localhost/naftal-api/api.php',
};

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

function loadSavedDbConfig(): DatabaseConfig {
  try {
    const raw = localStorage.getItem(DB_CONFIG_KEY);
    if (!raw) return DEFAULT_DB_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      mode: parsed.mode === 'php_bridge' ? 'php_bridge' : 'node_mysql',
      host: typeof parsed.host === 'string' && parsed.host ? parsed.host : '127.0.0.1',
      port: Number(parsed.port) || 3306,
      database: typeof parsed.database === 'string' ? parsed.database : 'naftal_service',
      username: typeof parsed.username === 'string' && parsed.username ? parsed.username : 'root',
      charset:
        parsed.charset === 'utf8' || parsed.charset === 'latin1' ? parsed.charset : 'utf8mb4',
      timeoutMs: Math.min(5000, Math.max(500, Number(parsed.timeoutMs) || 2500)),
      phpBridgeUrl:
        typeof parsed.phpBridgeUrl === 'string' && parsed.phpBridgeUrl
          ? parsed.phpBridgeUrl
          : 'http://localhost/naftal-api/api.php',
    };
  } catch {
    return DEFAULT_DB_CONFIG;
  }
}

function loadTestHistory(): DatabaseTestResult[] {
  try {
    const raw = localStorage.getItem(DB_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function isValidLocalBridgeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const u = new URL(trimmed);
    const isHttp = u.protocol === 'http:' || u.protocol === 'https:';
    const isLoopback = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    return isHttp && isLoopback;
  } catch {
    return false;
  }
}

const PHP_BRIDGE_SCRIPT = `<?php
/**
 * NAFTAL SERVICE — Pont de test MySQL pour XAMPP (Apache + PHP + MariaDB)
 * Placez ce fichier dans : C:\\xampp\\htdocs\\naftal-api\\test-db.php
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^https?:\\/\\/(localhost(:[0-9]+)?|127\\.0\\.0\\.1(:[0-9]+)?|[a-zA-Z0-9-]+\\.(run|vercel)\\.app)$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With, X-Naftal-Admin-Role, X-Naftal-Bridge-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'message' => 'Méthode POST requise.']);
    exit;
}

if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest' ||
    ($_SERVER['HTTP_X_NAFTAL_ADMIN_ROLE'] ?? '') !== 'Administrateur') {
    http_response_code(403);
    echo json_encode(['ok' => false, 'message' => 'Accès réservé à l’administrateur du portail.']);
    exit;
}

$bridgeToken = getenv('NAFTAL_BRIDGE_TOKEN') ?: '';
if ($bridgeToken === '') {
    http_response_code(503);
    echo json_encode(['ok' => false, 'message' => 'Pont XAMPP verrouillé : définissez NAFTAL_BRIDGE_TOKEN côté Apache.']);
    exit;
}
if (!hash_equals($bridgeToken, (string)($_SERVER['HTTP_X_NAFTAL_BRIDGE_TOKEN'] ?? ''))) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'message' => 'Jeton de pont XAMPP invalide ou manquant.']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$host = trim((string)($input['host'] ?? '127.0.0.1'));
$port = (int)($input['port'] ?? 3306);
$database = trim((string)($input['database'] ?? 'naftal_service'));
$username = trim((string)($input['username'] ?? 'root'));
$password = (string)($input['password'] ?? '');
$charset = trim((string)($input['charset'] ?? 'utf8mb4'));

if (!in_array($host, ['localhost', '127.0.0.1', '::1'], true) || !in_array($port, [3306, 3307, 3308, 3309, 33060], true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Seul un serveur MySQL local XAMPP autorisé est accepté.']);
    exit;
}

$start = microtime(true);
mysqli_report(MYSQLI_REPORT_OFF);
$mysqli = @new mysqli($host, $username, $password, '', $port);
if ($mysqli->connect_errno) {
    echo json_encode([
        'ok' => false,
        'latencyMs' => (int)round((microtime(true) - $start) * 1000),
        'message' => 'Connexion au serveur MySQL local refusée ou identifiants incorrects.',
        'hint' => 'Démarrez MySQL dans XAMPP Control Panel et vérifiez les identifiants.'
    ]);
    exit;
}

$mysqli->set_charset(in_array($charset, ['utf8mb4', 'utf8', 'latin1'], true) ? $charset : 'utf8mb4');
$expected = ['annexes','users','categories','products','orders','order_items','deliveries','stock_movements','claims','payments','reviews','suppliers','audit_logs'];
$dbExists = false;
$tableMap = [];

if ($database !== '' && preg_match('/^[a-zA-Z0-9_]{1,64}$/', $database)) {
    $stmt = $mysqli->prepare('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?');
    $stmt->bind_param('s', $database);
    $stmt->execute();
    $dbExists = $stmt->get_result()->num_rows > 0;
    $stmt->close();
    if ($dbExists) {
        $stmt2 = $mysqli->prepare('SELECT TABLE_NAME, TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?');
        $stmt2->bind_param('s', $database);
        $stmt2->execute();
        $res2 = $stmt2->get_result();
        while ($r = $res2->fetch_assoc()) { $tableMap[$r['TABLE_NAME']] = (int)$r['TABLE_ROWS']; }
        $stmt2->close();
    }
}

$tables = [];
$found = 0;
foreach ($expected as $t) {
    $exists = array_key_exists($t, $tableMap);
    if ($exists) $found++;
    $tables[] = ['name' => $t, 'exists' => $exists, 'rows' => $exists ? $tableMap[$t] : 0];
}

echo json_encode([
    'ok' => true,
    'latencyMs' => (int)round((microtime(true) - $start) * 1000),
    'serverVersion' => $mysqli->server_info,
    'databaseExists' => $dbExists,
    'tablesFound' => $found,
    'expectedTablesCount' => count($expected),
    'tables' => $tables,
    'message' => $dbExists
        ? "Connexion réussie à {$host}:{$port} ({$mysqli->server_info}) — Base « {$database} » prête ({$found}/13 tables)."
        : "Serveur MySQL joint ({$mysqli->server_info}), mais la base « {$database} » est absente."
]);
$mysqli->close();`;

export const DatabaseSettingsView: React.FC = () => {
  const {
    user,
    annexes,
    users,
    categories,
    products,
    orders,
    deliveries,
    movements,
    claims,
    payments,
    reviews,
    suppliers,
    auditLogs,
    exportXamppSql,
    applySyncedDatabaseState,
    ensureAdminAuthToken,
    showToast,
  } = useStore();
  const { lang, pick, t } = useLanguage();
  const [config, setConfig] = useState<DatabaseConfig>(loadSavedDbConfig);
  const [password, setPassword] = useState('');
  const [bridgeToken, setBridgeToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncAction, setSyncAction] = useState<'provision' | 'push' | 'pull' | null>(null);
  const [confirmSyncOp, setConfirmSyncOp] = useState<'push' | 'pull' | null>(null);
  const [syncMessage, setSyncMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [testResult, setTestResult] = useState<DatabaseTestResult | null>(null);
  const [history, setHistory] = useState<DatabaseTestResult[]>(loadTestHistory);
  const [snippetTab, setSnippetTab] = useState<'php_bridge' | 'pdo_config' | 'env'>('php_bridge');
  const [dbFieldErrors, setDbFieldErrors] = useState<{
    phpBridgeUrl?: string | null;
    database?: string | null;
    username?: string | null;
  }>({});
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [dbTouched, setDbTouched] = useState<{
    phpBridgeUrl?: boolean;
    database?: boolean;
    username?: boolean;
  }>({});

  const handleAdminDownload = async (filename: string) => {
    setDownloadingFile(filename);
    try {
      const token = await ensureAdminAuthToken();
      if (!token) {
        showToast(
          pick('Authentification Administrateur requise.', 'مطلوب مصادقة مدير النظام.'),
          'error'
        );
        return;
      }
      const res = await fetch(`/api/admin/download/${encodeURIComponent(filename)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) {
        showToast(
          pick('Téléchargement refusé ou fichier introuvable.', 'تم رفض التنزيل أو الملف غير موجود.'),
          'error'
        );
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast(pick('Erreur réseau lors du téléchargement.', 'خطأ في الشبكة أثناء التنزيل.'), 'error');
    } finally {
      setDownloadingFile(null);
    }
  };

  if (user.role !== 'Administrateur') {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-error/30 p-8 text-center">
          <h1 className="font-headline text-xl font-bold text-brand-navy">
            {pick('Paramètres base de données réservés à la Direction', 'إعدادات قاعدة البيانات مخصصة للإدارة فقط')}
          </h1>
        </div>
      </AppShell>
    );
  }

  const safeDb = config.database.trim() || 'naftal_service';
  const safeHost = config.host.trim() || '127.0.0.1';
  const safeUser = config.username.trim() || 'root';

  const pdoConfigSnippet = useMemo(
    () => `<?php
// config_db.php — Connexion PDO XAMPP MySQL pour NAFTAL SERVICE
define('DB_HOST', '${safeHost.replace(/'/g, '')}');
define('DB_PORT', ${Number(config.port) || 3306});
define('DB_NAME', '${safeDb.replace(/'/g, '')}');
define('DB_USER', '${safeUser.replace(/'/g, '')}');
define('DB_PASS', getenv('NAFTAL_DB_PASS') ?: '');
define('DB_CHARSET', '${config.charset}');

$dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', DB_HOST, DB_PORT, DB_NAME, DB_CHARSET);
$pdo = new PDO($dsn, DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);`,
    [safeHost, config.port, safeDb, safeUser, config.charset]
  );

  const envSnippet = useMemo(
    () => `# Configuration locale Node.js / XAMPP MySQL
DB_HOST=${safeHost}
DB_PORT=${Number(config.port) || 3306}
DB_NAME=${safeDb}
DB_USER=${safeUser}
DB_PASSWORD=
DB_CHARSET=${config.charset}`,
    [safeHost, config.port, safeDb, safeUser, config.charset]
  );

  const applyPreset = (preset: 'xampp_std' | 'xampp_alt' | 'xampp_ip') => {
    if (preset === 'xampp_std') {
      setConfig((prev) => ({
        ...prev,
        host: 'localhost',
        port: 3306,
        database: 'naftal_service',
        username: 'root',
        charset: 'utf8mb4',
      }));
      setPassword('');
    } else if (preset === 'xampp_alt') {
      setConfig((prev) => ({
        ...prev,
        host: '127.0.0.1',
        port: 3307,
        database: 'naftal_service',
        username: 'root',
        charset: 'utf8mb4',
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        host: '127.0.0.1',
        port: 3306,
        database: 'naftal_service',
        username: 'root',
        charset: 'utf8mb4',
      }));
    }
    showToast(pick('Préréglage XAMPP appliqué.', 'تم تطبيق الإعداد المسبق لـ XAMPP.'));
  };

  const handleSaveConfig = () => {
    try {
      localStorage.setItem(DB_CONFIG_KEY, JSON.stringify(config));
      showToast(
        pick(
          'Paramètres XAMPP enregistrés (sans mot de passe).',
          'تم حفظ إعدادات XAMPP (بدون كلمة المرور).'
        )
      );
    } catch {
      showToast(
        pick(
          'Impossible de sauvegarder les paramètres localement.',
          'تعذر حفظ الإعدادات محلياً.'
        )
      );
    }
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_DB_CONFIG);
    setPassword('');
    setTestResult(null);
    setSyncMessage(null);
    localStorage.removeItem(DB_CONFIG_KEY);
    showToast(pick('Paramètres MySQL réinitialisés.', 'تمت إعادة ضبط إعدادات MySQL.'));
  };

  const recordResult = (result: DatabaseTestResult) => {
    setTestResult(result);
    setHistory((prev) => {
      const next = [result, ...prev].slice(0, 6);
      try {
        localStorage.setItem(DB_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage limits
      }
      return next;
    });
  };

  const callDbEndpoint = async (
    action: 'test' | 'provision' | 'sync-push' | 'sync-pull',
    extraBody: Record<string, unknown> = {}
  ) => {
    const cleanHost = config.host.trim().toLowerCase();
    if (!['localhost', '127.0.0.1', '::1'].includes(cleanHost)) {
      return {
        ok: false,
        latencyMs: 0,
        message: pick(
          'Hôte invalide : utilisez uniquement localhost, 127.0.0.1 ou ::1 pour XAMPP.',
          'مضيف غير صالح: استخدم فقط localhost أو 127.0.0.1 أو ::1 لـ XAMPP.'
        ),
      };
    }
    const dbNameCheck = validateField('dbIdentifier', config.database, {
      label: pick('Base de données', 'قاعدة البيانات'),
      lang,
    });
    const dbUserCheck = validateField('dbUsername', config.username, {
      label: pick('Utilisateur MySQL', 'مستخدم MySQL'),
      lang,
    });
    const bridgeCheck =
      config.mode === 'php_bridge'
        ? validateField('localBridgeUrl', config.phpBridgeUrl, {
            label: pick('URL du pont PHP', 'رابط جسر PHP'),
            lang,
          })
        : { valid: true, error: null };

    if (!dbNameCheck.valid || !dbUserCheck.valid || !bridgeCheck.valid) {
      setDbTouched({ phpBridgeUrl: true, database: true, username: true });
      setDbFieldErrors({
        phpBridgeUrl: bridgeCheck.error,
        database: dbNameCheck.error,
        username: dbUserCheck.error,
      });
      return {
        ok: false,
        latencyMs: 0,
        message:
          bridgeCheck.error ||
          dbNameCheck.error ||
          dbUserCheck.error ||
          pick('Paramètres MySQL invalides.', 'إعدادات MySQL غير صالحة.'),
      };
    }
    if (config.mode === 'php_bridge' && !isValidLocalBridgeUrl(config.phpBridgeUrl)) {
      return {
        ok: false,
        latencyMs: 0,
        message: pick(
          'URL du pont PHP invalide. Utilisez une URL locale (ex. http://localhost/naftal-api/api.php).',
          'رابط جسر PHP غير صالح. استخدم رابطاً محلياً (مثال: http://localhost/naftal-api/api.php).'
        ),
      };
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), config.timeoutMs + 3500);
    const started = performance.now();

    try {
      const nodePath =
        action === 'test'
          ? '/api/db/test'
          : action === 'provision'
          ? '/api/db/provision'
          : action === 'sync-push'
          ? '/api/db/sync-push'
          : '/api/db/sync-pull';
      const endpoint = config.mode === 'node_mysql' ? nodePath : config.phpBridgeUrl.trim();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };

      if (config.mode === 'node_mysql') {
        const token = await ensureAdminAuthToken();
        if (!token) {
          window.clearTimeout(timer);
          return {
            ok: false,
            latencyMs: 0,
            message: pick(
              'Session administrateur non authentifiée. Reconnectez-vous en tant qu’Administrateur.',
              'جلسة المدير غير مصادق عليها. أعد تسجيل الدخول بصفتك مدير النظام.'
            ),
          };
        }
        headers.Authorization = `Bearer ${token}`;
      } else if (bridgeToken.trim()) {
        headers['X-Naftal-Bridge-Token'] = bridgeToken.trim();
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          action,
          host: cleanHost,
          port: Number(config.port) || 3306,
          database: config.database.trim(),
          username: config.username.trim(),
          password,
          charset: config.charset,
          timeoutMs: config.timeoutMs,
          ...extraBody,
        }),
      });
      const data = await res.json();
      const measuredLatency = Math.round(performance.now() - started);
      return {
        ...data,
        latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : measuredLatency,
      };
    } catch (err) {
      const measuredLatency = Math.round(performance.now() - started);
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      return {
        ok: false,
        latencyMs: measuredLatency,
        message: isAbort
          ? pick(
              `Délai d’attente dépassé (${config.timeoutMs} ms) lors de l’opération MySQL.`,
              `انتهت مهلة الانتظار (${config.timeoutMs} مللي ثانية) أثناء عملية MySQL.`
            )
          : config.mode === 'php_bridge'
          ? pick(
              `Impossible de joindre le pont Apache/PHP (${config.phpBridgeUrl}).`,
              `تعذر الاتصال بجسر Apache/PHP (${config.phpBridgeUrl}).`
            )
          : pick(
              'Impossible de contacter le serveur local /api/db/*.',
              'تعذر الاتصال بالخادم المحلي /api/db/*.'
            ),
        hint:
          config.mode === 'php_bridge'
            ? pick(
                'Vérifiez qu’Apache et MySQL sont démarrés dans XAMPP et que api.php est copié dans htdocs/naftal-api/.',
                'تأكد من تشغيل Apache و MySQL في XAMPP ومن نسخ api.php إلى htdocs/naftal-api/.'
              )
            : pick(
                'Vérifiez que MySQL est actif dans XAMPP Control Panel.',
                'تأكد من تشغيل MySQL في لوحة تحكم XAMPP.'
              ),
      };
    } finally {
      window.clearTimeout(timer);
    }
  };

  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    const data = await callDbEndpoint('test');
    recordResult({
      ok: Boolean(data.ok),
      testedAt: new Date().toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-FR'),
      mode: config.mode,
      latencyMs: Number(data.latencyMs ?? 0),
      serverVersion: data.serverVersion,
      databaseExists: data.databaseExists,
      tablesFound: data.tablesFound,
      expectedTablesCount: data.expectedTablesCount ?? EXPECTED_TABLES.length,
      tables: Array.isArray(data.tables) ? data.tables : undefined,
      message:
        typeof data.message === 'string'
          ? data.message
          : data.ok
          ? pick('Connexion MySQL établie.', 'تم الاتصال بخادم MySQL بنجاح.')
          : pick('Échec de la connexion MySQL.', 'فشل الاتصال بخادم MySQL.'),
      hint: typeof data.hint === 'string' ? data.hint : undefined,
    });
    setTesting(false);
  };

  const handlePhase3Sync = async (op: 'provision' | 'push' | 'pull') => {
    setSyncAction(op);
    setSyncMessage(null);
    const action = op === 'provision' ? 'provision' : op === 'push' ? 'sync-push' : 'sync-pull';
    const extra =
      op === 'push'
        ? {
            state: {
              annexes,
              users,
              categories,
              products,
              orders,
              deliveries,
              movements,
              claims,
              payments,
              reviews,
              suppliers,
              auditLogs,
            },
          }
        : {};

    const res = await callDbEndpoint(action, extra);
    if (res.ok && op === 'pull' && res.state) {
      applySyncedDatabaseState(res.state);
    } else if (res.ok) {
      showToast(res.message || pick('Opération MySQL terminée.', 'اكتملت عملية MySQL.'));
    }

    setSyncMessage({
      ok: Boolean(res.ok),
      text: `${res.message || (res.ok ? pick('Succès', 'نجاح') : pick('Échec', 'فشل'))}${
        res.hint ? ` — ${res.hint}` : ''
      }`,
    });

    if (res.tables) {
      recordResult({
        ok: Boolean(res.ok),
        testedAt: new Date().toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-FR'),
        mode: config.mode,
        latencyMs: Number(res.latencyMs ?? 0),
        serverVersion: res.serverVersion,
        databaseExists: res.databaseExists,
        tablesFound: res.tablesFound,
        expectedTablesCount: res.expectedTablesCount ?? EXPECTED_TABLES.length,
        tables: res.tables,
        message: String(res.message ?? ''),
      });
    }
    setSyncAction(null);
  };

  const activeSnippet =
    snippetTab === 'php_bridge'
      ? PHP_BRIDGE_SCRIPT
      : snippetTab === 'pdo_config'
      ? pdoConfigSnippet
      : envSnippet;

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Base de Données & Sync XAMPP (Phase 3)', 'قاعدة البيانات والمزامنة مع XAMPP (المرحلة 3)')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Testez votre serveur MySQL/MariaDB local, initialisez le schéma automatiquement et synchronisez vos données en direct entre le portail et XAMPP.',
              'اختبر خادم MySQL/MariaDB المحلي، وأنشئ المخطط تلقائياً، وزامن بياناتك مباشرة بين البوابة و XAMPP.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            disabled={downloadingFile !== null}
            onClick={() => void handleAdminDownload('naftal-service-xampp-php82.zip')}
            className="w-full sm:w-auto justify-center px-4 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-light-primary disabled:opacity-60 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              folder_zip
            </span>
            <span>
              {pick(
                'Télécharger Projet XAMPP 8.2 (PHP + Bootstrap .zip)',
                'تنزيل مشروع XAMPP 8.2 (PHP + Bootstrap .zip)'
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={exportXamppSql}
            className="w-full sm:w-auto justify-center px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span>{pick('Export SQL (.sql)', 'تصدير SQL (.sql)')}</span>
          </button>
          <a
            href="/assets/aistudio/loogo_79785eef.jpeg"
            download="naftal-service-logo.jpeg"
            className="w-full sm:w-auto justify-center px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-brand-navy font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:border-brand-navy cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              image
            </span>
            <span>{pick('Logo NAFTAL (.jpeg)', 'شعار نفطال (.jpeg)')}</span>
          </a>
          <button
            type="button"
            disabled={downloadingFile !== null}
            onClick={() => void handleAdminDownload('api.php')}
            className="w-full sm:w-auto justify-center px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              code
            </span>
            <span>{pick('Télécharger api.php (XAMPP)', 'تنزيل api.php (XAMPP)')}</span>
          </button>
        </div>
      </div>

      {/* Phase 3 Live Sync Control Bar */}
      <section className="rounded-lg bg-brand-navy text-light-on-primary p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-headline text-[18px] sm:text-[20px] font-bold text-brand-gold">
              {pick('Synchronisation MySQL en direct (Phase 3)', 'مزامنة MySQL المباشرة (المرحلة 3)')}
            </h2>
            <p className="text-[13px] text-light-inverse-primary mt-0.5">
              {pick('Base cible :', 'القاعدة المستهدفة :')}{' '}
              <span className="font-mono font-semibold" dir="ltr">{safeDb}</span> ·{' '}
              {products.length} {pick('produits', 'منتج')} · {users.length} {pick('comptes', 'حساب')} ·{' '}
              {orders.length} {pick('commandes', 'طلبية')} · {deliveries.length}{' '}
              {pick('livraisons', 'توصيلة')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={syncAction !== null}
              onClick={() => handlePhase3Sync('provision')}
              className="w-full sm:w-auto px-4 py-2 rounded border border-brand-gold text-brand-gold font-label text-[12px] font-semibold hover:bg-brand-gold hover:text-brand-navy disabled:opacity-50 cursor-pointer transition-colors"
            >
              {syncAction === 'provision'
                ? pick('Initialisation...', 'جارٍ التهيئة...')
                : pick('1. Auto-Init Base & Tables', '1. تهيئة القاعدة والجداول تلقائياً')}
            </button>
            <button
              type="button"
              disabled={syncAction !== null}
              onClick={() => setConfirmSyncOp('push')}
              className="w-full sm:w-auto px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:brightness-95 disabled:opacity-50 cursor-pointer transition"
            >
              {syncAction === 'push'
                ? pick('Envoi en cours...', 'جارٍ الإرسال...')
                : pick('2. Envoyer vers MySQL (Push)', '2. إرسال نحو MySQL (Push)')}
            </button>
            <button
              type="button"
              disabled={syncAction !== null}
              onClick={() => setConfirmSyncOp('pull')}
              className="w-full sm:w-auto px-4 py-2 rounded border border-light-on-primary text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary disabled:opacity-50 cursor-pointer transition-colors"
            >
              {syncAction === 'pull'
                ? pick('Chargement...', 'جارٍ التحميل...')
                : pick('3. Charger depuis MySQL (Pull)', '3. تحميل من MySQL (Pull)')}
            </button>
          </div>
        </div>
        {syncMessage && (
          <div
            className={`p-3 rounded text-[13px] font-medium ${
              syncMessage.ok
                ? 'bg-success/20 border border-success text-light-on-primary'
                : 'bg-light-error-container text-light-on-error-container'
            }`}
          >
            {syncMessage.text}
          </div>
        )}
      </section>

      {/* Presets bar */}
      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-[13px] font-label font-semibold text-brand-navy">
          {pick('Préréglages XAMPP rapides :', 'إعدادات XAMPP السريعة :')}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset('xampp_std')}
            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-[12px] font-label font-semibold hover:border-brand-navy cursor-pointer"
          >
            {pick('XAMPP Standard (localhost:3306)', 'XAMPP قياسي (localhost:3306)')}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('xampp_ip')}
            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-[12px] font-label font-semibold hover:border-brand-navy cursor-pointer"
          >
            {pick('TCP IPv4 (127.0.0.1:3306)', 'TCP IPv4 (127.0.0.1:3306)')}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('xampp_alt')}
            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-[12px] font-label font-semibold hover:border-brand-navy cursor-pointer"
          >
            {pick('Port Alternatif (127.0.0.1:3307)', 'منفذ بديل (127.0.0.1:3307)')}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Configuration Form */}
        <form
          onSubmit={handleTestConnection}
          noValidate
          className="xl:col-span-6 min-w-0 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4"
        >
          <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
            {pick('Paramètres du serveur MySQL local', 'إعدادات خادم MySQL المحلي')}
          </h2>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">
              {pick('Mode de test de connexion', 'وضع اختبار الاتصال')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, mode: 'node_mysql' }))}
                className={`p-3 rounded-lg border text-start cursor-pointer transition-colors ${
                  config.mode === 'node_mysql'
                    ? 'border-brand-navy bg-light-surface-container-low'
                    : 'border-light-outline-variant hover:border-brand-navy'
                }`}
              >
                <div className="font-label text-[13px] font-bold text-brand-navy">
                  {pick('Direct TCP (Node / mysql2)', 'اتصال مباشر TCP (Node / mysql2)')}
                </div>
                <div className="text-[11px] text-light-on-surface-variant mt-0.5">
                  {pick(
                    'Teste MySQL sur 127.0.0.1:3306 via /api/db/test en exécution locale.',
                    'يختبر MySQL على 127.0.0.1:3306 عبر /api/db/test في التشغيل المحلي.'
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, mode: 'php_bridge' }))}
                className={`p-3 rounded-lg border text-start cursor-pointer transition-colors ${
                  config.mode === 'php_bridge'
                    ? 'border-brand-navy bg-light-surface-container-low'
                    : 'border-light-outline-variant hover:border-brand-navy'
                }`}
              >
                <div className="font-label text-[13px] font-bold text-brand-navy">
                  {pick('Pont PHP XAMPP Apache', 'جسر PHP لـ XAMPP Apache')}
                </div>
                <div className="text-[11px] text-light-on-surface-variant mt-0.5">
                  {pick(
                    'Interroge http://localhost/naftal-api/api.php directement depuis votre navigateur.',
                    'يتصل بـ http://localhost/naftal-api/api.php مباشرة من متصفحك.'
                  )}
                </div>
              </button>
            </div>
          </div>

          {config.mode === 'php_bridge' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="db-bridge-url" className="font-label text-[12px] font-semibold">
                  {pick('URL du pont PHP local (htdocs)', 'رابط جسر PHP المحلي (htdocs)')}
                </label>
                <input
                  id="db-bridge-url"
                  type="url"
                  inputMode="url"
                  dir="ltr"
                  value={config.phpBridgeUrl}
                  onChange={(e) => {
                    const val = sanitizeByRule('localBridgeUrl', e.target.value);
                    setConfig((prev) => ({ ...prev, phpBridgeUrl: val }));
                    setDbFieldErrors((prev) => ({
                      ...prev,
                      phpBridgeUrl: validateField('localBridgeUrl', val, {
                        label: pick('URL du pont PHP', 'رابط جسر PHP'),
                        lang,
                      }).error,
                    }));
                  }}
                  onBlur={() => setDbTouched((p) => ({ ...p, phpBridgeUrl: true }))}
                  placeholder="http://localhost/naftal-api/api.php"
                  className={getValidationInputClass(
                    'rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono',
                    Boolean(dbTouched.phpBridgeUrl && dbFieldErrors.phpBridgeUrl),
                    Boolean(dbTouched.phpBridgeUrl && !dbFieldErrors.phpBridgeUrl && config.phpBridgeUrl)
                  )}
                />
                <FieldFeedback error={dbTouched.phpBridgeUrl ? dbFieldErrors.phpBridgeUrl : null} />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="db-bridge-token" className="font-label text-[12px] font-semibold">
                  {pick(
                    'Jeton pont XAMPP (requis — NAFTAL_BRIDGE_TOKEN côté Apache)',
                    'رمز أمان جسر XAMPP (مطلوب — متغير NAFTAL_BRIDGE_TOKEN على خادم Apache)'
                  )}
                </label>
                <input
                  id="db-bridge-token"
                  type="password"
                  dir="ltr"
                  value={bridgeToken}
                  onChange={(e) => setBridgeToken(e.target.value)}
                  placeholder={pick(
                    'Saisissez la valeur de NAFTAL_BRIDGE_TOKEN',
                    'أدخل قيمة NAFTAL_BRIDGE_TOKEN'
                  )}
                  className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px] font-mono"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label htmlFor="db-host" className="font-label text-[12px] font-semibold">
                {pick('Hôte MySQL (Localhost)', 'مضيف MySQL (Localhost)')}
              </label>
              <select
                id="db-host"
                value={config.host}
                onChange={(e) => setConfig((prev) => ({ ...prev, host: e.target.value }))}
                className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              >
                <option value="127.0.0.1">{pick('127.0.0.1 (IPv4 recommandé)', '127.0.0.1 (IPv4 مستحسن)')}</option>
                <option value="localhost">{pick('localhost (Socket / Loopback)', 'localhost (مقبس محلي)')}</option>
                <option value="::1">{pick('::1 (IPv6 Loopback)', '::1 (IPv6 محلي)')}</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="db-port" className="font-label text-[12px] font-semibold">
                {pick('Port', 'المنفذ')}
              </label>
              <select
                id="db-port"
                value={config.port}
                onChange={(e) => setConfig((prev) => ({ ...prev, port: Number(e.target.value) }))}
                className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono tabular-nums"
              >
                <option value={3306}>{pick('3306 (Défaut)', '3306 (افتراضي)')}</option>
                <option value={3307}>{pick('3307 (Alt 1)', '3307 (بديل 1)')}</option>
                <option value={3308}>{pick('3308 (Alt 2)', '3308 (بديل 2)')}</option>
                <option value={3309}>{pick('3309 (Alt 3)', '3309 (بديل 3)')}</option>
                <option value={33060}>33060 (X Protocol)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="db-name" className="font-label text-[12px] font-semibold">
                {pick('Base de données cible', 'قاعدة البيانات المستهدفة')}
              </label>
              <input
                id="db-name"
                type="text"
                dir="ltr"
                value={config.database}
                onChange={(e) => {
                  const val = sanitizeByRule('dbIdentifier', e.target.value);
                  setConfig((prev) => ({ ...prev, database: val }));
                  setDbFieldErrors((prev) => ({
                    ...prev,
                    database: validateField('dbIdentifier', val, {
                      label: pick('Base de données', 'قاعدة البيانات'),
                      lang,
                    }).error,
                  }));
                }}
                onBlur={() => setDbTouched((p) => ({ ...p, database: true }))}
                placeholder="naftal_service"
                maxLength={64}
                className={getValidationInputClass(
                  'rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono',
                  Boolean(dbTouched.database && dbFieldErrors.database),
                  Boolean(dbTouched.database && !dbFieldErrors.database && config.database)
                )}
              />
              <FieldFeedback error={dbTouched.database ? dbFieldErrors.database : null} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="db-user" className="font-label text-[12px] font-semibold">
                {pick('Utilisateur MySQL', 'مستخدم MySQL')}
              </label>
              <input
                id="db-user"
                type="text"
                dir="ltr"
                value={config.username}
                onChange={(e) => {
                  const val = sanitizeByRule('dbUsername', e.target.value);
                  setConfig((prev) => ({ ...prev, username: val }));
                  setDbFieldErrors((prev) => ({
                    ...prev,
                    username: validateField('dbUsername', val, {
                      label: pick('Utilisateur MySQL', 'مستخدم MySQL'),
                      lang,
                    }).error,
                  }));
                }}
                onBlur={() => setDbTouched((p) => ({ ...p, username: true }))}
                placeholder="root"
                maxLength={64}
                className={getValidationInputClass(
                  'rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono',
                  Boolean(dbTouched.username && dbFieldErrors.username),
                  Boolean(dbTouched.username && !dbFieldErrors.username && config.username)
                )}
              />
              <FieldFeedback error={dbTouched.username ? dbFieldErrors.username : null} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label htmlFor="db-pass" className="font-label text-[12px] font-semibold">
                {pick(
                  'Mot de passe MySQL (vide par défaut sous XAMPP)',
                  'كلمة مرور MySQL (فارغة افتراضياً في XAMPP)'
                )}
              </label>
              <div className="flex gap-2">
                <input
                  id="db-pass"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={pick(
                    'Laisser vide pour root XAMPP standard',
                    'اتركه فارغاً لحساب root القياسي'
                  )}
                  className="min-w-0 flex-1 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="px-3 rounded border border-light-outline-variant text-[12px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer"
                >
                  {showPassword ? pick('Masquer', 'إخفاء') : pick('Afficher', 'إظهار')}
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="db-charset" className="font-label text-[12px] font-semibold">
                {pick('Encodage', 'الترميز')}
              </label>
              <select
                id="db-charset"
                value={config.charset}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    charset: e.target.value as DatabaseConfig['charset'],
                  }))
                }
                className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              >
                <option value="utf8mb4">utf8mb4</option>
                <option value="utf8">utf8</option>
                <option value="latin1">latin1</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="db-timeout" className="font-label text-[12px] font-semibold">
              {pick(
                `Délai d'expiration (Timeout : ${config.timeoutMs} ms)`,
                `مهلة انتهاء الاتصال (${config.timeoutMs} مللي ثانية)`
              )}
            </label>
            <input
              id="db-timeout"
              type="range"
              min={500}
              max={5000}
              step={250}
              value={config.timeoutMs}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, timeoutMs: Number(e.target.value) }))
              }
              className="accent-brand-navy cursor-pointer"
            />
          </div>

          <p className="text-[11px] text-light-on-surface-variant">
            {pick(
              "Sécurité : le mot de passe reste uniquement en mémoire pour le test et n'est jamais enregistré dans le navigateur.",
              'الأمان: تبقى كلمة المرور في الذاكرة المؤقتة للاختبار فقط ولا يتم حفظها أبداً في المتصفح.'
            )}
          </p>

          <div className="pt-2 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
              >
                {t('save')}
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3 py-2 rounded border border-light-outline-variant text-[12px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer"
              >
                {pick('Réinitialiser', 'إعادة الضبط')}
              </button>
            </div>
            <button
              type="submit"
              disabled={testing}
              className="px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold inline-flex items-center gap-2 hover:brightness-95 disabled:opacity-60 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {testing ? 'hourglass_top' : 'cable'}
              </span>
              <span>
                {testing
                  ? pick('Test en cours...', 'جارٍ الاختبار...')
                  : pick('Tester la connexion', 'اختبار الاتصال')}
              </span>
            </button>
          </div>
        </form>

        {/* Live Diagnostics Column */}
        <div className="xl:col-span-6 min-w-0 flex flex-col gap-6">
          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick('Diagnostic de connexion', 'تشخيص الاتصال')}
              </h2>
              {testResult ? (
                <span
                  className={`px-3 py-1 rounded border font-label text-[12px] font-semibold ${
                    testResult.ok
                      ? 'bg-success text-light-on-primary border-success'
                      : 'bg-light-error-container text-light-on-error-container border-light-error/30'
                  }`}
                >
                  {testResult.ok
                    ? pick('Connecté', 'متصل')
                    : pick('Échec de connexion', 'فشل الاتصال')}
                </span>
              ) : (
                <span className="px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-label text-[12px] font-semibold">
                  {pick('En attente de test', 'في انتظار الاختبار')}
                </span>
              )}
            </div>

            {!testResult ? (
              <div className="p-5 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-[13px] text-light-on-surface-variant leading-relaxed">
                {lang === 'ar' ? (
                  <>
                    انقر على <strong className="text-brand-navy">اختبار الاتصال</strong> للتحقق من
                    استجابة خادم MySQL/MariaDB في XAMPP على{' '}
                    <span className="font-mono text-brand-navy" dir="ltr">
                      {config.host}:{config.port}
                    </span>{' '}
                    ومن وجود الجداول الـ 13 الخاصة بالمخطط{' '}
                    <span className="font-mono" dir="ltr">{safeDb}</span>.
                  </>
                ) : (
                  <>
                    Cliquez sur <strong className="text-brand-navy">Tester la connexion</strong> pour
                    vérifier si votre serveur MySQL/MariaDB XAMPP répond sur{' '}
                    <span className="font-mono text-brand-navy" dir="ltr">
                      {config.host}:{config.port}
                    </span>{' '}
                    et si les 13 tables du schéma <span className="font-mono" dir="ltr">{safeDb}</span> sont bien
                    importées.
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
                    <div className="text-[11px] font-label text-light-on-surface-variant">
                      {pick('Latence', 'زمن الاستجابة')}
                    </div>
                    <div className="font-mono text-[16px] font-bold text-brand-navy tabular-nums mt-0.5" dir="ltr">
                      {testResult.latencyMs} ms
                    </div>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
                    <div className="text-[11px] font-label text-light-on-surface-variant">
                      {pick('Serveur MySQL', 'خادم MySQL')}
                    </div>
                    <div className="font-mono text-[13px] font-bold text-brand-navy truncate mt-1" dir="ltr">
                      {testResult.serverVersion || '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
                    <div className="text-[11px] font-label text-light-on-surface-variant">
                      {pick('Tables trouvées', 'الجداول المكتشفة')}
                    </div>
                    <div className="font-mono text-[16px] font-bold text-brand-navy tabular-nums mt-0.5" dir="ltr">
                      {testResult.ok
                        ? `${testResult.tablesFound ?? 0}/${testResult.expectedTablesCount ?? 13}`
                        : '—'}
                    </div>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-lg border text-[13px] leading-relaxed ${
                    testResult.ok
                      ? 'bg-light-surface-container-low border-success/40 text-light-on-surface'
                      : 'bg-light-error-container border-light-error/30 text-light-on-error-container'
                  }`}
                >
                  <div className="font-semibold">{testResult.message}</div>
                  {testResult.hint && <div className="mt-1 text-[12px] opacity-90">{testResult.hint}</div>}
                </div>

                {testResult.tables && testResult.tables.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {testResult.tables.map((tItem) => (
                      <div
                        key={tItem.name}
                        className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2 text-[12px]"
                      >
                        <span className="font-mono font-semibold text-brand-navy truncate" dir="ltr">
                          {tItem.name}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold shrink-0 ${
                            tItem.exists ? 'text-success' : 'text-light-error'
                          }`}
                        >
                          {tItem.exists
                            ? `${tItem.rows} ${pick('lig.', 'صف')}`
                            : pick('Absente', 'مفقود')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Code snippets for XAMPP */}
          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
                {pick('Fichiers de connexion XAMPP générés', 'ملفات اتصال XAMPP المولّدة')}
              </h2>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(activeSnippet).catch(() => {});
                  showToast(pick('Code copié dans le presse-papiers.', 'تم نسخ الشفرة إلى الحافظة.'));
                }}
                className="px-3 py-1 rounded border border-brand-navy text-brand-navy font-label text-[11px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer"
              >
                {pick('Copier le code', 'نسخ الشفرة')}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['php_bridge', pick('test-db.php (Pont Apache)', 'test-db.php (جسر Apache)')],
                  ['pdo_config', pick('config_db.php (PDO)', 'config_db.php (PDO)')],
                  ['env', '.env (Node.js)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSnippetTab(id)}
                  className={`px-3 py-1 rounded text-[11px] font-label font-semibold border cursor-pointer ${
                    snippetTab === id
                      ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <pre
              dir="ltr"
              className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant text-[11px] font-mono overflow-x-auto max-h-56 text-light-on-surface text-left"
            >
              <code>{activeSnippet}</code>
            </pre>
          </section>
        </div>
      </div>

      {/* Recent Test History */}
      {history.length > 0 && (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-3">
          <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
            {pick('Historique récent des tests de connexion', 'سجل اختبارات الاتصال الأخيرة')}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-start border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-3 py-2 font-label text-[12px] font-semibold">
                    {pick('Heure', 'الوقت')}
                  </th>
                  <th scope="col" className="px-3 py-2 font-label text-[12px] font-semibold">
                    {pick('Mode', 'الوضع')}
                  </th>
                  <th scope="col" className="px-3 py-2 font-label text-[12px] font-semibold">
                    {pick('Résultat', 'النتيجة')}
                  </th>
                  <th scope="col" className="px-3 py-2 font-label text-[12px] font-semibold text-end">
                    {pick('Latence', 'زمن الاستجابة')}
                  </th>
                  <th scope="col" className="px-3 py-2 font-label text-[12px] font-semibold">
                    {pick('Détail', 'التفاصيل')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-[12px]">
                {history.map((item, idx) => (
                  <tr key={`${item.testedAt}-${idx}`}>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">
                      <span dir="ltr">{item.testedAt}</span>
                    </td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">
                      {item.mode === 'node_mysql'
                        ? 'Node mysql2'
                        : pick('Pont PHP', 'جسر PHP')}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`font-label font-semibold ${
                          item.ok ? 'text-success' : 'text-light-error'
                        }`}
                      >
                        {item.ok ? pick('Succès', 'نجاح') : pick('Échec', 'فشل')}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-end tabular-nums whitespace-nowrap">
                      <span dir="ltr">{item.latencyMs} ms</span>
                    </td>
                    <td className="px-3 py-2 text-light-on-surface-variant">{item.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <ConfirmDialog
        open={confirmSyncOp !== null}
        tone="warning"
        title={
          confirmSyncOp === 'push'
            ? pick('Confirmer l’envoi vers MySQL (Push)', 'تأكيد الإرسال نحو MySQL (Push)')
            : pick('Confirmer le chargement depuis MySQL (Pull)', 'تأكيد التحميل من MySQL (Pull)')
        }
        description={
          confirmSyncOp === 'push'
            ? pick(
                `Cette opération va synchroniser et remplacer les tables de la base « ${safeDb} » avec les données actuelles du navigateur.`,
                `ستقوم هذه العملية بمزامنة واستبدال جداول قاعدة البيانات « ${safeDb} » بالبيانات الحالية في المتصفح.`
              )
            : pick(
                `Cette opération va remplacer les données locales du portail par celles stockées dans la base MySQL « ${safeDb} ».`,
                `ستقوم هذه العملية باستبدال البيانات المحلية للبوابة بالبيانات المحفوظة في قاعدة MySQL « ${safeDb} ».`
              )
        }
        confirmLabel={
          confirmSyncOp === 'push'
            ? pick('Envoyer vers MySQL', 'إرسال نحو MySQL')
            : pick('Charger depuis MySQL', 'تحميل من MySQL')
        }
        onCancel={() => setConfirmSyncOp(null)}
        onConfirm={() => {
          const op = confirmSyncOp;
          setConfirmSyncOp(null);
          if (op) void handlePhase3Sync(op);
        }}
      />
    </AppShell>
  );
};
