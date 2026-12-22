<?php
declare(strict_types=1);

function render_header(string $title, string $activePage = ''): void
{
    if (!headers_sent()) {
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: strict-origin-when-cross-origin');
    }
    $u = current_user();
    $cartQty = cart_count();
    $flash = pop_flash();
    $isStaff = is_staff_role($u);
    $isAdmin = $u !== null && ($u['role'] ?? '') === 'Administrateur';
    $isDriver = is_driver_role($u);
    $isClient = is_client_role($u);
    $showCart = !$isDriver;
    $showNetwork = ($u === null) || $isStaff;
    ?>
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($title) ?> — NAFTAL SERVICE</title>
  <link rel="icon" type="image/jpeg" href="assets/images/naftal-logo.jpg">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <link href="assets/css/style.css" rel="stylesheet">
</head>
<body class="bg-light d-flex flex-column min-vh-100">
  <nav class="navbar navbar-expand-lg navbar-dark bg-naftal-navy sticky-top shadow-sm no-print">
    <div class="container">
      <a class="navbar-brand d-flex align-items-center gap-2 fw-bold text-truncate" href="index.php">
        <img src="assets/images/naftal-logo.jpg" alt="NAFTAL" width="38" height="38" class="rounded-circle bg-white object-fit-cover border border-warning flex-shrink-0">
        <span>NAFTAL <span class="text-naftal-gold">SERVICE</span></span>
      </a>
      <div class="d-flex align-items-center gap-2 ms-auto d-lg-none">
        <?php if ($showCart): ?>
          <a href="panier.php" class="btn btn-outline-light btn-sm text-nowrap" aria-label="Panier">
            <i class="bi bi-cart3"></i> (<?= $cartQty ?>)
          </a>
        <?php endif; ?>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-label="Menu">
          <span class="navbar-toggler-icon"></span>
        </button>
      </div>
      <div class="collapse navbar-collapse" id="mainNav">
        <ul class="navbar-nav me-auto mb-2 mb-lg-0">
          <li class="nav-item"><a class="nav-link <?= $activePage === 'index' ? 'active text-naftal-gold fw-semibold' : '' ?>" <?= $activePage === 'index' ? 'aria-current="page"' : '' ?> href="index.php">Accueil</a></li>
          <?php if (!$isDriver): ?>
            <li class="nav-item"><a class="nav-link <?= $activePage === 'catalogue' ? 'active text-naftal-gold fw-semibold' : '' ?>" <?= $activePage === 'catalogue' ? 'aria-current="page"' : '' ?> href="catalogue.php">Catalogue</a></li>
          <?php endif; ?>
          <?php if ($showNetwork): ?>
            <li class="nav-item"><a class="nav-link <?= $activePage === 'localites' ? 'active text-naftal-gold fw-semibold' : '' ?>" <?= $activePage === 'localites' ? 'aria-current="page"' : '' ?> href="localites.php">Localités</a></li>
            <li class="nav-item"><a class="nav-link <?= $activePage === 'depots' ? 'active text-naftal-gold fw-semibold' : '' ?>" <?= $activePage === 'depots' ? 'aria-current="page"' : '' ?> href="depots.php">Stations S/S</a></li>
          <?php endif; ?>
          <?php if (!$isDriver): ?>
            <li class="nav-item"><a class="nav-link <?= $activePage === 'suivi' ? 'active text-naftal-gold fw-semibold' : '' ?>" <?= $activePage === 'suivi' ? 'aria-current="page"' : '' ?> href="suivi.php">Suivi</a></li>
          <?php endif; ?>
          <?php if ($u !== null): ?>
            <li class="nav-item"><a class="nav-link <?= $activePage === 'dashboard' ? 'active text-naftal-gold fw-semibold' : '' ?>" <?= $activePage === 'dashboard' ? 'aria-current="page"' : '' ?> href="dashboard.php">Mon espace</a></li>
            <li class="nav-item dropdown">
              <a class="nav-link dropdown-toggle <?= in_array($activePage, ['commandes','paiements','livraisons','avis','reclamations','stocks','fournisseurs','rapports','journal','notifications','profil','utilisateurs'], true) ? 'active text-naftal-gold fw-semibold' : '' ?>" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                Modules
              </a>
              <ul class="dropdown-menu">
                <?php if ($isDriver): ?>
                  <li><a class="dropdown-item" href="livraisons.php"><i class="bi bi-truck me-2"></i>Mes tournées &amp; Bons de livraison</a></li>
                  <li><a class="dropdown-item" href="notifications.php"><i class="bi bi-bell me-2"></i>Notifications</a></li>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item" href="profil.php"><i class="bi bi-person-circle me-2"></i>Mon profil</a></li>
                <?php else: ?>
                  <li><a class="dropdown-item" href="commandes.php"><i class="bi bi-receipt me-2"></i><?= $isClient ? 'Mes commandes &amp; Factures QR' : 'Commandes &amp; Factures QR' ?></a></li>
                  <li><a class="dropdown-item" href="paiements.php"><i class="bi bi-credit-card me-2"></i><?= $isClient ? 'Mes paiements' : 'Paiements' ?></a></li>
                  <li><a class="dropdown-item" href="avis.php"><i class="bi bi-star me-2"></i>Avis &amp; Évaluations</a></li>
                  <li><a class="dropdown-item" href="reclamations.php"><i class="bi bi-chat-left-text me-2"></i><?= $isClient ? 'Mes réclamations' : 'Réclamations' ?></a></li>
                  <li><a class="dropdown-item" href="notifications.php"><i class="bi bi-bell me-2"></i>Notifications</a></li>
                  <?php if ($isStaff): ?>
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" href="livraisons.php"><i class="bi bi-truck me-2"></i>Livraisons &amp; Planning</a></li>
                    <li><a class="dropdown-item" href="stocks.php"><i class="bi bi-box-seam me-2"></i>Stocks CDS 2278</a></li>
                    <li><a class="dropdown-item" href="fournisseurs.php"><i class="bi bi-building me-2"></i>Fournisseurs</a></li>
                    <li><a class="dropdown-item" href="rapports.php"><i class="bi bi-bar-chart-line me-2"></i>Rapports Ventes &amp; Paiements</a></li>
                  <?php endif; ?>
                  <?php if ($isAdmin): ?>
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" href="journal.php"><i class="bi bi-clock-history me-2"></i>Journal d’audit</a></li>
                    <li><a class="dropdown-item" href="utilisateurs.php"><i class="bi bi-people me-2"></i>Comptes &amp; Rôles</a></li>
                  <?php endif; ?>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item" href="profil.php"><i class="bi bi-person-circle me-2"></i>Mon profil</a></li>
                <?php endif; ?>
              </ul>
            </li>
          <?php endif; ?>
        </ul>
        <div class="d-flex flex-wrap align-items-center gap-2 pt-2 pt-lg-0">
          <?php if ($showCart): ?>
            <a href="panier.php" class="btn btn-outline-light btn-sm d-none d-lg-inline-flex align-items-center">
              <i class="bi bi-cart3 me-1"></i>Panier (<span id="nav-cart-count"><?= $cartQty ?></span>)
            </a>
          <?php endif; ?>
          <?php if ($u !== null): ?>
            <a href="profil.php" class="badge bg-naftal-gold text-dark text-decoration-none"><?= e($u['code']) ?> · <?= e($u['profil_type']) ?></a>
            <a href="logout.php" class="btn btn-outline-warning btn-sm" title="Déconnexion"><i class="bi bi-box-arrow-right me-1 d-lg-none"></i><i class="bi bi-box-arrow-right d-none d-lg-inline"></i><span class="d-lg-none">Déconnexion</span></a>
          <?php else: ?>
            <a href="connexion.php" class="btn btn-naftal-gold btn-sm fw-semibold w-100 w-lg-auto">Connexion</a>
          <?php endif; ?>
        </div>
      </div>
    </div>
  </nav>

  <?php if ($flash !== null): ?>
    <div class="container mt-3 no-print">
      <div class="alert alert-<?= e($flash['type']) ?> alert-dismissible fade show" role="alert">
        <?= e($flash['message']) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fermer"></button>
      </div>
    </div>
  <?php endif; ?>

  <main class="container py-4 flex-grow-1">
    <?php
}

function render_footer(): void
{
    ?>
  </main>
  <footer class="bg-white border-top py-3 mt-auto no-print">
    <div class="container d-flex flex-column flex-md-row justify-content-between align-items-center text-center text-md-start gap-2 small text-muted">
      <span>NAFTAL SERVICE · Annexe commerciale Mostaganem (CDS 2278) · PHP 8.2 &amp; Bootstrap 5</span>
      <a href="setup.php" class="text-decoration-none fw-semibold text-naftal-navy">Assistant BDD XAMPP</a>
    </div>
  </footer>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="assets/js/app.js"></script>
</body>
</html>
    <?php
}
