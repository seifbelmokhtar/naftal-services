import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { trLocaliteType, trRegion } from '../i18n/domain';
import { PublicShell } from '../components/Shells';

import { isStaffRole } from '../utils/rbac';

export const LocalitesView: React.FC = () => {
  const { localites, user, navigateToLoginWithCode, go } = useStore();
  const { lang, pick } = useLanguage();
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'PVA' | 'GL' | 'GD'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = localites.filter(
    (l) =>
      (typeFilter === 'ALL' || l.type === typeFilter) &&
      (!query ||
        l.nom.toLowerCase().includes(query.toLowerCase()) ||
        l.code.toLowerCase().includes(query.toLowerCase()) ||
        (l.codeSecondary && l.codeSecondary.toLowerCase().includes(query.toLowerCase())))
  );

  const countByType = {
    PVA: localites.filter((l) => l.type === 'PVA').length,
    GL: localites.filter((l) => l.type === 'GL').length,
    GD: localites.filter((l) => l.type === 'GD').length,
  };

  return (
    <PublicShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Localités & Réseau Clients (Mostaganem)', 'المحليات وشبكة الزبائن (مستغانم)')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Répertoire des Points de Vente Agréés (PVA), Gérances Libres (GL) et Gestions Directes (GD) avec leur code client ',
              'دليل نقاط البيع المعتمدة (PVA)، محطات التسيير الحر (GL) والتسيير المباشر (GD) مع رمز الزبون '
            )}
            <span className="font-mono" dir="ltr">Cod_clt</span>.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[13px] font-mono tabular-nums" dir="ltr">
          <span>PVA : {countByType.PVA}</span>
          <span>·</span>
          <span>GL : {countByType.GL}</span>
          <span>·</span>
          <span>GD : {countByType.GD}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['ALL', pick(`Tous (${localites.length})`, `الكل (${localites.length})`)],
            ['PVA', pick(`PVA — Points de Vente Agréés (${countByType.PVA})`, `PVA — نقاط البيع المعتمدة (${countByType.PVA})`)],
            ['GL', pick(`GL — Gérance Libre (${countByType.GL})`, `GL — التسيير الحر (${countByType.GL})`)],
            ['GD', pick(`GD — Gestion Directe (${countByType.GD})`, `GD — التسيير المباشر (${countByType.GD})`)],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTypeFilter(val)}
            className={`px-4 py-2 rounded font-label text-[13px] font-semibold border cursor-pointer transition-colors ${
              typeFilter === val
                ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-brand-navy'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex items-center gap-3">
        <span
          className="material-symbols-outlined text-light-on-surface-variant text-[20px]"
          aria-hidden="true"
        >
          search
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={pick(
            'Rechercher par code client (ex. N7619, B2706, R2736, K2164) ou localité...',
            'ابحث برمز الزبون (مثل N7619 أو B2706 أو R2736) أو اسم المحلية...'
          )}
          aria-label={pick('Rechercher une localité ou un client', 'البحث عن محلية أو زبون')}
          className="min-w-0 flex-1 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        />
      </div>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        <table className="w-full min-w-[600px] text-start border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Cod_clt', 'رمز الزبون')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Code K', 'الرمز K')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Type', 'النوع')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Désignation / Localité', 'التسمية / المحلية')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                {pick('Actions', 'الإجراءات')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-light-surface-container-low">
                <td className="px-4 py-3 font-mono text-[13px] font-semibold text-brand-navy whitespace-nowrap" dir="ltr">
                  {item.code}
                </td>
                <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap" dir="ltr">
                  {item.codeSecondary || '—'}
                </td>
                <td className="px-4 py-3 text-[12px] font-label font-semibold text-light-on-surface-variant">
                  {trLocaliteType(item.type, lang)}
                </td>
                <td className="px-4 py-3 text-[14px] font-medium">{item.nom}</td>
                <td className="px-4 py-3 text-end">
                  <div className="inline-flex items-center gap-2">
                    {isStaffRole(user) ? (
                      <button
                        type="button"
                        onClick={() => go('catalogue')}
                        className="px-3 py-1 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer"
                      >
                        {pick('Catalogue', 'الكتالوج')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigateToLoginWithCode(item.code)}
                        className="px-3 py-1 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {pick('Se connecter', 'تسجيل الدخول')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PublicShell>
  );
};

export const DepotsNetworkView: React.FC = () => {
  const { depots, user, navigateToLoginWithCode, go } = useStore();
  const { lang, pick } = useLanguage();
  const [regionFilter, setRegionFilter] = useState<string>('Toutes');
  const [uniteFilter, setUniteFilter] = useState<string>('Toutes');
  const [query, setQuery] = useState('');

  const regions = ['Toutes', 'Mostaganem', 'Oran', 'SBA', 'Relizane', 'Alger'];
  const unites = ['Toutes', '822', '831', '802', '820'];

  const filtered = depots.filter(
    (d) =>
      (regionFilter === 'Toutes' || d.region === regionFilter) &&
      (uniteFilter === 'Toutes' || d.unite === uniteFilter) &&
      (!query ||
        d.raisonSociale.toLowerCase().includes(query.toLowerCase()) ||
        d.code.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <PublicShell>
      <div>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick('Stations-Services & Dépôts (Réseau Ouest)', 'محطات الخدمات والمستودعات (شبكة الغرب)')}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">
          {pick(
            `${depots.length} stations en Gestion Directe (S/S GD) — Division 222 · Secteur 25 · Unités commerciales 822, 831, 802 et 820.`,
            `${depots.length} محطة في التسيير المباشر (S/S GD) — المديرية 222 · القطاع 25 · الوحدات التجارية 822 و 831 و 802 و 820.`
          )}
        </p>
      </div>

      {/* Regional quick filter cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {regions.map((reg) => {
          const count =
            reg === 'Toutes' ? depots.length : depots.filter((d) => d.region === reg).length;
          const active = regionFilter === reg;
          return (
            <button
              key={reg}
              type="button"
              onClick={() => setRegionFilter(reg)}
              className={`text-start rounded-lg border p-4 cursor-pointer transition-colors ${
                active
                  ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                  : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-brand-navy'
              }`}
            >
              <div
                className={`text-[12px] font-label font-semibold ${
                  active ? 'text-brand-gold' : 'text-light-on-surface-variant'
                }`}
              >
                {trRegion(reg, lang)}
              </div>
              <div className="font-headline text-[22px] font-bold mt-1 tabular-nums">{count}</div>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
        <select
          aria-label={pick('Filtrer par unité commerciale', 'تصفية حسب الوحدة التجارية')}
          value={uniteFilter}
          onChange={(e) => setUniteFilter(e.target.value)}
          className="w-full sm:w-auto rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        >
          {unites.map((u) => (
            <option key={u} value={u}>
              {pick('Unité commerciale :', 'الوحدة التجارية :')} {u === 'Toutes' ? trRegion('Toutes', lang) : u}
            </option>
          ))}
        </select>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={pick(
            'Rechercher par code station (R2736, R3121, R2228...) ou localité...',
            'ابحث برمز المحطة (مثل R2736 أو R3121) أو المحلية...'
          )}
          aria-label={pick('Rechercher une station ou dépôt', 'البحث عن محطة أو مستودع')}
          className="w-full sm:w-auto sm:flex-1 sm:min-w-52 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        />
      </div>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        <table className="w-full min-w-[680px] text-start border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Code', 'الرمز')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Raison sociale', 'التسمية الاجتماعية')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Pôle / Wilaya', 'القطب / الولاية')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Di / Secteur', 'المديرية / القطاع')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Unité c.', 'الوحدة ت.')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                {pick('Approvisionnement', 'التموين')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filtered.map((d) => (
              <tr key={d.id} className="hover:bg-light-surface-container-low">
                <td className="px-4 py-3 font-mono text-[13px] font-semibold text-brand-navy whitespace-nowrap" dir="ltr">
                  {d.code}
                </td>
                <td className="px-4 py-3 text-[14px] font-medium">
                  <span className="font-mono" dir="ltr">222K...</span> {d.raisonSociale}
                </td>
                <td className="px-4 py-3 text-[13px]">{trRegion(d.region, lang)}</td>
                <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant" dir="ltr">
                  {d.di} / {d.secteur}
                </td>
                <td className="px-4 py-3 font-mono text-[13px] font-semibold text-brand-navy" dir="ltr">
                  {d.unite}
                </td>
                <td className="px-4 py-3 text-end">
                  <div className="inline-flex items-center gap-2">
                    {isStaffRole(user) ? (
                      <button
                        type="button"
                        onClick={() => go('catalogue')}
                        className="px-3 py-1 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer"
                      >
                        {pick('Catalogue', 'الكتالوج')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigateToLoginWithCode(d.code)}
                        className="px-3 py-1 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {pick('Se connecter', 'تسجيل الدخول')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PublicShell>
  );
};

export const SchemaView: React.FC = () => {
  const { go } = useStore();
  const { pick } = useLanguage();

  const columns = [
    {
      role: pick('Client (Z Client)', 'الزبون (Z Client)'),
      icon: 'person',
      steps: [
        {
          label: pick(
            'Accéder au site et se connecter (code + mot de passe)',
            'الدخول إلى المنصة وتسجيل الدخول (الرمز + كلمة المرور)'
          ),
          icon: 'lock',
          route: 'connexion' as const,
        },
        {
          label: pick('Consulter les produits et les prix', 'تصفح المنتجات والأسعار'),
          icon: 'shopping_bag',
          route: 'catalogue' as const,
        },
        {
          label: pick('Passer une commande', 'إرسال طلبية جديدة'),
          icon: 'shopping_cart',
          route: 'panier' as const,
        },
        {
          label: pick('Recevoir une confirmation par email (OTP)', 'تأكيد الطلبية عبر البريد الإلكتروني (OTP)'),
          icon: 'mail',
          route: 'panier' as const,
        },
        {
          label: pick('Suivre sa commande', 'متابعة حالة الطلبية'),
          icon: 'inventory_2',
          route: 'suivi' as const,
        },
      ],
    },
    {
      role: pick('Employé (Agent Commercial)', 'الموظف (عون تجاري)'),
      icon: 'support_agent',
      steps: [
        {
          label: pick('Se connecter au compte employé', 'الدخول إلى حساب الموظف'),
          icon: 'login',
          route: 'connexion' as const,
        },
        {
          label: pick(
            'Gérer les commandes (préparation et livraison)',
            'معالجة الطلبيات (التحضير والتسليم)'
          ),
          icon: 'assignment',
          route: 'commandes' as const,
        },
        {
          label: pick('Mettre à jour le stock des produits', 'تحديث مخزون المنتجات'),
          icon: 'warehouse',
          route: 'stocks' as const,
        },
        {
          label: pick('Émettre les factures', 'إصدار الفواتير الإلكترونية'),
          icon: 'receipt_long',
          route: 'facture' as const,
        },
        {
          label: pick('Consulter les rapports des ventes', 'الاطلاع على تقارير المبيعات'),
          icon: 'monitoring',
          route: 'rapports' as const,
        },
      ],
    },
    {
      role: pick('Administrateur (Directeur)', 'مدير النظام (المدير)'),
      icon: 'settings',
      steps: [
        {
          label: pick('Se connecter au compte administrateur', 'الدخول إلى حساب المدير'),
          icon: 'admin_panel_settings',
          route: 'dashboard' as const,
        },
        {
          label: pick(
            'Gérer les utilisateurs (clients et employés)',
            'إدارة المستخدمين (الزبائن والموظفين)'
          ),
          icon: 'group',
          route: 'utilisateurs' as const,
        },
        {
          label: pick(
            'Consulter les statistiques (ventes, stock...)',
            'متابعة الإحصائيات (المبيعات، المخزون...)'
          ),
          icon: 'bar_chart',
          route: 'rapports' as const,
        },
        {
          label: pick('Gérer le catalogue (produits et prix)', 'إدارة الكتالوج (المنتجات والأسعار)'),
          icon: 'local_gas_station',
          route: 'catalogue' as const,
        },
        {
          label: pick('Superviser le système', 'الإشراف العام والصلاحيات'),
          icon: 'verified_user',
          route: 'roles' as const,
        },
      ],
    },
  ];

  return (
    <PublicShell>
      <div>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick('Schéma de fonctionnement NAFTAL SERVICE', 'مخطط سير العمل في منصة NAFTAL SERVICE')}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">
          {pick(
            "Architecture opérationnelle à 3 acteurs. Cliquez sur n'importe quelle étape pour accéder directement à la fonctionnalité correspondante.",
            'هيكلة تشغيلية بثلاثة أطراف. اضغط على أي خطوة للانتقال مباشرة إلى الخدمة الموافقة لها.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {columns.map((col) => (
          <section
            key={col.role}
            className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col"
          >
            <header className="bg-brand-navy text-light-on-primary p-4 sm:p-5 flex items-center gap-3">
              <span
                className="material-symbols-outlined text-[26px] text-brand-gold"
                aria-hidden="true"
              >
                {col.icon}
              </span>
              <h2 className="font-headline text-[18px] font-bold">{col.role}</h2>
            </header>
            <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
              {col.steps.map((s, idx) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => go(s.route)}
                  className="w-full text-start p-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant hover:border-brand-navy hover:bg-light-surface-container flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <span className="w-8 h-8 rounded bg-brand-navy text-light-on-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {s.icon}
                    </span>
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-mono text-[11px] text-light-on-surface-variant">
                      {pick(`Étape 0${idx + 1}`, `المرحلة 0${idx + 1}`)}
                    </div>
                    <div className="font-body text-[13px] font-semibold text-brand-navy leading-snug">
                      {s.label}
                    </div>
                  </div>
                  <span
                    className="material-symbols-outlined text-[18px] text-brand-navy rtl-flip"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PublicShell>
  );
};

