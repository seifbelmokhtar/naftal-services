import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  trAnnexe,
  trCat,
  trCategorySubs,
  trOrderMode,
  trPaymentMethod,
  trPerm,
  trProfil,
  trRegion,
  trRole,
  trRoleDesc,
} from '../i18n/domain';
import { UserAccount } from '../types';
import { AppShell } from '../components/Shells';
import { getCategoryImage } from '../data/productImages';
import {
  FieldFeedback,
  getValidationInputClass,
  PasswordStrengthMeter,
  SmartInput,
} from '../components/FormControls';
import { FieldSchema, useSmartForm } from '../hooks/useSmartForm';
import { sanitizeByRule, validateField } from '../utils/validation';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { downloadCsv } from '../utils/formatters';
import { isStaffRole } from '../utils/rbac';

export const RapportsView: React.FC = () => {
  const { user, orders, payments, products, deliveries, go } = useStore();
  const { lang, pick, fmtDA, t } = useLanguage();
  const [reportTab, setReportTab] = useState<'ventes' | 'paiements'>('ventes');

  if (!isStaffRole(user)) {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-error/30 p-8 text-center">
          <h1 className="font-headline text-xl font-bold text-brand-navy">
            {pick('Accès réservé au personnel commercial', 'وصول مخصص للطاقم التجاري والإداري')}
          </h1>
        </div>
      </AppShell>
    );
  }

  const activeOrders = orders.filter((o) => o.statut !== 'refusee');
  const totalCA = activeOrders.reduce((s, o) => s + o.total, 0);
  const stockValue = products.reduce((s, p) => s + p.stock * p.prix, 0);
  const deliveredCount = deliveries.filter((d) => d.statut === 'livree').length;
  const deliveryRate = deliveries.length
    ? Math.round((deliveredCount / deliveries.length) * 100)
    : 0;

  const totalPaid = payments
    .filter((p) => p.statut === 'payee')
    .reduce((s, p) => s + p.montant, 0);
  const totalPendingPay = payments
    .filter((p) => p.statut === 'en_attente')
    .reduce((s, p) => s + p.montant, 0);

  const byMethod = payments.reduce<Record<string, { count: number; total: number }>>((acc, p) => {
    const cur = acc[p.methode] || { count: 0, total: 0 };
    acc[p.methode] = { count: cur.count + 1, total: cur.total + p.montant };
    return acc;
  }, {});

  const byCategory = products.reduce<Record<string, number>>((acc, p) => {
    acc[p.cat] = (acc[p.cat] || 0) + p.stock * p.prix;
    return acc;
  }, {});
  const maxCatVal = Math.max(1, ...Object.values(byCategory));

  const statusBreakdown = [
    { label: pick('En attente', 'قيد الانتظار'), count: orders.filter((o) => o.statut === 'en_attente').length },
    {
      label: pick('Confirmées / Prép.', 'مؤكدة / قيد التحضير'),
      count: orders.filter((o) => ['acceptee', 'en_preparation', 'prete'].includes(o.statut))
        .length,
    },
    { label: pick('En livraison', 'قيد التوصيل'), count: orders.filter((o) => o.statut === 'en_livraison').length },
    { label: pick('Livrées', 'تم التسليم'), count: orders.filter((o) => o.statut === 'livree').length },
  ];

  const topProducts = Object.entries(
    activeOrders.reduce<Record<string, { qty: number; ca: number }>>((acc, o) => {
      for (const it of o.items) {
        const cur = acc[it.nom] || { qty: 0, ca: 0 };
        acc[it.nom] = { qty: cur.qty + it.qty, ca: cur.ca + it.qty * it.pu };
      }
      return acc;
    }, {})
  )
    .sort((a, b) => b[1].ca - a[1].ca)
    .slice(0, 6);

  const lowStockProducts = products.filter((p) => p.stock < 20).slice(0, 8);

  const exportSalesCsv = () => {
    downloadCsv(
      'naftal-rapport-ventes.csv',
      lang === 'ar'
        ? ['الطلبية', 'التاريخ', 'الزبون', 'طريقة_الاستلام', 'الدفع', 'الحالة', 'الإجمالي_دج']
        : ['Commande', 'Date', 'Client', 'Mode_Reception', 'Paiement', 'Statut', 'Total_DA'],
      orders.map((o) => [
        o.id,
        o.date,
        o.client,
        trOrderMode(o.mode, lang),
        trPaymentMethod(o.paymentMethod || 'Virement bancaire', lang),
        o.statut,
        o.total,
      ])
    );
  };

  const exportPaymentsCsv = () => {
    downloadCsv(
      'naftal-rapport-paiements.csv',
      lang === 'ar'
        ? ['المرجع', 'الطلبية', 'الزبون', 'التاريخ', 'الطريقة', 'الحالة', 'المبلغ_دج']
        : ['Reference', 'Commande', 'Client', 'Date', 'Methode', 'Statut', 'Montant_DA'],
      payments.map((p) => [
        p.reference,
        p.orderId,
        p.client,
        p.date,
        trPaymentMethod(p.methode, lang),
        p.statut,
        p.montant,
      ])
    );
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Rapports des ventes & paiements', 'تقارير المبيعات والمدفوعات')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Indicateurs temps réel CDS 2278, extraction Excel (.csv) et impression PDF.',
              'مؤشرات فورية للمركز التجاري CDS 2278، تصدير Excel (.csv) والطباعة بصيغة PDF.'
            )}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportSalesCsv}
            className="px-3.5 py-2 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              download
            </span>
            <span>{pick('Exporter Ventes (Excel .csv)', 'تصدير المبيعات (Excel .csv)')}</span>
          </button>
          <button
            type="button"
            onClick={exportPaymentsCsv}
            className="px-3.5 py-2 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              payments
            </span>
            <span>{pick('Exporter Paiements (Excel .csv)', 'تصدير المدفوعات (Excel .csv)')}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold inline-flex items-center gap-1.5 hover:brightness-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              print
            </span>
            <span>{pick('Imprimer / PDF', 'طباعة / PDF')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick('Commandes actives', 'الطلبيات النشطة')}
          </div>
          <div className="font-headline text-[30px] sm:text-[34px] font-bold text-brand-navy mt-2 tabular-nums">
            {activeOrders.length}
          </div>
        </article>
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick("Chiffre d'affaires (Ventes)", 'رقم الأعمال (المبيعات)')}
          </div>
          <div className="font-headline text-[22px] sm:text-[24px] font-bold text-success mt-2 tabular-nums">
            {fmtDA(totalCA)}
          </div>
        </article>
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick('Paiements encaissés', 'المدفوعات المحصلة')}
          </div>
          <div className="font-headline text-[22px] sm:text-[24px] font-bold text-brand-navy mt-2 tabular-nums">
            {fmtDA(totalPaid)}
          </div>
        </article>
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick('Valeur stock / Taux livraison', 'قيمة المخزون / نسبة التسليم')}
          </div>
          <div className="font-headline text-[20px] sm:text-[22px] font-bold text-brand-navy mt-2 tabular-nums">
            {deliveryRate} % · {fmtDA(stockValue)}
          </div>
        </article>
      </div>

      <div className="no-print flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setReportTab('ventes')}
          className={`px-4 py-2 rounded text-[13px] font-label font-semibold border cursor-pointer ${
            reportTab === 'ventes'
              ? 'bg-brand-navy text-light-on-primary border-brand-navy'
              : 'bg-light-surface-container-lowest text-brand-navy border-light-outline-variant'
          }`}
        >
          {pick(`Rapport des ventes (${orders.length})`, `تقرير المبيعات (${orders.length})`)}
        </button>
        <button
          type="button"
          onClick={() => setReportTab('paiements')}
          className={`px-4 py-2 rounded text-[13px] font-label font-semibold border cursor-pointer ${
            reportTab === 'paiements'
              ? 'bg-brand-navy text-light-on-primary border-brand-navy'
              : 'bg-light-surface-container-lowest text-brand-navy border-light-outline-variant'
          }`}
        >
          {pick(`Rapport des paiements (${payments.length})`, `تقرير المدفوعات (${payments.length})`)}
        </button>
      </div>

      {reportTab === 'ventes' ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="min-w-0 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick('Valorisation du stock par catégorie', 'تقييم المخزون حسب الفئة')}
              </h2>
              <div className="flex flex-col gap-3">
                {Object.entries(byCategory).map(([cat, val]) => {
                  const pct = Math.max(4, Math.round((val / maxCatVal) * 100));
                  return (
                    <div key={cat} className="flex flex-col gap-1">
                      <div className="flex justify-between gap-2 text-[13px]">
                        <span className="font-semibold text-brand-navy truncate">{trCat(cat, lang)}</span>
                        <span className="font-mono tabular-nums shrink-0">{fmtDA(val)}</span>
                      </div>
                      <progress
                        value={pct}
                        max={100}
                        aria-label={`${trCat(cat, lang)} : ${fmtDA(val)}`}
                        className="w-full h-2.5 rounded-full overflow-hidden accent-brand-navy"
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="min-w-0 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick('Répartition des commandes & Top produits', 'توزيع الطلبيات وأفضل المنتجات')}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {statusBreakdown.map((st) => (
                  <div
                    key={st.label}
                    className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant"
                  >
                    <div className="text-[11px] font-label text-light-on-surface-variant">
                      {st.label}
                    </div>
                    <div className="font-headline text-[22px] font-bold text-brand-navy tabular-nums mt-0.5">
                      {st.count}
                    </div>
                  </div>
                ))}
              </div>
              <div className="divide-y divide-light-outline-variant border-t border-light-outline-variant pt-2">
                {topProducts.map(([nom, stats]) => (
                  <div key={nom} className="py-2 flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-brand-navy truncate">{nom}</span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap tabular-nums">
                      {stats.qty} {pick('u.', 'وحدة')} · {fmtDA(stats.ca)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <div className="p-4 border-b border-light-outline-variant font-headline text-[18px] font-semibold text-brand-navy">
              {pick('Journal détaillé des ventes', 'السجل المفصل للمبيعات')}
            </div>
            <table className="w-full min-w-[600px] text-start border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{t('orderCol')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{t('dateCol')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{t('clientCol')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{pick('Paiement', 'الدفع')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                    {pick('Montant TTC', 'المبلغ الإجمالي')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-[13px]">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-brand-navy">
                      <span dir="ltr">{o.id}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      <span dir="ltr">{o.date}</span>
                    </td>
                    <td className="px-4 py-2.5">{o.client}</td>
                    <td className="px-4 py-2.5 text-light-on-surface-variant">
                      {trPaymentMethod(o.paymentMethod || 'Virement bancaire', lang)}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-end tabular-nums">
                      {fmtDA(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5">
              <div className="text-[12px] font-label text-light-on-surface-variant">
                {pick('Total encaissé', 'إجمالي المحصل')}
              </div>
              <div className="font-headline text-[24px] font-bold text-success mt-1 tabular-nums">
                {fmtDA(totalPaid)}
              </div>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5">
              <div className="text-[12px] font-label text-light-on-surface-variant">
                {pick("En attente d'encaissement", 'في انتظار التحصيل')}
              </div>
              <div className="font-headline text-[24px] font-bold text-brand-navy mt-1 tabular-nums">
                {fmtDA(totalPendingPay)}
              </div>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5">
              <div className="text-[12px] font-label text-light-on-surface-variant">
                {pick('Transactions enregistrées', 'المعاملات المسجلة')}
              </div>
              <div className="font-headline text-[24px] font-bold text-brand-navy mt-1 tabular-nums">
                {payments.length}
              </div>
            </article>
          </div>

          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-3">
            <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
              {pick('Ventilation par mode de paiement', 'التوزيع حسب وسيلة الدفع')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(byMethod).map(([meth, st]) => (
                <div
                  key={meth}
                  className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant"
                >
                  <div className="text-[12px] font-semibold text-brand-navy">
                    {trPaymentMethod(meth, lang)}
                  </div>
                  <div className="font-mono text-[15px] font-bold text-brand-navy mt-1 tabular-nums">
                    {fmtDA(st.total)}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    {lang === 'ar'
                      ? `${st.count} عملية`
                      : `${st.count} opération${st.count > 1 ? 's' : ''}`}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <table className="w-full min-w-[560px] text-start border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{pick('Référence', 'المرجع')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{t('orderCol')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{t('clientCol')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">{pick('Méthode', 'الطريقة')}</th>
                  <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                    {t('amountCol')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-[13px]">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-brand-navy">
                      <span dir="ltr">{p.reference}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      <span dir="ltr">{p.orderId}</span>
                    </td>
                    <td className="px-4 py-2.5">{p.client}</td>
                    <td className="px-4 py-2.5">{trPaymentMethod(p.methode, lang)}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-end tabular-nums">
                      {fmtDA(p.montant)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {lowStockProducts.length > 0 && (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
              {pick('Alertes de réapprovisionnement (stock < 20)', 'تنبيهات إعادة التزويد (المخزون < 20)')}
            </h2>
            <button
              type="button"
              onClick={() => go('stocks')}
              className="no-print px-3 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
            >
              {pick('Ouvrir les stocks', 'فتح المخزون')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded bg-light-surface-container-low border border-light-error/30 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[13px] text-brand-navy truncate">{p.nom}</div>
                  <div className="font-mono text-[11px] text-light-on-surface-variant" dir="ltr">{p.ref}</div>
                </div>
                <span className="font-mono text-[13px] font-bold text-light-error tabular-nums shrink-0">
                  {p.stock}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
};

export const CategoriesView: React.FC = () => {
  const { categories, products, addCategory } = useStore();
  const { lang, pick, t } = useLanguage();
  const catSchema = useMemo<Record<'nom' | 'subs', FieldSchema>>(
    () => ({
      nom: { rule: 'entityName', options: { minLength: 2, maxLength: 80, label: pick('Catégorie', 'الفئة') } },
      subs: { rule: 'entityName', options: { required: false, maxLength: 180, label: pick('Sous-catégories', 'الفئات الفرعية') } },
    }),
    [pick]
  );
  const { values, validateAll, resetForm, getFieldProps, isSubmitting, setIsSubmitting } =
    useSmartForm({ nom: '', subs: '' }, catSchema);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      await addCategory(values.nom, values.subs || 'Général');
      resetForm({ nom: '', subs: '' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick('Catégories de produits', 'فئات المنتجات')}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">
          {pick('Familles et sous-catégories du catalogue CDS 2278.', 'عائلات وفئات الكتالوج للمركز التجاري CDS 2278.')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
      >
        <div className="md:col-span-4 flex flex-col gap-1">
          <label htmlFor="cat-nom" className="font-label text-[12px] font-semibold">
            {pick('Nouvelle catégorie *', 'فئة جديدة *')}
          </label>
          <SmartInput
            id="cat-nom"
            type="text"
            placeholder={pick('Ex. Accessoires auto', 'مثال: ملحقات السيارات')}
            maxLength={80}
            {...getFieldProps('nom')}
          />
        </div>
        <div className="md:col-span-6 flex flex-col gap-1">
          <label htmlFor="cat-subs" className="font-label text-[12px] font-semibold">
            {pick('Sous-catégories', 'الفئات الفرعية')}
          </label>
          <SmartInput
            id="cat-subs"
            type="text"
            placeholder={pick('Ex. Filtres, Essuie-glaces, Ampoules', 'مثال: مصافي، ماسحات الزجاج، مصابيح')}
            maxLength={180}
            {...getFieldProps('subs')}
          />
        </div>
        <div className="md:col-span-2 md:pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {t('add')}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((c) => {
          const count = products.filter((p) => p.cat === c.nom).length;
          return (
            <article
              key={c.id}
              className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6"
            >
              <div className="flex justify-between items-center gap-2">
                <strong className="font-headline text-[16px] font-semibold text-brand-navy">
                  {trCat(c.nom, lang)}
                </strong>
                <span className="font-mono text-[13px] tabular-nums">
                  {lang === 'ar'
                    ? `${count} منتج`
                    : `${count} produit${count > 1 ? 's' : ''}`}
                </span>
              </div>
              <p className="text-[13px] text-light-on-surface-variant mt-1.5">
                {trCategorySubs(c.subs, lang)}
              </p>
            </article>
          );
        })}
      </div>
    </AppShell>
  );
};

export const UtilisateursView: React.FC = () => {
  const {
    user,
    users,
    addUser,
    toggleUserActive,
    updateUserRole,
    resetUserPassword,
    exportXamppSql,
    go,
  } = useStore();
  const { lang, pick, t } = useLanguage();
  const [profilChoice, setProfilChoice] = useState('Agent Commercial');
  const [profilFilter, setProfilFilter] = useState('Tous');
  const [query, setQuery] = useState('');
  const [userFormErr, setUserFormErr] = useState('');
  const [confirmToggleUser, setConfirmToggleUser] = useState<UserAccount | null>(null);
  const [resetTargetUser, setResetTargetUser] = useState<UserAccount | null>(null);
  const [resetPwdDraft, setResetPwdDraft] = useState('');
  const [resetPwdError, setResetPwdError] = useState<string | null>(null);
  const [resettingPwd, setResettingPwd] = useState(false);

  const isStaffProfile =
    profilChoice === 'Directeur' ||
    profilChoice === 'Agent Commercial' ||
    profilChoice === 'Livreur';

  const userSchema = useMemo<Record<'code' | 'name' | 'email' | 'password', FieldSchema>>(
    () => ({
      code: { rule: 'accountCode', options: { required: false, label: pick('Code compte', 'رمز الحساب') } },
      name: {
        rule: isStaffProfile ? 'personName' : 'entityName',
        options: { label: isStaffProfile ? pick('Nom complet', 'الاسم الكامل') : pick('Raison sociale', 'الاسم التجاري') },
      },
      email: { rule: 'email', options: { label: t('emailCol') } },
      password: { rule: 'passwordStrong', options: { label: pick('Mot de passe', 'كلمة المرور') } },
    }),
    [isStaffProfile, pick, t]
  );

  const {
    values,
    validateAll,
    resetForm,
    getFieldProps,
    isSubmitting,
    setIsSubmitting,
  } = useSmartForm(
    { code: '', name: '', email: '', password: '' },
    userSchema
  );

  if (user.role !== 'Administrateur') {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-error/30 p-8 text-center">
          <h1 className="font-headline text-xl font-bold text-brand-navy">
            {pick('Administration des comptes réservée au Directeur', 'إدارة الحسابات مخصصة لمدير النظام فقط')}
          </h1>
        </div>
      </AppShell>
    );
  }

  const profilTypes = [
    'Tous',
    'Directeur',
    'Agent Commercial',
    'Livreur',
    'Client PVA',
    'Client GL',
    'Client GD',
    'Station S/S GD',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      const generatedCode =
        values.code.trim().toUpperCase() || `USR-${Date.now().toString().slice(-4)}`;
      const role: UserAccount['role'] =
        profilChoice === 'Directeur'
          ? 'Administrateur'
          : profilChoice === 'Agent Commercial'
          ? 'Employé commercial'
          : profilChoice === 'Livreur'
          ? 'Livreur'
          : 'Client';
      const res = await addUser({
        code: generatedCode,
        name: values.name,
        email: values.email,
        tel: '0550 00 00 00',
        password: values.password,
        role,
        profilType: profilChoice,
        annexe: 'Annexe commerciale — Mostaganem (CDS 2278)',
      });
      if (!res.ok) {
        setUserFormErr(res.error || pick('Impossible de créer le compte.', 'تعذر إنشاء الحساب.'));
        return;
      }
      setUserFormErr('');
      resetForm({ code: '', name: '', email: '', password: '' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAdminReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser || resettingPwd) return;
    const check = validateField('passwordStrong', resetPwdDraft, {
      label: pick('Nouveau mot de passe', 'كلمة المرور الجديدة'),
      lang,
    });
    if (!check.valid) {
      setResetPwdError(check.error);
      return;
    }
    setResettingPwd(true);
    try {
      const res = await resetUserPassword(resetTargetUser.id, resetPwdDraft);
      if (!res.ok) {
        setResetPwdError(res.error || pick('Échec de la réinitialisation.', 'تعذرت إعادة التعيين.'));
        return;
      }
      setResetTargetUser(null);
      setResetPwdDraft('');
      setResetPwdError(null);
    } finally {
      setResettingPwd(false);
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      (profilFilter === 'Tous' || u.profilType === profilFilter) &&
      (!query ||
        u.name.toLowerCase().includes(query.toLowerCase()) ||
        u.code.toLowerCase().includes(query.toLowerCase()) ||
        u.email.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick(`Comptes et utilisateurs (${users.length})`, `الحسابات والمستخدمون (${users.length})`)}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Tous les comptes réels du site : Directeur, Agents Commerciaux, Livreurs, Clients PVA/GL/GD et Stations S/S GD.',
              'جميع الحسابات الفعلية للموقع: المدير، الأعوان التجاريون، الموزعون، زبائن PVA/GL/GD ومحطات S/S GD.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => go('database')}
            className="w-full sm:w-auto justify-center px-4 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-light-primary cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              settings_ethernet
            </span>
            <span>{pick('Tester connexion XAMPP', 'اختبار اتصال XAMPP')}</span>
          </button>
          <button
            type="button"
            onClick={exportXamppSql}
            className="w-full sm:w-auto justify-center px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              database
            </span>
            <span>{pick('Exporter SQL (XAMPP / MySQL)', 'تصدير SQL (XAMPP / MySQL)')}</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
      >
        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="u-code" className="font-label text-[12px] font-semibold">
            {pick('Code compte', 'رمز الحساب')}
          </label>
          <SmartInput
            id="u-code"
            type="text"
            placeholder={pick('Ex. EMP-2280', 'مثال: EMP-2280')}
            maxLength={24}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono uppercase"
            {...getFieldProps('code')}
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="u-name" className="font-label text-[12px] font-semibold">
            {isStaffProfile ? pick('Nom complet *', 'الاسم الكامل *') : pick('Raison sociale *', 'الاسم التجاري *')}
          </label>
          <SmartInput
            id="u-name"
            type="text"
            placeholder={
              isStaffProfile
                ? pick('Ex. Adel Mekki', 'مثال: عادل مكي')
                : pick('Ex. PVA Mostaganem', 'مثال: نقطة بيع مستغانم')
            }
            maxLength={120}
            {...getFieldProps('name')}
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="u-email" className="font-label text-[12px] font-semibold">
            {pick('E-mail *', 'البريد الإلكتروني *')}
          </label>
          <SmartInput
            id="u-email"
            type="email"
            placeholder="a.mekki@naftal-service.dz"
            maxLength={160}
            showSuccess
            {...getFieldProps('email')}
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="u-pass" className="font-label text-[12px] font-semibold">
            {pick('Mot de passe *', 'كلمة المرور *')}
          </label>
          <SmartInput
            id="u-pass"
            type="password"
            autoComplete="new-password"
            placeholder={pick('Min. 8 car., maj., chiffre, symbole', '8 أحرف فأكثر + رمز ورقم')}
            maxLength={128}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
            {...getFieldProps('password')}
          />
          <PasswordStrengthMeter password={values.password} />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="u-profil" className="font-label text-[12px] font-semibold">
            {pick('Profil', 'نوع الحساب')}
          </label>
          <select
            id="u-profil"
            value={profilChoice}
            onChange={(e) => setProfilChoice(e.target.value)}
            className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            <option value="Directeur">{pick('Directeur (Admin)', 'المدير (مشرف النظام)')}</option>
            <option value="Agent Commercial">{trProfil('Agent Commercial', lang)}</option>
            <option value="Livreur">{trProfil('Livreur', lang)}</option>
            <option value="Client PVA">{trProfil('Client PVA', lang)}</option>
            <option value="Client GL">{trProfil('Client GL', lang)}</option>
            <option value="Client GD">{trProfil('Client GD', lang)}</option>
            <option value="Station S/S GD">{trProfil('Station S/S GD', lang)}</option>
          </select>
        </div>
        <div className="md:col-span-2 md:pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {pick('+ Créer compte', '+ إنشاء حساب')}
          </button>
        </div>
        {userFormErr && (
          <div role="alert" className="md:col-span-12 text-[13px] text-light-error font-medium">
            {userFormErr}
          </div>
        )}
      </form>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {profilTypes.map((pt) => (
            <button
              key={pt}
              type="button"
              onClick={() => setProfilFilter(pt)}
              className={`px-3 py-1.5 rounded text-[12px] font-label font-semibold border cursor-pointer ${
                profilFilter === pt
                  ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                  : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
              }`}
            >
              {pt === 'Tous' ? t('allMasc') : trProfil(pt, lang)}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={pick('Rechercher par code, nom ou e-mail...', 'بحث بالرمز أو الاسم أو البريد...')}
          aria-label={pick('Rechercher un compte', 'البحث عن حساب')}
          className="w-full sm:w-auto sm:flex-1 sm:min-w-52 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
        />
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto max-h-[540px]">
        <table className="w-full min-w-[820px] text-start border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant sticky top-0">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{pick('Code', 'الرمز')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{pick('Profil', 'الصفة')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{pick('Nom', 'الاسم')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{t('emailCol')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{pick('Authentification', 'المصادقة')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{pick('Rôle', 'الدور')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">{t('statusCol')}</th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                {pick('Sécurité', 'الأمان')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filteredUsers.map((u) => {
              return (
                <tr key={u.id} className="hover:bg-light-surface-container-low">
                  <td className="px-4 py-3 font-mono text-[12px] font-semibold text-brand-navy whitespace-nowrap">
                    <span dir="ltr">
                      {u.code}
                      {u.codeSecondary ? ` / ${u.codeSecondary}` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[12px] font-label font-semibold text-light-on-surface-variant whitespace-nowrap">
                    {trProfil(u.profilType, lang)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-brand-navy text-[13px]">{u.name}</td>
                  <td className="px-4 py-3 text-[13px]">
                    <span dir="ltr">{u.email}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap text-light-on-surface-variant">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-surface-container border border-light-outline-variant text-[11px]">
                      <span className="material-symbols-outlined text-[13px] text-success" aria-hidden="true">
                        verified_user
                      </span>
                      <span>{pick('Haché (scrypt)', 'مشفّر (scrypt)')}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={pick(`Rôle de ${u.name}`, `دور ${u.name}`)}
                      value={u.role}
                      disabled={Boolean(user.code && u.code === user.code)}
                      onChange={(e) => void updateUserRole(u.id, e.target.value as UserAccount['role'])}
                      className="rounded bg-light-surface-container-low border border-light-outline-variant px-2 py-1 text-[12px] disabled:opacity-60"
                    >
                      <option value="Administrateur">{trRole('Administrateur', lang)}</option>
                      <option value="Employé commercial">{trRole('Employé commercial', lang)}</option>
                      <option value="Livreur">{trRole('Livreur', lang)}</option>
                      <option value="Client">{trRole('Client', lang)}</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={Boolean(user.code && u.code === user.code)}
                      onClick={() => {
                        if (u.actif) {
                          setConfirmToggleUser(u);
                        } else {
                          void toggleUserActive(u.id);
                        }
                      }}
                      className={`px-3 py-1 rounded border font-label text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                        u.actif
                          ? 'bg-success text-light-on-primary border-success'
                          : 'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant'
                      }`}
                    >
                      {u.actif ? pick('Actif', 'نشط') : pick('Désactivé', 'معطل')}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTargetUser(u);
                        setResetPwdDraft('');
                        setResetPwdError(null);
                      }}
                      className="px-2.5 py-1 rounded border border-brand-navy text-brand-navy font-label text-[11px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer"
                    >
                      {pick('Réinitialiser MdP', 'تغيير كلمة المرور')}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {resetTargetUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pick('Réinitialisation sécurisée du mot de passe', 'إعادة تعيين كلمة المرور بأمان')}
          className="fixed inset-0 z-50 bg-brand-navy/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmAdminReset}
            noValidate
            className="w-full max-w-md rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-brand-navy">
                  {pick('Réinitialiser le mot de passe', 'إعادة تعيين كلمة المرور')}
                </h2>
                <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                  {resetTargetUser.name} ({resetTargetUser.code})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTargetUser(null)}
                className="text-light-on-surface-variant hover:text-brand-navy cursor-pointer"
                aria-label={pick('Fermer', 'إغلاق')}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="admin-reset-pwd" className="font-label text-[12px] font-semibold">
                {pick('Nouveau mot de passe fort *', 'كلمة المرور القوية الجديدة *')}
              </label>
              <input
                id="admin-reset-pwd"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={resetPwdDraft}
                onChange={(e) => {
                  setResetPwdDraft(e.target.value);
                  setResetPwdError(null);
                }}
                placeholder={pick('Min. 8 caractères, maj., min., chiffre, symbole', '8 أحرف على الأقل مع رقم ورمز')}
                className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              />
              <PasswordStrengthMeter password={resetPwdDraft} />
              <FieldFeedback error={resetPwdError} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTargetUser(null)}
                className="px-4 py-2 rounded border border-light-outline-variant text-[13px] font-label cursor-pointer"
              >
                {pick('Annuler', 'إلغاء')}
              </button>
              <button
                type="submit"
                disabled={resettingPwd}
                className="px-4 py-2 rounded bg-brand-navy text-light-on-primary text-[13px] font-label font-semibold disabled:opacity-60 cursor-pointer"
              >
                {pick('Appliquer', 'تأكيد التغيير')}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmToggleUser !== null}
        tone="danger"
        title={pick('Désactiver ce compte utilisateur ?', 'تعطيل حساب المستخدم هذا؟')}
        description={
          confirmToggleUser
            ? pick(
                `Le compte ${confirmToggleUser.name} (${confirmToggleUser.code}) ne pourra plus se connecter tant qu’il reste désactivé.`,
                `لن يتمكن الحساب ${confirmToggleUser.name} (${confirmToggleUser.code}) من تسجيل الدخول ما دام معطلاً.`
              )
            : ''
        }
        confirmLabel={pick('Désactiver le compte', 'تعطيل الحساب')}
        onCancel={() => setConfirmToggleUser(null)}
        onConfirm={() => {
          if (confirmToggleUser) void toggleUserActive(confirmToggleUser.id);
          setConfirmToggleUser(null);
        }}
      />
    </AppShell>
  );
};

const PERMISSION_KEYS = [
  'valider_commandes',
  'gerer_stocks',
  'affecter_livreurs',
  'gerer_catalogue',
  'gerer_utilisateurs',
  'traiter_reclamations',
] as const;

export const RolesView: React.FC = () => {
  const { user, roles, toggleRolePermission } = useStore();
  const { lang, pick } = useLanguage();

  if (user.role !== 'Administrateur') {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-error/30 p-8 text-center">
          <h1 className="font-headline text-xl font-bold text-brand-navy">
            {pick('Gestion des rôles réservée à la Direction', 'إدارة الصلاحيات مخصصة للمدير فقط')}
          </h1>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick('Rôles et permissions', 'الأدوار والصلاحيات')}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">
          {pick('Matrice des accès par rôle.', 'مصفوفة صلاحيات الوصول حسب الدور.')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {roles.map((r) => (
          <article
            key={r.id}
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4"
          >
            <div>
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {trRole(r.nom, lang)}
              </h2>
              <p className="text-[13px] text-light-on-surface-variant mt-1">
                {trRoleDesc(r.id, r.description, lang)}
              </p>
            </div>
            <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2.5">
              {PERMISSION_KEYS.map((key) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-2 text-[13px] cursor-pointer"
                >
                  <span>{trPerm(key, lang)}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(r.permissions[key])}
                    onChange={() => void toggleRolePermission(r.id, key)}
                    className="w-4 h-4 accent-brand-navy rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
};

export const AnnexesView: React.FC = () => {
  const { annexes, depots, addAnnexe, go } = useStore();
  const { lang, pick } = useLanguage();
  const annexeSchema = useMemo<
    Record<'nom' | 'adresse' | 'depotsInput' | 'responsable' | 'telephone', FieldSchema>
  >(
    () => ({
      nom: { rule: 'entityName', options: { label: pick("Nom de l'annexe", 'اسم الملحقة') } },
      adresse: { rule: 'address', options: { label: pick('Adresse', 'العنوان') } },
      depotsInput: { rule: 'entityName', options: { required: false, maxLength: 200, label: pick('Dépôts', 'المستودعات') } },
      responsable: { rule: 'personName', options: { label: pick('Responsable', 'المسؤول') } },
      telephone: { rule: 'phone', options: { label: pick('Téléphone', 'الهاتف') } },
    }),
    [pick]
  );
  const { values, validateAll, resetForm, getFieldProps, isSubmitting, setIsSubmitting } =
    useSmartForm(
      { nom: '', adresse: '', depotsInput: '', responsable: '', telephone: '' },
      annexeSchema
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      await addAnnexe({
        nom: values.nom,
        adresse: values.adresse,
        depots: values.depotsInput
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean),
        responsable: values.responsable,
        telephone: values.telephone,
      });
      resetForm({ nom: '', adresse: '', depotsInput: '', responsable: '', telephone: '' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const regionCounts = ['Mostaganem', 'Oran', 'SBA', 'Relizane', 'Alger'].map((reg) => ({
    reg,
    count: depots.filter((d) => d.region === reg).length,
  }));

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Annexes et dépôts', 'الملحقات والمستودعات')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              `Structure régionale NAFTAL SERVICE — ${depots.length} stations S/S GD rattachées.`,
              `الهيكلة الجهوية نفطال سيرفيس — ${depots.length} محطة S/S GD تابعة.`
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => go('depots')}
          className="px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
        >
          {pick(`Voir les ${depots.length} stations S/S GD`, `عرض محطات S/S GD (${depots.length})`)}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {regionCounts.map((rc) => (
          <article
            key={rc.reg}
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4"
          >
            <div className="text-[12px] font-label font-semibold text-light-on-surface-variant">
              {trRegion(rc.reg, lang)}
            </div>
            <div className="font-headline text-[24px] font-bold text-brand-navy mt-1 tabular-nums">
              {rc.count}
            </div>
          </article>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {annexes.map((a) => (
          <article
            key={a.id}
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-2"
          >
            <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
              {trAnnexe(a.nom, lang)}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant">{a.adresse}</p>
            <div className="text-[13px]">
              <strong>{pick('Dépôts :', 'المستودعات :')}</strong>{' '}
              {a.depots.join(' · ') || pick('Aucun', 'لا يوجد')}
            </div>
            <div className="text-[12px] text-light-on-surface-variant">
              {pick('Responsable :', 'المسؤول :')} {a.responsable} · {pick('Tél.', 'الهاتف')}{' '}
              <span dir="ltr">{a.telephone}</span>
            </div>
          </article>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-start"
      >
        <h2 className="md:col-span-2 font-headline text-[18px] font-semibold text-brand-navy">
          {pick('Ajouter une annexe commerciale', 'إضافة ملحقة تجارية')}
        </h2>
        <SmartInput
          id="ann-nom"
          type="text"
          placeholder={pick("Nom de l'annexe *", 'اسم الملحقة *')}
          maxLength={140}
          {...getFieldProps('nom')}
        />
        <SmartInput
          id="ann-addr"
          type="text"
          placeholder={pick('Adresse *', 'العنوان *')}
          maxLength={255}
          {...getFieldProps('adresse')}
        />
        <SmartInput
          id="ann-depots"
          type="text"
          placeholder={pick('Dépôts (séparés par une virgule)', 'المستودعات (مفصولة بفاصلة)')}
          maxLength={200}
          {...getFieldProps('depotsInput')}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <SmartInput
            id="ann-resp"
            type="text"
            placeholder={pick('Responsable *', 'المسؤول *')}
            maxLength={120}
            {...getFieldProps('responsable')}
          />
          <SmartInput
            id="ann-tel"
            type="tel"
            placeholder={pick('Téléphone (045 21 44 80) *', 'الهاتف (045 21 44 80) *')}
            maxLength={16}
            showSuccess
            {...getFieldProps('telephone')}
          />
        </div>
        <div className="md:col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {pick("Enregistrer l'annexe", 'حفظ الملحقة')}
          </button>
        </div>
      </form>
    </AppShell>
  );
};

export const ProfilView: React.FC = () => {
  const { user, updateProfile, changePassword, resetDemoData, go } = useStore();
  const { lang, pick, t } = useLanguage();
  const [pwdError, setPwdError] = useState('');
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);

  const isPersonProfile = user.role !== 'Client' || !user.profilType?.includes('Station');
  const profileSchema = useMemo<
    Record<'name' | 'email' | 'telephone' | 'adresse' | 'annexe', FieldSchema>
  >(
    () => ({
      name: {
        rule: isPersonProfile ? 'personName' : 'entityName',
        options: { label: isPersonProfile ? pick('Nom complet', 'الاسم الكامل') : pick('Raison sociale', 'الاسم التجاري') },
      },
      email: { rule: 'email', options: { label: t('emailCol') } },
      telephone: { rule: 'phone', options: { label: pick('Téléphone', 'الهاتف') } },
      adresse: { rule: 'address', options: { required: false, label: pick('Adresse', 'العنوان') } },
      annexe: { rule: 'entityName', options: { label: pick('Annexe', 'الملحقة') } },
    }),
    [isPersonProfile, pick, t]
  );

  const profileForm = useSmartForm(
    {
      name: user.name,
      email: user.email,
      telephone: user.telephone,
      adresse: user.adresse || '',
      annexe: user.annexe,
    },
    profileSchema
  );

  const pwdSchema = useMemo<Record<'currentPwd' | 'newPwd' | 'confirmNewPwd', FieldSchema>>(
    () => ({
      currentPwd: { rule: 'passwordLogin', options: { label: pick('Mot de passe actuel', 'كلمة المرور الحالية') } },
      newPwd: { rule: 'passwordStrong', options: { label: pick('Nouveau mot de passe', 'كلمة المرور الجديدة') } },
      confirmNewPwd: {
        rule: 'confirmPassword',
        options: (vals) => ({ matchValue: vals.newPwd, label: pick('Confirmation', 'تأكيد كلمة المرور') }),
      },
    }),
    [pick]
  );

  const pwdForm = useSmartForm(
    { currentPwd: '', newPwd: '', confirmNewPwd: '' },
    pwdSchema
  );

  useEffect(() => {
    profileForm.resetForm({
      name: user.name,
      email: user.email,
      telephone: user.telephone,
      adresse: user.adresse || '',
      annexe: user.annexe,
    });
  }, [user.code, user.name, user.email, user.telephone, user.annexe, user.adresse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.isSubmitting) return;
    if (!profileForm.validateAll()) return;
    profileForm.setIsSubmitting(true);
    try {
      await updateProfile({
        ...user,
        name: profileForm.values.name,
        email: profileForm.values.email,
        telephone: profileForm.values.telephone,
        annexe: profileForm.values.annexe,
        adresse: profileForm.values.adresse,
      });
    } finally {
      profileForm.setIsSubmitting(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.isSubmitting) return;
    if (!pwdForm.validateAll()) return;
    pwdForm.setIsSubmitting(true);
    try {
      const res = await changePassword(pwdForm.values.currentPwd, pwdForm.values.newPwd);
      if (!res.ok) {
        setPwdError(res.error || pick('Erreur lors du changement de mot de passe.', 'خطأ أثناء تغيير كلمة المرور.'));
      } else {
        setPwdError('');
        pwdForm.resetForm({ currentPwd: '', newPwd: '', confirmNewPwd: '' });
      }
    } finally {
      pwdForm.setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick('Mon profil', 'ملفي الشخصي')}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">
          {pick('Compte', 'الحساب')} {trProfil(user.profilType || user.role, lang)}
          {user.code ? (
            <>
              {' · '}
              {pick('Identifiant', 'المعرف')} <span dir="ltr">{user.code}</span>
            </>
          ) : null}
          .
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4"
        >
          <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
            {pick('Informations du compte', 'معلومات الحساب')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px] p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
            <div>
              <span className="text-light-on-surface-variant block text-[11px]">
                {pick('Code compte', 'رمز الحساب')}
              </span>
              <strong className="font-mono text-brand-navy" dir="ltr">{user.code || '—'}</strong>
            </div>
            <div>
              <span className="text-light-on-surface-variant block text-[11px]">
                {pick('Profil', 'الصفة')}
              </span>
              <strong className="text-brand-navy">
                {trProfil(user.profilType || user.role, lang)}
              </strong>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="p-name" className="font-label text-[12px] font-semibold">
              {isPersonProfile ? pick('Nom complet *', 'الاسم الكامل *') : pick('Raison sociale *', 'الاسم التجاري *')}
            </label>
            <SmartInput id="p-name" type="text" maxLength={120} {...profileForm.getFieldProps('name')} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="p-email" className="font-label text-[12px] font-semibold">
              {pick('E-mail *', 'البريد الإلكتروني *')}
            </label>
            <SmartInput
              id="p-email"
              type="email"
              maxLength={160}
              showSuccess
              {...profileForm.getFieldProps('email')}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="p-tel" className="font-label text-[12px] font-semibold">
              {pick('Téléphone *', 'الهاتف *')}
            </label>
            <SmartInput
              id="p-tel"
              type="tel"
              maxLength={16}
              showSuccess
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              {...profileForm.getFieldProps('telephone')}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="p-adresse" className="font-label text-[12px] font-semibold">
              {pick('Adresse', 'العنوان')}
            </label>
            <SmartInput id="p-adresse" type="text" maxLength={255} {...profileForm.getFieldProps('adresse')} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="p-annexe" className="font-label text-[12px] font-semibold">
              {pick('Annexe *', 'الملحقة *')}
            </label>
            <SmartInput id="p-annexe" type="text" maxLength={140} {...profileForm.getFieldProps('annexe')} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {user.role === 'Administrateur' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => go('database')}
                  className="px-4 py-2 rounded border border-brand-navy text-[13px] font-label font-semibold text-brand-navy hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
                >
                  {pick('Configuration BDD (XAMPP)', 'إعداد قاعدة البيانات (XAMPP)')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetDemo(true)}
                  className="px-4 py-2 rounded border border-light-outline-variant text-[13px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer"
                >
                  {pick('Réinitialiser les données démo', 'إعادة ضبط البيانات التجريبية')}
                </button>
              </div>
            )}
            <button
              type="submit"
              disabled={profileForm.isSubmitting}
              className="px-6 py-2.5 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary disabled:opacity-60 cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        </form>

        <form
          onSubmit={handlePasswordChange}
          noValidate
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4"
        >
          <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
            {pick('Sécurité & mot de passe', 'الأمان وكلمة المرور')}
          </h2>
          <p className="text-[13px] text-light-on-surface-variant">
            {pick(
              `Modifiez le mot de passe utilisé pour vous connecter à ce compte (${user.code || user.email}).`,
              `قم بتغيير كلمة المرور المستخدمة لتسجيل الدخول إلى هذا الحساب (${user.code || user.email}).`
            )}
          </p>
          <div className="flex flex-col gap-1">
            <label htmlFor="pwd-current" className="font-label text-[12px] font-semibold">
              {pick('Mot de passe actuel *', 'كلمة المرور الحالية *')}
            </label>
            <SmartInput
              id="pwd-current"
              type="password"
              autoComplete="current-password"
              {...pwdForm.getFieldProps('currentPwd')}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="pwd-new" className="font-label text-[12px] font-semibold">
              {pick('Nouveau mot de passe *', 'كلمة المرور الجديدة *')}
            </label>
            <SmartInput
              id="pwd-new"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              {...pwdForm.getFieldProps('newPwd')}
            />
            <PasswordStrengthMeter password={pwdForm.values.newPwd} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="pwd-confirm" className="font-label text-[12px] font-semibold">
              {pick('Confirmer le nouveau mot de passe *', 'تأكيد كلمة المرور الجديدة *')}
            </label>
            <SmartInput
              id="pwd-confirm"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              showSuccess
              {...pwdForm.getFieldProps('confirmNewPwd')}
            />
          </div>
          {pwdError && (
            <div role="alert" className="p-3 rounded bg-light-error-container text-light-on-error-container text-[13px]">
              {pwdError}
            </div>
          )}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={pwdForm.isSubmitting}
              className="px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
            >
              {pick('Mettre à jour le mot de passe', 'تحديث كلمة المرور')}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmResetDemo}
        tone="danger"
        title={pick('Réinitialiser les données de démonstration ?', 'إعادة ضبط البيانات التجريبية؟')}
        description={pick(
          'Toutes les commandes, utilisateurs créés et modifications locales stockées dans le navigateur seront remplacées par le jeu de données initial CDS 2278.',
          'سيتم استبدال جميع الطلبيات والمستخدمين والتعديلات المحلية المحفوظة في المتصفح بالبيانات الأولية للمركز CDS 2278.'
        )}
        confirmLabel={pick('Réinitialiser', 'إعادة الضبط')}
        onCancel={() => setConfirmResetDemo(false)}
        onConfirm={() => {
          setConfirmResetDemo(false);
          void resetDemoData();
        }}
      />
    </AppShell>
  );
};

export const ProduitFormView: React.FC = () => {
  const { categories, addProduct, go } = useStore();
  const { lang, pick } = useLanguage();
  const [cat, setCat] = useState(categories[0]?.nom ?? 'Lubrifiants');
  const [icon, setIcon] = useState('oil_barrel');
  const [desc, setDesc] = useState('');
  const [descError, setDescError] = useState<string | null>(null);

  const productSchema = useMemo<
    Record<'nom' | 'ref' | 'sub' | 'prix' | 'unite' | 'stock' | 'image', FieldSchema>
  >(
    () => ({
      nom: { rule: 'entityName', options: { label: pick('Nom du produit', 'اسم المنتج') } },
      ref: { rule: 'productRef', options: { label: pick('Référence', 'المرجع') } },
      sub: { rule: 'entityName', options: { required: false, label: pick('Sous-catégorie', 'الفئة الفرعية') } },
      prix: { rule: 'amount', options: { min: 1, max: 100000000, label: pick('Prix (DA)', 'السعر (د.ج)') } },
      unite: { rule: 'entityName', options: { required: false, label: pick('Unité', 'الوحدة') } },
      stock: { rule: 'integer', options: { min: 0, max: 1000000, label: pick('Stock initial', 'المخزون الأولي') } },
      image: { rule: 'url', options: { required: false, label: pick('URL photo', 'رابط الصورة') } },
    }),
    [pick]
  );

  const { values, validateAll, getFieldProps, isSubmitting, setIsSubmitting } = useSmartForm(
    {
      nom: '',
      ref: '',
      sub: 'Huiles moteur',
      prix: '3500',
      unite: 'Bidon 5L',
      stock: '50',
      image: '',
    },
    productSchema
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    const descCheck = validateField('entityName', desc, {
      required: false,
      maxLength: 600,
      label: pick('Description', 'الوصف'),
      lang,
    });
    if (!descCheck.valid) {
      setDescError(descCheck.error);
      return;
    }
    setDescError(null);
    setIsSubmitting(true);
    try {
      await addProduct({
        cds: '2278',
        nom: values.nom,
        ref: values.ref.toUpperCase(),
        cat,
        sub: values.sub || 'Standard',
        prix: Math.max(1, Number(values.prix) || 1),
        unite: values.unite || 'Unité',
        stock: Math.max(0, Number(values.stock) || 0),
        stockComptable: Math.max(0, Number(values.stock) || 0),
        icon,
        image: values.image.trim() || getCategoryImage(cat),
        desc: descCheck.normalized || 'Produit commercialisé par NAFTAL SERVICE Mostaganem.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl">
        <button
          type="button"
          onClick={() => go('catalogue')}
          className="inline-flex items-center gap-1 font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px] rtl-flip" aria-hidden="true">
            arrow_back
          </span>
          <span>{pick('Catalogue', 'الكتالوج')}</span>
        </button>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy mt-2">
          {pick('Ajouter un produit', 'إضافة منتج جديد')}
        </h1>
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-4 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-start"
        >
          <SmartInput
            id="pf-nom"
            type="text"
            placeholder={pick('Nom du produit *', 'اسم المنتج *')}
            maxLength={140}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
            {...getFieldProps('nom')}
          />
          <SmartInput
            id="pf-ref"
            type="text"
            placeholder={pick('Référence (ex. NAF-15W40-5L) *', 'المرجع (مثال: NAF-15W40-5L) *')}
            maxLength={40}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px] font-mono uppercase"
            {...getFieldProps('ref')}
          />
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label={pick('Catégorie', 'الفئة')}
            className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.nom}>
                {trCat(c.nom, lang)}
              </option>
            ))}
          </select>
          <SmartInput
            id="pf-sub"
            type="text"
            placeholder={pick('Sous-catégorie', 'الفئة الفرعية')}
            maxLength={80}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
            {...getFieldProps('sub')}
          />
          <SmartInput
            id="pf-prix"
            type="text"
            placeholder={pick('Prix (DA) *', 'السعر (د.ج) *')}
            maxLength={12}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px] font-mono"
            {...getFieldProps('prix')}
          />
          <SmartInput
            id="pf-unite"
            type="text"
            placeholder={pick('Unité (ex. Bidon 5L)', 'الوحدة (مثال: عبوة 5 لتر)')}
            maxLength={40}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
            {...getFieldProps('unite')}
          />
          <SmartInput
            id="pf-stock"
            type="text"
            placeholder={pick('Stock initial', 'المخزون الأولي')}
            maxLength={7}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px] font-mono"
            {...getFieldProps('stock')}
          />
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            aria-label={pick('Icône produit', 'أيقونة المنتج')}
            className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
          >
            <option value="oil_barrel">{pick('Lubrifiant / Bidon', 'زيوت / عبوة')}</option>
            <option value="tire_repair">{pick('Pneumatique', 'إطار مطاطي')}</option>
            <option value="propane_tank">{pick('Bouteille GPL', 'قارورة غاز')}</option>
            <option value="battery_charging_full">{pick('Batterie', 'بطارية')}</option>
            <option value="water_drop">{pick('Liquide', 'سائل')}</option>
            <option value="local_gas_station">{pick('Carburant', 'وقود')}</option>
          </select>
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-9">
              <SmartInput
                id="pf-image"
                type="url"
                placeholder={pick(
                  'URL photo produit (optionnel — sinon photo studio de la catégorie)',
                  'رابط صورة المنتج (اختياري — وإلا تُستخدم صورة الفئة)'
                )}
                className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
                {...getFieldProps('image')}
              />
            </div>
            <div className="sm:col-span-3 flex items-center gap-2">
              <img
                src={
                  validateField('url', values.image, { required: false, lang }).valid && values.image.trim()
                    ? values.image.trim()
                    : getCategoryImage(cat)
                }
                alt={pick('Aperçu produit', 'معاينة المنتج')}
                referrerPolicy="no-referrer"
                className="w-16 h-12 rounded border border-light-outline-variant object-cover bg-light-surface-container-low"
              />
              <span className="text-[11px] text-light-on-surface-variant">
                {pick('Aperçu', 'معاينة')}
              </span>
            </div>
          </div>
          <div className="md:col-span-2 flex flex-col gap-0.5">
            <textarea
              dir="auto"
              value={desc}
              maxLength={600}
              onChange={(e) => {
                const clean = sanitizeByRule('entityName', e.target.value);
                setDesc(clean);
                const check = validateField('entityName', clean, {
                  required: false,
                  maxLength: 600,
                  label: pick('Description', 'الوصف'),
                  lang,
                });
                setDescError(check.error);
              }}
              placeholder={pick('Description technique du produit', 'الوصف التقني للمنتج')}
              rows={3}
              className={getValidationInputClass(
                'w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]',
                Boolean(descError),
                false
              )}
            />
            <FieldFeedback error={descError} />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="md:col-span-2 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {pick('Enregistrer dans le catalogue', 'حفظ في الكتالوج')}
          </button>
        </form>
      </div>
    </AppShell>
  );
};
