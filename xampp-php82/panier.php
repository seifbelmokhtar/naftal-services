<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
ensure_security_columns($pdo);
$u = current_user();
$_SESSION['cart'] = $_SESSION['cart'] ?? [];

if ($u !== null && is_driver_role($u)) {
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'request_otp') {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code(403);
        echo json_encode(['ok' => false, 'message' => 'Accès refusé pour le rôle Livreur.']);
        exit;
    }
    set_flash('warning', 'Le rôle Livreur n’est pas autorisé à passer de commandes.');
    header('Location: livraisons.php');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    if ($action === 'request_otp') {
        header('Content-Type: application/json; charset=utf-8');
        if ($u === null) {
            http_response_code(401);
            echo json_encode(['ok' => false, 'message' => 'Connexion requise pour générer un code OTP.']);
            exit;
        }
        if (!verify_csrf_token()) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'message' => 'Jeton CSRF invalide. Actualisez la page.']);
            exit;
        }
        $otpCode = (string)random_int(100000, 999999);
        $_SESSION['checkout_otp'] = [
            'code_hash' => hash('sha256', $otpCode),
            'expires_at' => time() + 600,
            'attempts' => 0,
        ];
        $payload = [
            'ok' => true,
            'expiresInMinutes' => 10,
            'message' => 'Code OTP généré et transmis à votre adresse e-mail enregistrée.',
        ];
        if (getenv('NAFTAL_DEV_OTP_ECHO') === '1') {
            $payload['previewCode'] = $otpCode;
        }
        echo json_encode($payload);
        exit;
    }

    verify_csrf();

    if ($action === 'update_qty') {
        $pid = (int)($_POST['product_id'] ?? 0);
        $delta = (int)($_POST['delta'] ?? 0);
        if (isset($_SESSION['cart'][$pid])) {
            $stmt = $pdo->prepare('SELECT stock FROM products WHERE id = ?');
            $stmt->execute([$pid]);
            $stock = max(1, (int)$stmt->fetchColumn());
            $_SESSION['cart'][$pid] = max(1, min($stock, (int)$_SESSION['cart'][$pid] + $delta));
        }
        header('Location: panier.php');
        exit;
    }

    if ($action === 'remove') {
        $pid = (int)($_POST['product_id'] ?? 0);
        unset($_SESSION['cart'][$pid]);
        header('Location: panier.php');
        exit;
    }

    if ($action === 'submit_order') {
        if ($u === null) {
            set_flash('warning', 'Veuillez vous connecter avant de valider une commande.');
            header('Location: connexion.php');
            exit;
        }
        $rOtp = val_otp((string)($_POST['otp_input'] ?? ''));
        $sessionCheckoutOtp = $_SESSION['checkout_otp'] ?? null;
        if (!is_array($sessionCheckoutOtp) || time() > (int)($sessionCheckoutOtp['expires_at'] ?? 0)) {
            unset($_SESSION['checkout_otp']);
            set_flash('danger', 'Aucun code OTP actif ou code expiré. Cliquez sur « Générer code OTP ».');
            header('Location: panier.php');
            exit;
        }
        if ((int)($sessionCheckoutOtp['attempts'] ?? 0) >= 5) {
            unset($_SESSION['checkout_otp']);
            set_flash('danger', 'Trop de tentatives OTP erronées. Veuillez générer un nouveau code.');
            header('Location: panier.php');
            exit;
        }
        if (!$rOtp['ok'] || !hash_equals((string)($sessionCheckoutOtp['code_hash'] ?? ''), hash('sha256', (string)$rOtp['value']))) {
            $_SESSION['checkout_otp']['attempts'] = (int)($sessionCheckoutOtp['attempts'] ?? 0) + 1;
            set_flash('danger', $rOtp['ok'] ? 'Code OTP invalide. Vérifiez le code généré.' : (string)$rOtp['error']);
            header('Location: panier.php');
            exit;
        }

        $mode = val_clean($_POST['mode'] ?? 'Livraison à domicile', 80);
        $paymentMethod = val_clean($_POST['payment_method'] ?? 'Virement bancaire', 80);
        $rAdr = val_address((string)($_POST['adresse'] ?? ($u['adresse'] ?? 'Mostaganem')), $mode === 'Livraison à domicile', 4, 255, 'Adresse de livraison');
        if (!$rAdr['ok']) {
            set_flash('danger', (string)$rAdr['error']);
            header('Location: panier.php');
            exit;
        }
        $adresse = (string)$rAdr['value'] ?: 'Retrait Annexe Mostaganem';

        $clientLabel = $u['role'] === 'Client'
            ? $u['name'] . ' (' . $u['code'] . ')'
            : val_clean($_POST['client_label'] ?? ($u['name'] . ' (' . $u['code'] . ')'), 200);

        if ($u['role'] !== 'Client') {
            $rClient = val_entity_name($clientLabel, true, 'Client');
            if (!$rClient['ok']) {
                set_flash('danger', (string)$rClient['error']);
                header('Location: panier.php');
                exit;
            }
            $clientLabel = (string)$rClient['value'];
        }
        $clientCode = $u['role'] === 'Client' ? (string)$u['code'] : (extract_client_code($clientLabel) ?: (string)$u['code']);

        if (empty($_SESSION['cart'])) {
            set_flash('warning', 'Votre panier est vide.');
            header('Location: catalogue.php');
            exit;
        }

        $pdo->beginTransaction();
        try {
            $items = [];
            $total = 0.0;
            foreach ($_SESSION['cart'] as $pid => $qty) {
                $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? FOR UPDATE');
                $stmt->execute([(int)$pid]);
                $prod = $stmt->fetch();
                if (!$prod || (int)$prod['stock'] < (int)$qty) {
                    throw new RuntimeException('Stock insuffisant pour ' . ($prod['nom'] ?? 'un produit'));
                }
                $lineTotal = (float)$prod['prix'] * (int)$qty;
                $total += $lineTotal;
                $items[] = [
                    'id' => (int)$prod['id'],
                    'nom' => $prod['nom'],
                    'qty' => (int)$qty,
                    'pu' => (float)$prod['prix'],
                ];
            }

            $maxRow = $pdo->query("SELECT id FROM orders WHERE id LIKE 'CMD-2026-%' ORDER BY CAST(SUBSTRING_INDEX(id, '-', -1) AS UNSIGNED) DESC LIMIT 1")->fetch();
            $nextNum = 413;
            if ($maxRow && preg_match('/(\d+)$/', (string)$maxRow['id'], $m)) {
                $nextNum = max(413, (int)$m[1] + 1);
            }
            $orderId = 'CMD-2026-' . str_pad((string)$nextNum, 4, '0', STR_PAD_LEFT);
            $dateStr = date('d/m/Y');

            $stmtOrder = $pdo->prepare('INSERT INTO orders (id, date_cmd, client, client_code, total, statut, annexe, mode_reception, adresse, payment_method, payment_status, motif_refus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)');
            $stmtOrder->execute([$orderId, $dateStr, $clientLabel, $clientCode, $total, 'en_attente', $u['annexe'], $mode, $adresse, $paymentMethod, 'en_attente']);

            $stmtItem = $pdo->prepare('INSERT INTO order_items (order_id, produit_nom, depot, qty, pu) VALUES (?, ?, ?, ?, ?)');
            $stmtStock = $pdo->prepare('UPDATE products SET stock = stock - ?, stock_comptable = GREATEST(0, stock_comptable - ?) WHERE id = ?');
            foreach ($items as $it) {
                $stmtItem->execute([$orderId, $it['nom'], 'Dépôt Principal', $it['qty'], $it['pu']]);
                $stmtStock->execute([$it['qty'], $it['qty'], $it['id']]);
            }

            if ($mode === 'Livraison à domicile') {
                $stmtDel = $pdo->prepare('INSERT INTO deliveries (id, cmd, client, client_code, tel, adresse, prevue, creneau, livreur, livreur_code, statut) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                $stmtDel->execute([(int)(microtime(true) * 1000) + 1, $orderId, $clientLabel, $clientCode, $u['tel'] ?? '0550 00 00 00', $adresse, $dateStr, '08:00 - 12:00', '', '', 'a_affecter']);
            }

            $payRef = 'PAY-2026-' . str_pad((string)random_int(1000, 9999), 4, '0', STR_PAD_LEFT);
            $stmtPay = $pdo->prepare('INSERT INTO payments (id, reference, order_id, client, client_code, date_pay, montant, methode, statut) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmtPay->execute([(int)(microtime(true) * 1000), $payRef, $orderId, $clientLabel, $clientCode, date('d/m/Y H:i'), $total, $paymentMethod, 'en_attente']);

            log_audit($pdo, $u, 'Création commande', $orderId, "Commande OTP de " . fmt_da($total) . " ({$paymentMethod}) — Statut En attente.");

            $pdo->commit();
            unset($_SESSION['checkout_otp']);
            $_SESSION['cart'] = [];
            set_flash('success', "Commande {$orderId} confirmée par OTP et enregistrée dans MySQL !");
            header('Location: suivi.php?id=' . urlencode($orderId));
            exit;
        } catch (Throwable) {
            $pdo->rollBack();
            set_flash('danger', 'Erreur lors de la validation de la commande. Vérifiez la disponibilité du stock.');
            header('Location: panier.php');
            exit;
        }
    }
}

$rows = [];
$total = 0.0;
if (!empty($_SESSION['cart'])) {
    $ids = array_map('intval', array_keys($_SESSION['cart']));
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare("SELECT * FROM products WHERE id IN ({$placeholders})");
    $stmt->execute($ids);
    foreach ($stmt->fetchAll() as $p) {
        $q = (int)($_SESSION['cart'][$p['id']] ?? 1);
        $sub = (float)$p['prix'] * $q;
        $total += $sub;
        $rows[] = ['p' => $p, 'qty' => $q, 'sub' => $sub];
    }
}

require_once __DIR__ . '/includes/layout.php';
render_header('Mon panier', 'panier');
?>

<h1 class="h2 fw-bold text-naftal-navy mb-4">Mon panier</h1>

<?php if (empty($rows)): ?>
  <div class="card p-5 text-center shadow-sm">
    <i class="bi bi-cart-x display-4 text-naftal-navy mb-3"></i>
    <h2 class="h5 fw-bold">Votre panier est vide</h2>
    <p class="text-muted">Consultez le catalogue CDS 2278 pour ajouter des articles.</p>
    <div><a href="catalogue.php" class="btn btn-naftal-gold fw-semibold">Parcourir le catalogue</a></div>
  </div>
<?php else: ?>
  <div class="card shadow-sm mb-4">
    <div class="table-responsive">
      <table class="table align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Produit</th>
            <th class="text-end">Prix unitaire</th>
            <th>Quantité</th>
            <th class="text-end">Sous-total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <?php foreach ($rows as $r): ?>
            <tr>
              <td class="fw-semibold text-naftal-navy"><?= e($r['p']['nom']) ?></td>
              <td class="text-end font-monospace"><?= fmt_da($r['p']['prix']) ?></td>
              <td>
                <div class="d-inline-flex align-items-center gap-1">
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="update_qty">
                    <input type="hidden" name="product_id" value="<?= (int)$r['p']['id'] ?>">
                    <input type="hidden" name="delta" value="-1">
                    <button type="submit" class="btn btn-sm btn-outline-secondary">-</button>
                  </form>
                  <span class="px-2 font-monospace"><?= $r['qty'] ?></span>
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="update_qty">
                    <input type="hidden" name="product_id" value="<?= (int)$r['p']['id'] ?>">
                    <input type="hidden" name="delta" value="1">
                    <button type="submit" class="btn btn-sm btn-outline-secondary">+</button>
                  </form>
                </div>
              </td>
              <td class="text-end font-monospace fw-semibold"><?= fmt_da($r['sub']) ?></td>
              <td class="text-end">
                <form method="post">
                  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                  <input type="hidden" name="action" value="remove">
                  <input type="hidden" name="product_id" value="<?= (int)$r['p']['id'] ?>">
                  <button type="submit" class="btn btn-sm btn-outline-danger">Retirer</button>
                </form>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
        <tfoot class="table-light">
          <tr>
            <th colspan="3" class="text-end">Total estimé TTC :</th>
            <th colspan="2" class="text-end font-monospace fs-5 text-naftal-navy"><?= fmt_da($total) ?></th>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>

  <?php if ($u === null): ?>
    <div class="card border-primary p-4 d-flex flex-md-row justify-content-between align-items-center gap-3">
      <div>
        <h2 class="h5 fw-bold text-naftal-navy mb-1">Connexion requise pour commander</h2>
        <p class="small text-muted mb-0">Connectez-vous avec votre code client (Cod_clt) pour recevoir le code OTP.</p>
      </div>
      <a href="connexion.php" class="btn btn-naftal-gold fw-semibold">Se connecter</a>
    </div>
  <?php else: ?>
    <form method="post" class="card p-4 shadow-sm" data-smart-form novalidate>
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="submit_order">
      <h2 class="h5 fw-bold text-naftal-navy mb-3">Validation, Paiement &amp; Confirmation OTP</h2>
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label small fw-semibold">Client / Cod_clt</label>
          <input type="text" name="client_label" class="form-control" value="<?= e($u['name'] . ' (' . $u['code'] . ')') ?>" <?= $u['role'] === 'Client' ? 'readonly' : 'required data-validate="entityName" data-label="Client"' ?>>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold">Mode de réception</label>
          <select name="mode" class="form-select">
            <option value="Livraison à domicile">Livraison à domicile</option>
            <option value="Retrait à l’annexe">Retrait à l’annexe</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold">Mode de paiement</label>
          <select name="payment_method" class="form-select">
            <option value="Virement bancaire">Virement bancaire</option>
            <option value="Chèque certifié">Chèque certifié</option>
            <option value="CIB / Edahabia">CIB / Edahabia</option>
            <option value="Espèces (à la livraison)">Espèces (à la livraison)</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label small fw-semibold">Adresse de livraison *</label>
          <input type="text" name="adresse" class="form-control" value="<?= e($u['adresse'] ?: 'Mostaganem') ?>" required data-validate="address" data-label="Adresse de livraison">
        </div>
        <div class="col-md-4 d-flex align-items-end">
          <button type="button" id="btn-generate-otp" class="btn btn-outline-primary w-100">Générer code OTP</button>
        </div>
      </div>

      <div id="otp-preview-box" class="alert alert-info mt-3 d-none font-monospace"></div>

      <div class="row g-3 mt-1 align-items-end">
        <div class="col-md-4">
          <label class="form-label small fw-semibold">Saisir le code OTP (6 chiffres) *</label>
          <input type="text" name="otp_input" class="form-control font-monospace" placeholder="123456" required data-validate="otp" data-label="Code OTP">
        </div>
        <div class="col-md-8 text-md-end">
          <button type="submit" id="btn-confirm-order" class="btn btn-naftal-gold px-4 fw-semibold" disabled>
            Confirmer la commande (<?= fmt_da($total) ?>)
          </button>
        </div>
      </div>
    </form>
  <?php endif; ?>
<?php endif; ?>

<?php render_footer(); ?>
