<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = require_login();
$pdo = getDbConnection();
ensure_security_columns($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'mark_read') {
    verify_csrf();
    $_SESSION['notifs_read_at'] = time();
    set_flash('success', 'Toutes les notifications ont été marquées comme lues.');
    header('Location: notifications.php');
    exit;
}

$items = [];
if (is_driver_role($u)) {
    $allDeliveries = $pdo->query('SELECT * FROM deliveries ORDER BY id DESC')->fetchAll();
    foreach ($allDeliveries as $d) {
        if (!driver_matches_delivery($d, $u)) {
            continue;
        }
        $st = (string)($d['statut'] ?? 'en_route');
        $items[] = [
            'titre' => 'Tournée ' . $d['order_id'] . ' — ' . ($st === 'livree' ? 'Livrée' : ($st === 'echec' ? 'Échec' : 'En route')),
            'msg' => $d['client'] . ' · ' . $d['adresse'] . (!empty($d['echec_motif']) ? ' — Motif : ' . $d['echec_motif'] : ''),
            'date' => (string)$d['date_prevue'],
            'link' => 'livraisons.php',
        ];
    }
} elseif (is_client_role($u)) {
    $allOrders = $pdo->query('SELECT id, date_cmd, statut, total, motif_refus, client, client_code FROM orders ORDER BY id DESC LIMIT 40')->fetchAll();
    foreach ($allOrders as $o) {
        if (!client_matches_record($o, $u)) {
            continue;
        }
        $items[] = [
            'titre' => 'Commande ' . $o['id'] . ' — ' . strtoupper((string)$o['statut']),
            'msg' => $o['statut'] === 'refusee' && !empty($o['motif_refus'])
                ? 'Motif : ' . $o['motif_refus']
                : 'Montant TTC : ' . fmt_da($o['total']),
            'date' => $o['date_cmd'],
            'link' => 'suivi.php?id=' . urlencode((string)$o['id']),
        ];
        if (count($items) >= 10) {
            break;
        }
    }
    $allClaims = $pdo->query('SELECT id, date_rec, objet, statut, reponse, client, client_code FROM claims ORDER BY id DESC LIMIT 20')->fetchAll();
    foreach ($allClaims as $c) {
        if (!client_matches_record($c, $u)) {
            continue;
        }
        $items[] = [
            'titre' => 'Réclamation ' . $c['id'] . ' — ' . $c['objet'],
            'msg' => !empty($c['reponse']) ? 'Réponse : ' . $c['reponse'] : 'Statut : ' . $c['statut'],
            'date' => $c['date_rec'],
            'link' => 'reclamations.php',
        ];
    }
} else {
    foreach ($pdo->query('SELECT nom, ref, stock FROM products WHERE stock < 20 ORDER BY stock ASC LIMIT 8')->fetchAll() as $p) {
        $items[] = [
            'titre' => 'Alerte stock bas — ' . $p['nom'],
            'msg' => 'Référence ' . $p['ref'] . ' : seulement ' . (int)$p['stock'] . ' unité(s) restante(s).',
            'date' => date('d/m/Y'),
            'link' => 'stocks.php',
        ];
    }
    foreach ($pdo->query("SELECT id, client, date_cmd, total FROM orders WHERE statut = 'en_attente' ORDER BY id DESC LIMIT 8")->fetchAll() as $po) {
        $items[] = [
            'titre' => 'Commande en attente — ' . $po['id'],
            'msg' => $po['client'] . ' · ' . fmt_da($po['total']),
            'date' => $po['date_cmd'],
            'link' => 'commandes.php',
        ];
    }
    if (($u['role'] ?? '') === 'Administrateur') {
        foreach ($pdo->query('SELECT date_op, action, cible, details FROM audit_logs ORDER BY id DESC LIMIT 12')->fetchAll() as $lg) {
            $items[] = [
                'titre' => $lg['action'] . ' — ' . $lg['cible'],
                'msg' => $lg['details'],
                'date' => $lg['date_op'],
                'link' => 'journal.php',
            ];
        }
    }
}

$markedRead = !empty($_SESSION['notifs_read_at']);

require_once __DIR__ . '/includes/layout.php';
render_header('Notifications', 'notifications');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Notifications &amp; Alertes</h1>
    <p class="small text-muted mb-0">Suivi des commandes, seuils critiques de stock et réponses aux réclamations.</p>
  </div>
  <form method="post">
    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
    <input type="hidden" name="action" value="mark_read">
    <button type="submit" class="btn btn-outline-primary btn-sm">Tout marquer comme lu</button>
  </form>
</div>

<div class="d-flex flex-column gap-3">
  <?php if (empty($items)): ?>
    <div class="alert alert-light border">Aucune notification pour ce compte.</div>
  <?php else: ?>
    <?php foreach ($items as $it): ?>
      <div class="card p-3 shadow-sm <?= $markedRead ? '' : 'border-warning' ?>">
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
          <div>
            <h2 class="h6 fw-bold text-naftal-navy mb-1"><?= e($it['titre']) ?></h2>
            <p class="small mb-1"><?= e($it['msg']) ?></p>
            <small class="text-muted font-monospace"><?= e($it['date']) ?></small>
          </div>
          <a href="<?= e($it['link']) ?>" class="btn btn-sm btn-outline-primary text-nowrap">Consulter</a>
        </div>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>

<?php render_footer(); ?>
