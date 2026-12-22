import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  trAuditAction,
  trCat,
  trPaymentMethod,
  trRole,
  trSupplierStatus,
} from '../i18n/domain';
import { AppShell } from '../components/Shells';
import { StatusBadge } from '../components/StatusBadge';
import { SmartInput } from '../components/FormControls';
import { FieldSchema, useSmartForm } from '../hooks/useSmartForm';
import { downloadCsv } from '../utils/formatters';
import { filterPaymentsForUser, isClientRole, isStaffRole } from '../utils/rbac';

export const PaiementsView: React.FC = () => {
  const { user, payments, orders, recordPayment, go } = useStore();
  const { lang, fmtDA, pick } = useLanguage();
  const [filterMethod, setFilterMethod] = useState('Tous');
  const [methodPick, setMethodPick] = useState<Record<string, string>>({});

  if (user.role === 'Livreur' || user.role === 'Visiteur') {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-error/30 p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-headline text-xl font-bold text-brand-navy">
            {pick('Accès financier restreint', 'وصول مالي مقيد')}
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            {pick(
              "Les encaissements et données financières ne sont pas accessibles pour ce profil.",
              'البيانات المالية والمدفوعات غير متاحة لهذا الحساب.'
            )}
          </p>
        </div>
      </AppShell>
    );
  }

  const visiblePayments = filterPaymentsForUser(payments, orders, user);

  const filtered = visiblePayments.filter(
    (p) => filterMethod === 'Tous' || p.methode === filterMethod
  );

  const totalPaid = visiblePayments
    .filter((p) => p.statut === 'payee')
    .reduce((s, p) => s + p.montant, 0);
  const totalPending = visiblePayments
    .filter((p) => p.statut === 'en_attente')
    .reduce((s, p) => s + p.montant, 0);

  const exportPaymentsCsv = () => {
    downloadCsv(
      'naftal-historique-paiements.csv',
      [
        pick('Reference', 'المرجع'),
        pick('Commande', 'الطلبية'),
        pick('Client', 'الزبون'),
        pick('Date', 'التاريخ'),
        pick('Methode', 'طريقة الدفع'),
        pick('Montant_DA', 'المبلغ_دج'),
        pick('Statut', 'الحالة'),
      ],
      filtered.map((p) => [
        p.reference,
        p.orderId,
        p.client,
        p.date,
        trPaymentMethod(p.methode, lang),
        p.montant,
        p.statut,
      ])
    );
  };

  const canValidatePayment = isStaffRole(user);

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {isClientRole(user)
              ? pick('Historique de mes paiements', 'سجل مدفوعاتي')
              : pick('Paiements & Encaissements', 'المدفوعات والتحصيل')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Suivi des règlements par virement, chèque certifié, carte CIB/Edahabia ou espèces.',
              'متابعة التسويات عبر التحويل البنكي، الصك المصادق عليه، بطاقة CIB/الذهبية أو الدفع نقداً.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={exportPaymentsCsv}
            className="px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            {pick('Exporter Excel (.csv)', 'تصدير Excel (.csv)')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 cursor-pointer"
          >
            {pick('Imprimer / PDF', 'طباعة / PDF')}
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick('Total réglé', 'إجمالي المدفوع')}
          </div>
          <div className="font-headline text-[24px] font-bold text-success mt-1 tabular-nums">
            {fmtDA(totalPaid)}
          </div>
        </article>
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick("En attente d'encaissement", 'في انتظار التحصيل')}
          </div>
          <div className="font-headline text-[24px] font-bold text-brand-navy mt-1 tabular-nums">
            {fmtDA(totalPending)}
          </div>
        </article>
        <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick('Transactions enregistrées', 'المعاملات المسجلة')}
          </div>
          <div className="font-headline text-[28px] font-bold text-brand-navy mt-1 tabular-nums">
            {visiblePayments.length}
          </div>
        </article>
      </section>

      <div className="no-print rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
        <label htmlFor="pay-method-filter" className="font-label text-[12px] font-semibold">
          {pick('Mode de paiement :', 'طريقة الدفع :')}
        </label>
        <select
          id="pay-method-filter"
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="w-full sm:w-auto rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 text-[13px]"
        >
          <option value="Tous">{pick('Tous les modes', 'جميع طرق الدفع')}</option>
          <option value="Virement bancaire">{trPaymentMethod('Virement bancaire', lang)}</option>
          <option value="Chèque certifié">{trPaymentMethod('Chèque certifié', lang)}</option>
          <option value="CIB / Edahabia">{trPaymentMethod('CIB / Edahabia', lang)}</option>
          <option value="Espèces (à la livraison)">{trPaymentMethod('Espèces (à la livraison)', lang)}</option>
        </select>
      </div>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-[14px] text-light-on-surface-variant">
            {pick('Aucun paiement enregistré pour ce filtre.', 'لا توجد مدفوعات مسجلة لهذا الفلتر.')}
          </div>
        ) : (
          <table className="w-full min-w-[760px] text-start border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Réf. Paiement', 'مرجع الدفع')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Commande', 'الطلبية')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Client', 'الزبون')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Date', 'التاريخ')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Méthode', 'الطريقة')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                  {pick('Montant TTC', 'المبلغ شامل الرسوم')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Statut', 'الحالة')}
                </th>
                <th scope="col" className="px-4 py-3 no-print">
                  <span className="sr-only">{pick('Actions', 'الإجراءات')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filtered.map((pay) => {
                const linkedOrder = orders.find((o) => o.id === pay.orderId);
                return (
                  <tr key={pay.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3 font-mono text-[12px] font-semibold text-brand-navy whitespace-nowrap" dir="ltr">
                      {pay.reference}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap" dir="ltr">
                      <button
                        type="button"
                        onClick={() => go('facture', { orderId: pay.orderId })}
                        className="text-brand-navy font-semibold hover:underline cursor-pointer"
                      >
                        {pay.orderId}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-[13px]">{pay.client}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap" dir="ltr">
                      {pay.date}
                    </td>
                    <td className="px-4 py-3 text-[13px]">{trPaymentMethod(pay.methode, lang)}</td>
                    <td className="px-4 py-3 font-mono text-[13px] font-bold text-end tabular-nums whitespace-nowrap">
                      {fmtDA(pay.montant)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={pay.statut} />
                    </td>
                    <td className="px-4 py-3 text-end no-print">
                      <div className="inline-flex items-center gap-2">
                        {pay.statut === 'en_attente' &&
                          canValidatePayment &&
                          linkedOrder?.statut !== 'refusee' && (
                            <>
                              <select
                                aria-label={pick(`Mode de règlement ${pay.orderId}`, `طريقة التسوية ${pay.orderId}`)}
                                value={methodPick[pay.orderId] || pay.methode}
                                onChange={(e) =>
                                  setMethodPick((prev) => ({
                                    ...prev,
                                    [pay.orderId]: e.target.value,
                                  }))
                                }
                                className="rounded bg-light-surface-container-low border border-light-outline-variant px-2 py-1 text-[11px]"
                              >
                                <option value="Virement bancaire">{trPaymentMethod('Virement bancaire', lang)}</option>
                                <option value="Chèque certifié">{trPaymentMethod('Chèque certifié', lang)}</option>
                                <option value="CIB / Edahabia">{trPaymentMethod('CIB / Edahabia', lang)}</option>
                                <option value="Espèces (à la livraison)">{trPaymentMethod('Espèces (à la livraison)', lang)}</option>
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void recordPayment(pay.orderId, methodPick[pay.orderId] || pay.methode)
                                }
                                className="px-2.5 py-1 rounded bg-success text-light-on-primary font-label text-[11px] font-semibold hover:brightness-95 cursor-pointer whitespace-nowrap"
                              >
                                {pick('Valider paiement', 'تأكيد الدفع')}
                              </button>
                            </>
                          )}
                        <button
                          type="button"
                          onClick={() => go('facture', { orderId: pay.orderId })}
                          className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-[11px] font-semibold text-brand-navy hover:bg-light-surface-container cursor-pointer whitespace-nowrap"
                        >
                          {pick('Facture QR', 'فاتورة QR')}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </AppShell>
  );
};

export const AvisView: React.FC = () => {
  const { user, reviews, products, addReview, go } = useStore();
  const { lang, pick } = useLanguage();
  const [selectedProdId, setSelectedProdId] = useState<string>(String(products[0]?.id ?? 'service'));
  const [rating, setRating] = useState<number>(5);
  const canPostReview = user.role !== 'Visiteur' && user.role !== 'Livreur';

  const reviewSchema = useMemo<Record<'comment', FieldSchema>>(
    () => ({
      comment: {
        rule: 'requiredText',
        options: { minLength: 3, maxLength: 600, label: pick('Commentaire', 'التعليق') },
      },
    }),
    [pick]
  );
  const { values, validateAll, resetForm, getFieldProps, isSubmitting, setIsSubmitting } =
    useSmartForm({ comment: '' }, reviewSchema);

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPostReview || isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      if (selectedProdId === 'service') {
        await addReview({
          productName: pick('Service Commercial NAFTAL Mostaganem', 'المصلحة التجارية نفطال مستغانم'),
          rating,
          comment: values.comment,
        });
      } else {
        const prod = products.find((p) => String(p.id) === selectedProdId);
        await addReview({
          productId: prod?.id,
          productName: prod?.nom || pick('Produit NAFTAL', 'منتج نفطال'),
          rating,
          comment: values.comment,
        });
      }
      resetForm({ comment: '' });
      setRating(5);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Avis clients & Évaluations', 'آراء وتقييمات الزبائن')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              "Retours d'expérience sur la qualité des produits CDS 2278 et des livraisons.",
              'انطباعات الزبائن حول جودة منتجات المركز التجاري CDS 2278 وخدمات التوصيل.'
            )}
          </p>
        </div>
        <div className="w-full sm:w-auto rounded-lg bg-brand-navy text-light-on-primary px-4 sm:px-5 py-3 flex items-center gap-3">
          <span className="font-headline text-[28px] font-bold text-brand-gold tabular-nums" dir="ltr">
            {avgRating}/5
          </span>
          <div className="text-[12px]">
            <div className="font-semibold">{pick('Note moyenne globale', 'المعدل العام للتقييم')}</div>
            <div className="text-light-inverse-primary">
              {lang === 'ar' ? `${reviews.length} تقييم منشور` : `${reviews.length} avis publiés`}
            </div>
          </div>
        </div>
      </div>

      {canPostReview ? (
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
      >
        <div className="md:col-span-4 flex flex-col gap-1">
          <label htmlFor="av-prod" className="font-label text-[12px] font-semibold">
            {pick('Produit ou service évalué', 'المنتج أو الخدمة المقيّمة')}
          </label>
          <select
            id="av-prod"
            value={selectedProdId}
            onChange={(e) => setSelectedProdId(e.target.value)}
            className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            <option value="service">
              {pick('Service Commercial & Livraison NAFTAL', 'المصلحة التجارية والتوصيل نفطال')}
            </option>
            {products.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nom} ({p.ref})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="av-rate" className="font-label text-[12px] font-semibold">
            {pick('Note (1 à 5)', 'التقييم (1 إلى 5)')}
          </label>
          <select
            id="av-rate"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            <option value={5}>★★★★★ (5/5)</option>
            <option value={4}>★★★★☆ (4/5)</option>
            <option value={3}>★★★☆☆ (3/5)</option>
            <option value={2}>★★☆☆☆ (2/5)</option>
            <option value={1}>★☆☆☆☆ (1/5)</option>
          </select>
        </div>

        <div className="md:col-span-4 flex flex-col gap-1">
          <label htmlFor="av-comment" className="font-label text-[12px] font-semibold">
            {pick('Votre commentaire *', 'تعليقك *')}
          </label>
          <SmartInput
            id="av-comment"
            type="text"
            placeholder={pick(
              'Partagez votre avis sur le produit ou la livraison...',
              'شاركنا رأيك حول المنتج أو خدمة التوصيل...'
            )}
            maxLength={600}
            showSuccess
            {...getFieldProps('comment')}
          />
        </div>

        <div className="md:col-span-2 md:pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {pick("Publier l'avis", 'نشر التقييم')}
          </button>
        </div>
      </form>
      ) : (
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] text-light-on-surface-variant">
            {pick(
              'Connectez-vous avec votre compte client pour publier un avis vérifié.',
              'سجل الدخول بحساب الزبون لنشر تقييم موثق.'
            )}
          </span>
          {user.role === 'Visiteur' && (
            <button
              type="button"
              onClick={() => go('connexion')}
              className="px-4 py-1.5 rounded bg-brand-navy text-light-on-primary text-[12px] font-label font-semibold cursor-pointer"
            >
              {pick('Connexion', 'تسجيل الدخول')}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-[16px] font-semibold text-brand-navy">
                  {rev.productName}
                </h2>
                <div className="text-[12px] text-light-on-surface-variant">
                  {rev.client} · <span dir="ltr">{rev.date}</span>
                </div>
              </div>
              <span
                aria-label={pick(`Note ${rev.rating} sur 5`, `التقييم ${rev.rating} من 5`)}
                className="font-mono text-[14px] font-bold text-brand-gold whitespace-nowrap"
                dir="ltr"
              >
                {'★'.repeat(rev.rating)}
                {'☆'.repeat(5 - rev.rating)}
              </span>
            </div>
            <p className="text-[14px] text-light-on-surface leading-relaxed">{rev.comment}</p>
          </article>
        ))}
      </div>
    </AppShell>
  );
};

export const FournisseursView: React.FC = () => {
  const { suppliers, categories, addSupplier, toggleSupplierActive } = useStore();
  const { lang, pick } = useLanguage();
  const [categorie, setCategorie] = useState(categories[0]?.nom ?? 'Lubrifiants');
  const [err, setErr] = useState('');

  const supplierSchema = useMemo<
    Record<'code' | 'nom' | 'telephone' | 'wilaya' | 'email', FieldSchema>
  >(
    () => ({
      code: { rule: 'supplierCode', options: { label: pick('Code fournisseur', 'رمز المورد') } },
      nom: { rule: 'entityName', options: { label: pick('Raison sociale', 'الاسم التجاري للمورد') } },
      telephone: { rule: 'phone', options: { label: pick('Téléphone', 'رقم الهاتف') } },
      wilaya: { rule: 'personName', options: { label: pick('Wilaya', 'الولاية') } },
      email: { rule: 'email', options: { required: false, label: pick('E-mail professionnel', 'البريد الإلكتروني المهني') } },
    }),
    [pick]
  );

  const {
    values,
    validateAll,
    resetForm,
    getFieldProps,
    isSubmitting,
    setIsSubmitting,
  } = useSmartForm(
    {
      code: '',
      nom: '',
      telephone: '',
      wilaya: 'Mostaganem',
      email: '',
    },
    supplierSchema
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      const res = await addSupplier({
        code: values.code,
        nom: values.nom,
        categorie,
        telephone: values.telephone,
        email: values.email,
        wilaya: values.wilaya,
      });
      if (!res.ok) {
        setErr(res.error || pick('Erreur lors de l’ajout.', 'حدث خطأ أثناء الإضافة.'));
        return;
      }
      setErr('');
      resetForm({ code: '', nom: '', telephone: '', wilaya: 'Mostaganem', email: '' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick(`Gestion des fournisseurs (${suppliers.length})`, `إدارة الموردين (${suppliers.length})`)}
        </h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">
          {pick(
            "Unités d'approvisionnement NAFTAL et partenaires industriels rattachés au CDS 2278.",
            'وحدات التزويد التابعة لنفطال والشركاء الصناعيون المرتبطون بالمركز CDS 2278.'
          )}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 grid grid-cols-1 md:grid-cols-6 gap-3 items-start"
      >
        <SmartInput
          id="sup-code"
          type="text"
          dir="ltr"
          placeholder={pick('Code (ex. FRN-OR-06) *', 'الرمز (مثال FRN-OR-06) *')}
          maxLength={24}
          className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px] font-mono uppercase"
          {...getFieldProps('code')}
        />
        <SmartInput
          id="sup-nom"
          type="text"
          placeholder={pick('Raison sociale / Unité *', 'التسمية / وحدة التموين *')}
          maxLength={150}
          wrapperClassName="md:col-span-2 flex flex-col gap-0.5 min-w-0"
          className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
          {...getFieldProps('nom')}
        />
        <select
          aria-label={pick('Catégorie fournie', 'الفئة المزودة')}
          value={categorie}
          onChange={(e) => setCategorie(e.target.value)}
          className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.nom}>
              {trCat(c.nom, lang)}
            </option>
          ))}
        </select>
        <SmartInput
          id="sup-tel"
          type="tel"
          dir="ltr"
          placeholder={pick('Téléphone (0550 88 12 00) *', 'الهاتف (0550 88 12 00) *')}
          maxLength={16}
          showSuccess
          className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px] font-mono"
          {...getFieldProps('telephone')}
        />
        <SmartInput
          id="sup-wilaya"
          type="text"
          placeholder={pick('Wilaya *', 'الولاية *')}
          maxLength={60}
          className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
          {...getFieldProps('wilaya')}
        />
        <SmartInput
          id="sup-email"
          type="email"
          dir="ltr"
          placeholder={pick('E-mail professionnel (optionnel)', 'البريد الإلكتروني المهني (اختياري)')}
          maxLength={160}
          wrapperClassName="md:col-span-4 flex flex-col gap-0.5 min-w-0"
          className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
          {...getFieldProps('email')}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="md:col-span-2 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
        >
          {pick('+ Ajouter fournisseur', '+ إضافة مورد')}
        </button>
        {err && (
          <div role="alert" className="md:col-span-6 text-[13px] text-light-error font-medium">
            {err}
          </div>
        )}
      </form>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        <table className="w-full min-w-[720px] text-start border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Code', 'الرمز')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Fournisseur / Unité', 'المورد / الوحدة')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Gamme fournie', 'التشكيلة المزودة')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Wilaya', 'الولاية')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Contact', 'معلومات الاتصال')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Statut', 'الحالة')}
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">{pick('Actions', 'الإجراءات')}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {suppliers.map((s) => (
              <tr key={s.id} className="hover:bg-light-surface-container-low">
                <td className="px-4 py-3 font-mono text-[12px] font-semibold text-brand-navy whitespace-nowrap" dir="ltr">
                  {s.code}
                </td>
                <td className="px-4 py-3 font-medium text-[14px]">{s.nom}</td>
                <td className="px-4 py-3 text-[13px] text-light-on-surface-variant">
                  {trCat(s.categorie, lang)}
                </td>
                <td className="px-4 py-3 text-[13px]">{s.wilaya}</td>
                <td className="px-4 py-3 text-[12px]">
                  <div className="font-mono" dir="ltr">{s.telephone}</div>
                  <div className="text-light-on-surface-variant" dir="ltr">{s.email}</div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded border font-label text-[11px] font-semibold ${
                      s.actif
                        ? 'bg-success text-light-on-primary border-success'
                        : 'bg-light-error-container text-light-on-error-container border-light-error/30'
                    }`}
                  >
                    {trSupplierStatus(s.actif ? 'Actif' : 'Suspendu', lang)}
                  </span>
                </td>
                <td className="px-4 py-3 text-end">
                  <button
                    type="button"
                    onClick={() => toggleSupplierActive(s.id)}
                    className="px-3 py-1 rounded border border-light-outline-variant font-label text-[12px] font-semibold text-brand-navy hover:bg-light-surface-container cursor-pointer"
                  >
                    {s.actif ? pick('Suspendre', 'تعليق') : pick('Activer', 'تفعيل')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
};

export const JournalView: React.FC = () => {
  const { user, auditLogs } = useStore();
  const { lang, pick } = useLanguage();
  const [search, setSearch] = useState('');

  if (user.role !== 'Administrateur') {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-error/30 p-8 text-center">
          <h1 className="font-headline text-xl font-bold text-brand-navy">
            {pick('Accès réservé à la Direction', 'وصول مخصص للإدارة فقط')}
          </h1>
          <p className="text-[14px] text-light-on-surface-variant mt-2">
            {pick(
              "Le journal d'audit complet est strictement réservé à l'Administrateur.",
              'سجل المراجعة الكامل مخصص حصرياً لمدير النظام.'
            )}
          </p>
        </div>
      </AppShell>
    );
  }

  const filtered = auditLogs.filter(
    (l) =>
      !search ||
      l.utilisateur.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.cible.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase())
  );

  const exportAuditCsv = () => {
    downloadCsv(
      'naftal-journal-operations.csv',
      [
        pick('Date', 'التاريخ'),
        pick('Utilisateur', 'المستخدم'),
        pick('Role', 'الدور'),
        pick('Action', 'العملية'),
        pick('Cible', 'الهدف'),
        pick('Details', 'التفاصيل'),
      ],
      filtered.map((l) => [
        l.date,
        l.utilisateur,
        trRole(l.role, lang),
        trAuditAction(l.action, lang),
        l.cible,
        l.details,
      ])
    );
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick(`Journal des opérations (${filtered.length})`, `سجل العمليات (${filtered.length})`)}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Traçabilité complète des actions effectuées par les clients, employés et administrateurs.',
              'تتبع كامل لجميع التعديلات والعمليات المنفذة من قبل الزبائن والموظفين والمدراء.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={exportAuditCsv}
          className="w-full sm:w-auto px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
        >
          {pick('Exporter Journal (.csv)', 'تصدير السجل (.csv)')}
        </button>
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={pick(
            'Filtrer par utilisateur, action, commande ou référence...',
            'تصفية حسب المستخدم، العملية، الطلبية أو المرجع...'
          )}
          aria-label={pick('Filtrer le journal des opérations', 'تصفية سجل العمليات')}
          className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        />
      </div>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        <table className="w-full min-w-[680px] text-start border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Horodatage', 'الطابع الزمني')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Utilisateur', 'المستخدم')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Rôle', 'الدور')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Action', 'العملية')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Cible', 'الهدف')}
              </th>
              <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                {pick('Détails', 'التفاصيل')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filtered.map((l) => (
              <tr key={l.id} className="hover:bg-light-surface-container-low">
                <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap" dir="ltr">
                  {l.date}
                </td>
                <td className="px-4 py-3 text-[13px] font-medium text-brand-navy">{l.utilisateur}</td>
                <td className="px-4 py-3 text-[12px]">{trRole(l.role, lang)}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded bg-light-surface-container text-brand-navy font-label text-[11px] font-semibold whitespace-nowrap">
                    {trAuditAction(l.action, lang)}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap" dir="ltr">{l.cible}</td>
                <td className="px-4 py-3 text-[13px] text-light-on-surface-variant">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
};

