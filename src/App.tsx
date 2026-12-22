import React, { Suspense, lazy } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Toast } from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';

const AccueilView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.AccueilView }))
);
const CatalogueView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.CatalogueView }))
);
const ConnexionView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.ConnexionView }))
);
const InscriptionView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.InscriptionView }))
);
const PanierView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.PanierView }))
);
const ProduitDetailView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.ProduitDetailView }))
);
const SuiviCommandesView = lazy(() =>
  import('./views/PublicViews').then((m) => ({ default: m.SuiviCommandesView }))
);

const DashboardView = lazy(() =>
  import('./views/DashboardAndOrdersViews').then((m) => ({ default: m.DashboardView }))
);
const CommandesView = lazy(() =>
  import('./views/DashboardAndOrdersViews').then((m) => ({ default: m.CommandesView }))
);
const CommandeDetailView = lazy(() =>
  import('./views/DashboardAndOrdersViews').then((m) => ({ default: m.CommandeDetailView }))
);
const FactureView = lazy(() =>
  import('./views/DashboardAndOrdersViews').then((m) => ({ default: m.FactureView }))
);

const LivraisonsView = lazy(() =>
  import('./views/OperationsViews').then((m) => ({ default: m.LivraisonsView }))
);
const StocksView = lazy(() =>
  import('./views/OperationsViews').then((m) => ({ default: m.StocksView }))
);
const ReclamationsView = lazy(() =>
  import('./views/OperationsViews').then((m) => ({ default: m.ReclamationsView }))
);
const NotificationsView = lazy(() =>
  import('./views/OperationsViews').then((m) => ({ default: m.NotificationsView }))
);

const AnnexesView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.AnnexesView }))
);
const CategoriesView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.CategoriesView }))
);
const ProduitFormView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.ProduitFormView }))
);
const ProfilView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.ProfilView }))
);
const RapportsView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.RapportsView }))
);
const RolesView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.RolesView }))
);
const UtilisateursView = lazy(() =>
  import('./views/AdminViews').then((m) => ({ default: m.UtilisateursView }))
);

const LocalitesView = lazy(() =>
  import('./views/DocumentsAndNetworkViews').then((m) => ({ default: m.LocalitesView }))
);
const DepotsNetworkView = lazy(() =>
  import('./views/DocumentsAndNetworkViews').then((m) => ({ default: m.DepotsNetworkView }))
);
const SchemaView = lazy(() =>
  import('./views/DocumentsAndNetworkViews').then((m) => ({ default: m.SchemaView }))
);

const DatabaseSettingsView = lazy(() =>
  import('./views/DatabaseSettingsView').then((m) => ({ default: m.DatabaseSettingsView }))
);

const PaiementsView = lazy(() =>
  import('./views/ExtendedViews').then((m) => ({ default: m.PaiementsView }))
);
const AvisView = lazy(() =>
  import('./views/ExtendedViews').then((m) => ({ default: m.AvisView }))
);
const FournisseursView = lazy(() =>
  import('./views/ExtendedViews').then((m) => ({ default: m.FournisseursView }))
);
const JournalView = lazy(() =>
  import('./views/ExtendedViews').then((m) => ({ default: m.JournalView }))
);

const RouteLoadingFallback: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-6"
    >
      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant px-6 py-4 flex items-center gap-3 shadow-sm">
        <span className="material-symbols-outlined text-brand-navy text-[22px] animate-spin" aria-hidden="true">
          progress_activity
        </span>
        <span className="font-label text-[13px] font-semibold text-brand-navy">
          {t('loadingView')}
        </span>
      </div>
    </div>
  );
};

const AppRouter: React.FC = () => {
  const { route } = useStore();

  const renderRoute = () => {
    switch (route) {
      case 'accueil':
        return <AccueilView />;
      case 'catalogue':
        return <CatalogueView />;
      case 'produit-detail':
        return <ProduitDetailView />;
      case 'panier':
        return <PanierView />;
      case 'connexion':
        return <ConnexionView />;
      case 'inscription':
        return <InscriptionView />;
      case 'localites':
        return <LocalitesView />;
      case 'depots':
        return <DepotsNetworkView />;
      case 'schema':
        return <SchemaView />;
      case 'suivi':
        return <SuiviCommandesView />;
      case 'dashboard':
        return <DashboardView />;
      case 'commandes':
        return <CommandesView />;
      case 'commande-detail':
        return <CommandeDetailView />;
      case 'facture':
        return <FactureView />;
      case 'paiements':
        return <PaiementsView />;
      case 'livraisons':
        return <LivraisonsView />;
      case 'stocks':
        return <StocksView />;
      case 'fournisseurs':
        return <FournisseursView />;
      case 'reclamations':
        return <ReclamationsView />;
      case 'avis':
        return <AvisView />;
      case 'notifications':
        return <NotificationsView />;
      case 'rapports':
        return <RapportsView />;
      case 'journal':
        return <JournalView />;
      case 'categories':
        return <CategoriesView />;
      case 'utilisateurs':
        return <UtilisateursView />;
      case 'roles':
        return <RolesView />;
      case 'annexes':
        return <AnnexesView />;
      case 'profil':
        return <ProfilView />;
      case 'database':
        return <DatabaseSettingsView />;
      case 'produit-form':
        return <ProduitFormView />;
      default:
        return <AccueilView />;
    }
  };

  return <Suspense fallback={<RouteLoadingFallback />}>{renderRoute()}</Suspense>;
};

export default function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary>
        <StoreProvider>
          <AppRouter />
          <Toast />
        </StoreProvider>
      </ErrorBoundary>
    </LanguageProvider>
  );
}
