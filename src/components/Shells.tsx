import React, { useEffect, useState } from 'react';
import { isRouteAllowedForRole, useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { trProfil, trRole } from '../i18n/domain';
import { getCanonicalRoleKey, isStaffRole } from '../utils/rbac';
import { Route } from '../types';
import { BrandLogo } from './BrandLogo';

const LanguageToggleButton: React.FC<{ variant: 'navy' | 'light' }> = ({ variant }) => {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      role="group"
      aria-label={t('langToggleAria')}
      className={`inline-flex items-center rounded overflow-hidden border text-[11px] sm:text-[12px] font-label font-semibold shrink-0 ${
        variant === 'navy'
          ? 'border-light-on-primary-container'
          : 'border-light-outline-variant'
      }`}
    >
      <button
        type="button"
        onClick={() => setLang('fr')}
        aria-pressed={lang === 'fr'}
        className={`px-2 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
          lang === 'fr'
            ? variant === 'navy'
              ? 'bg-brand-gold text-light-on-secondary-container'
              : 'bg-brand-navy text-light-on-primary'
            : variant === 'navy'
            ? 'text-light-on-primary hover:bg-light-primary'
            : 'text-brand-navy hover:bg-light-surface-container-low'
        }`}
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => setLang('ar')}
        aria-pressed={lang === 'ar'}
        className={`px-2 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
          lang === 'ar'
            ? variant === 'navy'
              ? 'bg-brand-gold text-light-on-secondary-container'
              : 'bg-brand-navy text-light-on-primary'
            : variant === 'navy'
            ? 'text-light-on-primary hover:bg-light-primary'
            : 'text-brand-navy hover:bg-light-surface-container-low'
        }`}
      >
        عربي
      </button>
    </div>
  );
};

export const PublicShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, cartCount, user, go, logoutUser } = useStore();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (r: Route) => {
    setMobileMenuOpen(false);
    go(r);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navLinks: Array<[Route, string, boolean]> = [
    ['accueil', t('navHome'), route === 'accueil'],
    ['catalogue', t('navCatalog'), route === 'catalogue' || route === 'produit-detail'],
  ];
  if (user.authenticated && isStaffRole(user.role)) {
    navLinks.push(['localites', t('navLocalites'), route === 'localites']);
    navLinks.push(['depots', t('navDepots'), route === 'depots']);
  }
  if (user.authenticated && (user.role === 'Client' || isStaffRole(user.role))) {
    navLinks.push(['suivi', t('navTrack'), route === 'suivi']);
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="no-print bg-brand-navy text-light-on-primary sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate('accueil')}
            className="flex items-center gap-2 sm:gap-2.5 text-start min-w-0 shrink cursor-pointer"
          >
            <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover bg-light-surface-container-lowest p-0.5 shrink-0" />
            <span dir="ltr" className="font-headline text-[14px] sm:text-[16px] font-bold text-light-on-primary tracking-tight whitespace-nowrap truncate">
              NAFTAL <span className="text-brand-gold">SERVICE</span>
            </span>
          </button>

          <nav aria-label={t('navPublicMenuAria')} className="hidden lg:flex items-center gap-6">
            {navLinks.map(([id, label, active]) => (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(id)}
                className={`relative py-5 text-[13px] font-label font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-brand-gold after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-brand-gold'
                    : 'text-light-on-primary/85 hover:text-light-on-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageToggleButton variant="navy" />
            {user.role !== 'Livreur' && !isStaffRole(user.role) && (
              <button
                type="button"
                onClick={() => navigate('panier')}
                aria-current={route === 'panier' ? 'page' : undefined}
                aria-label={`${t('navCart')} (${cartCount})`}
                className={`inline-flex px-2.5 sm:px-3 py-2 rounded text-[12px] sm:text-[13px] font-label font-semibold items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  route === 'panier'
                    ? 'bg-light-primary text-brand-gold border border-brand-gold'
                    : 'text-light-on-primary border border-light-on-primary-container hover:bg-light-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  shopping_cart
                </span>
                <span className="hidden sm:inline">{t('navCart')}</span>
                <span className="tabular-nums">({cartCount})</span>
              </button>
            )}
            {user.authenticated && user.code && (
              <button
                type="button"
                onClick={() => navigate('connexion')}
                aria-current={route === 'connexion' || route === 'inscription' ? 'page' : undefined}
                className={`hidden md:inline-flex px-3 py-2 rounded text-[13px] font-label font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  route === 'connexion' || route === 'inscription'
                    ? 'bg-light-primary text-brand-gold border border-brand-gold'
                    : 'text-light-on-primary border border-light-on-primary-container hover:bg-light-primary'
                }`}
              >
                <span dir="ltr">{user.code}</span> · {t('navSwitchAccount')}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(user.authenticated ? 'dashboard' : 'connexion')}
              className="px-3 sm:px-4 py-2 rounded text-[12px] sm:text-[13px] font-label font-semibold bg-light-secondary-container text-light-on-secondary-container hover:brightness-95 whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              {!user.authenticated ? (
                <>
                  <span className="sm:hidden">{t('navLoginShort')}</span>
                  <span className="hidden sm:inline">{t('navLoginFull')}</span>
                </>
              ) : user.role === 'Client' ? (
                <>
                  <span className="sm:hidden">{t('navClientSpaceShort')}</span>
                  <span className="hidden sm:inline">{t('navClientSpaceFull')}</span>
                </>
              ) : user.role === 'Livreur' ? (
                <>
                  <span className="sm:hidden">{t('navDriverSpaceShort')}</span>
                  <span className="hidden sm:inline">{t('navDriverSpaceFull')}</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">{t('navAdminSpaceShort')}</span>
                  <span className="hidden sm:inline">{t('navAdminSpaceFull')}</span>
                </>
              )}
            </button>
            {user.authenticated && (
              <button
                type="button"
                title={t('navLogout')}
                aria-label={t('navLogout')}
                onClick={() => {
                  setMobileMenuOpen(false);
                  logoutUser();
                }}
                className="hidden sm:inline-flex p-2 rounded border border-light-on-primary-container text-light-on-primary hover:bg-light-primary cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] rtl-flip" aria-hidden="true">
                  logout
                </span>
              </button>
            )}
            <button
              type="button"
              aria-label={t('navOpenMenu')}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded border border-light-on-primary-container text-light-on-primary hover:bg-light-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            id="public-mobile-menu"
            className="lg:hidden border-t border-light-primary-container bg-brand-navy px-4 sm:px-6 py-3 flex flex-col gap-1"
          >
            {navLinks.map(([id, label, active]) => (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(id)}
                className={`text-start px-3 py-2.5 rounded text-sm font-label font-semibold ${
                  active
                    ? 'bg-light-primary text-brand-gold'
                    : 'text-light-on-primary hover:bg-light-primary'
                }`}
              >
                {label}
              </button>
            ))}
            {user.role !== 'Livreur' && !isStaffRole(user.role) && (
              <button
                type="button"
                onClick={() => navigate('panier')}
                className="text-start px-3 py-2.5 rounded text-sm font-label font-semibold text-light-on-primary hover:bg-light-primary"
              >
                {t('navCart')} ({cartCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('connexion')}
              className="text-start px-3 py-2.5 rounded text-sm font-label font-semibold text-light-on-primary hover:bg-light-primary"
            >
              {user.authenticated && user.code
                ? t('navSwitchAccountFull', { code: user.code })
                : t('navLoginShort')}
            </button>
            {user.authenticated && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logoutUser();
                }}
                className="text-start px-3 py-2.5 rounded text-sm font-label font-semibold text-brand-gold hover:bg-light-primary"
              >
                {t('navLogout')}
              </button>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col gap-6 sm:gap-8 min-w-0">
        {children}
      </main>

      <footer className="no-print border-t border-light-outline-variant bg-light-surface-container-lowest py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-start text-[12px] text-light-on-surface-variant">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="w-6 h-6 rounded-full object-cover shrink-0" />
            <span>{t('publicFooterLegal')}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('catalogue')}
              className="font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer transition-colors"
            >
              {t('navCatalog')}
            </button>
            {!user.authenticated && (
              <button
                type="button"
                onClick={() => navigate('connexion')}
                className="font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer transition-colors"
              >
                {t('navLoginShort')}
              </button>
            )}
            <a
              href="/assets/aistudio/loogo_79785eef.jpeg"
              download="naftal-service-logo.jpeg"
              className="font-label font-semibold text-brand-navy hover:underline"
            >
              {t('downloadLogo')}
            </a>
            {user.authenticated && user.role === 'Administrateur' && (
              <button
                type="button"
                onClick={() => navigate('schema')}
                className="font-label font-semibold text-brand-navy hover:underline cursor-pointer"
              >
                {t('systemArchLink')}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, user, unreadNotificationsCount, go, logoutUser } = useStore();
  const { lang, pick, t } = useLanguage();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen]);

  const navGroups: Array<{
    heading: string;
    items: Array<[Route, string, string]>;
  }> = [
    {
      heading: t('grpMain'),
      items: [
        ['dashboard', 'dashboard', t('sideDashboard')],
        [
          'catalogue',
          'inventory_2',
          isStaffRole(user.role)
            ? pick('Gestion du catalogue', 'إدارة الكتالوج')
            : t('sideCatalog'),
        ],
        [
          'notifications',
          'notifications',
          `${t('sideNotifications')}${unreadNotificationsCount ? ` (${unreadNotificationsCount})` : ''}`,
        ],
        ['profil', 'manage_accounts', t('sideProfile')],
      ],
    },
    {
      heading: t('grpCommercial'),
      items: [
        ['commandes', 'shopping_cart', user.role === 'Client' ? t('sideMyOrders') : t('sideOrders')],
        ['suivi', 'track_changes', t('navTrack')],
        ['facture', 'receipt_long', user.role === 'Client' ? t('sideMyInvoices') : t('sideInvoices')],
        ['paiements', 'payments', user.role === 'Client' ? t('sideMyPayments') : t('sidePayments')],
        ['reclamations', 'support_agent', user.role === 'Client' ? t('sideMyClaims') : t('sideClaims')],
        ['avis', 'star', t('sideReviews')],
      ],
    },
    {
      heading: t('grpLogistics'),
      items: [
        ['livraisons', 'local_shipping', user.role === 'Livreur' ? t('sideMyDeliveries') : t('sideDeliveries')],
        ['stocks', 'warehouse', t('sideStocks')],
        ['fournisseurs', 'factory', t('sideSuppliers')],
        ['localites', 'location_on', t('sideLocalites')],
        ['depots', 'ev_station', t('sideDepots')],
      ],
    },
    {
      heading: t('grpAdmin'),
      items: [
        ['categories', 'sell', t('sideCategories')],
        ['utilisateurs', 'group', t('sideUsers')],
        ['roles', 'shield_person', t('sideRoles')],
        ['annexes', 'apartment', t('sideAnnexes')],
        ['database', 'database', t('sideDatabase')],
        ['rapports', 'monitoring', t('sideReports')],
        ['journal', 'history', t('sideAudit')],
        ['schema', 'account_tree', t('sideSchema')],
      ],
    },
  ];

  const isNavAllowed = (id: Route) => {
    if (user.role === 'Client' && ['localites', 'depots', 'schema'].includes(id)) return false;
    if (user.role === 'Livreur' && ['catalogue', 'localites', 'depots', 'schema'].includes(id)) {
      return false;
    }
    if (user.role !== 'Administrateur' && ['journal', 'schema'].includes(id)) {
      return false;
    }
    return isRouteAllowedForRole(user.role, id);
  };

  const handleNav = (r: Route) => {
    setMobileSidebarOpen(false);
    go(r);
  };

  const sidebarContent = (
    <>
      <div className="flex flex-col">
        <div className="p-4 border-b border-light-primary-container flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-3 text-start cursor-pointer hover:opacity-90 transition-opacity min-w-0 flex-1"
          >
            <BrandLogo className="w-10 h-10 rounded-full object-cover bg-light-surface-container-lowest p-0.5 shrink-0" />
            <div className="flex flex-col min-w-0">
              <span dir="ltr" className="font-headline text-[16px] font-bold text-light-on-primary truncate">
                NAFTAL <span className="text-brand-gold">SERVICE</span>
              </span>
              <span className="font-label text-[11px] font-medium text-light-on-primary-container truncate">
                {t('brandSubCds')}
              </span>
            </div>
          </button>
          <button
            type="button"
            aria-label={t('navCloseMenu')}
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded border border-light-on-primary-container text-light-on-primary hover:bg-light-primary cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <nav aria-label={t('navSidebarAria')} className="p-2 flex flex-col gap-3">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(([id]) => isNavAllowed(id));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.heading} className="flex flex-col gap-0.5">
                <div className="px-2 pt-1.5 pb-1 font-label text-[10px] font-semibold uppercase tracking-wider text-light-on-primary-container">
                  {group.heading}
                </div>
                {visibleItems.map(([id, icon, label]) => {
                  const active =
                    route === id ||
                    (id === 'catalogue' &&
                      (route === 'produit-detail' || route === 'produit-form')) ||
                    (id === 'commandes' && (route === 'commande-detail' || route === 'facture'));
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => handleNav(id)}
                      className={`w-full text-start px-3 py-2 rounded flex items-center gap-2.5 font-label text-[13px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-secondary-container text-light-on-secondary-container'
                          : 'text-light-on-primary hover:bg-light-primary'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[19px] shrink-0"
                        aria-hidden="true"
                      >
                        {icon}
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-light-primary-container flex flex-col gap-2.5">
        <div className="font-body text-[12px] text-light-on-primary font-semibold truncate">
          {user.name}
        </div>
        <div className="font-mono text-[11px] text-light-on-primary-container truncate">
          {user.code ? <span dir="ltr">{user.code} · </span> : ''}
          {user.profilType ? trProfil(user.profilType, lang) : trRole(user.role, lang)}
        </div>
        <button
          type="button"
          onClick={() => {
            setMobileSidebarOpen(false);
            logoutUser();
          }}
          className="w-full py-2 px-3 rounded border border-light-on-primary-container text-light-on-primary font-label text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[18px] rtl-flip" aria-hidden="true">
            logout
          </span>
          <span>{t('navLogout')}</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-light-surface text-light-on-surface">
      <aside className="no-print hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto w-64 shrink-0 bg-brand-navy text-light-on-primary flex-col justify-between border-e border-light-primary-container">
        {sidebarContent}
      </aside>

      {mobileSidebarOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="app-mobile-sidebar"
            className="relative z-50 w-72 max-w-[85vw] bg-brand-navy text-light-on-primary flex flex-col justify-between h-full overflow-y-auto"
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 h-14 sm:h-16 bg-light-surface-container-lowest border-b border-light-outline-variant px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label={t('navOpenSidebar')}
              aria-expanded={mobileSidebarOpen}
              aria-controls="app-mobile-sidebar"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded border border-light-outline-variant text-brand-navy hover:bg-light-surface-container-low cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <span className="font-headline text-[14px] sm:text-[16px] font-semibold text-brand-navy truncate">
              {(() => {
                const roleKey = getCanonicalRoleKey(user);
                if (roleKey === 'directeur_admin') return t('headerRoleDirecteur');
                if (roleKey === 'agent_commercial') return t('headerRoleAgent');
                if (roleKey === 'livreur') return t('headerRoleDriver');
                if (roleKey === 'client_pva') return t('headerRolePva');
                if (roleKey === 'client_gl') return t('headerRoleGl');
                if (roleKey === 'client_gd') return t('headerRoleGd');
                if (roleKey === 'station_ss_gd') return t('headerRoleSsGd');
                return t('headerClientTitle');
              })()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageToggleButton variant="light" />
            <button
              type="button"
              onClick={() => handleNav('accueil')}
              aria-label={t('navPublicSite')}
              className="px-2.5 sm:px-3.5 py-1.5 rounded border border-light-outline-variant text-brand-navy font-label text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] sm:hidden" aria-hidden="true">
                storefront
              </span>
              <span className="hidden sm:inline">{t('navPublicSite')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('notifications')}
              aria-label={`${t('sideNotifications')} (${unreadNotificationsCount})`}
              className="px-2.5 sm:px-3.5 py-1.5 rounded border border-light-outline-variant text-brand-navy font-label text-[12px] font-semibold inline-flex items-center gap-1 sm:gap-1.5 hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                notifications
              </span>
              <span className="hidden sm:inline">{t('sideNotifications')}</span>
              <span className="tabular-nums">({unreadNotificationsCount})</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 flex flex-col gap-5 sm:gap-6 max-w-7xl w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
