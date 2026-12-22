import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { trCat, trDepot } from '../i18n/domain';
import { AppShell } from '../components/Shells';
import { StatusBadge } from '../components/StatusBadge';
import { FieldFeedback, getValidationInputClass, SmartInput } from '../components/FormControls';
import { FieldSchema, useSmartForm } from '../hooks/useSmartForm';
import { sanitizeByRule, validateField } from '../utils/validation';
import { downloadCsv } from '../utils/formatters';

import {
  filterClaimsForUser,
  filterDeliveriesForUser,
  filterOrdersForUser,
  isClientRole,
} from '../utils/rbac';

export const LivraisonsView: React.FC = () => {
  const {
    user,
    deliveries,
    users,
    hasPermission,
    assignDriver,
    updateDeliverySchedule,
    markDeliveryCompleted,
    reportDeliveryFailed,
    go,
  } = useStore();
  const { lang, pick } = useLanguage();
  const drivers = users.filter((u) => u.role === 'Livreur' && u.actif);
  const [selectedDriverByDelivery, setSelectedDriverByDelivery] = useState<Record<number, string>>(
    {}
  );
  const [scheduleDrafts, setScheduleDrafts] = useState<
    Record<number, { prevue: string; creneau: string }>
  >({});
  const [scheduleErrors, setScheduleErrors] = useState<Record<number, string | null>>({});
  const [viewMode, setViewMode] = useState<'liste' | 'calendrier'>('liste');
  const [failingDeliveryId, setFailingDeliveryId] = useState<number | null>(null);
  const [failureMotifDraft, setFailureMotifDraft] = useState('');
  const [failureMotifError, setFailureMotifError] = useState<string | null>(null);
  const [submittingFailure, setSubmittingFailure] = useState(false);

  const canAssignDrivers = hasPermission('affecter_livreurs') && user.role !== 'Livreur' && !isClientRole(user);
  const defaultDriver = drivers[0]?.name ?? 'Yacine Boudjemaa';
  const visibleDeliveries = filterDeliveriesForUser(deliveries, user);

  const handleConfirmFail = async (deliveryId: number) => {
    const check = validateField('requiredText', failureMotifDraft, {
      minLength: 5,
      maxLength: 300,
      label: pick("Motif d'échec", 'سبب تعذر التسليم'),
      lang,
    });
    if (!check.valid) {
      setFailureMotifError(check.error);
      return;
    }
    setSubmittingFailure(true);
    try {
      const res = await reportDeliveryFailed(deliveryId, check.normalized);
      if (!res.ok) {
        setFailureMotifError(res.error || pick('Erreur lors du signalement.', 'حدث خطأ أثناء التبليغ.'));
        return;
      }
      setFailingDeliveryId(null);
      setFailureMotifDraft('');
      setFailureMotifError(null);
    } finally {
      setSubmittingFailure(false);
    }
  };

  const groupedByDate = visibleDeliveries.reduce<Record<string, typeof visibleDeliveries>>(
    (acc, d) => {
      const key = d.prevue || '__unplanned__';
      if (!acc[key]) acc[key] = [];
      acc[key].push(d);
      return acc;
    },
    {}
  );

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {user.role === 'Livreur'
              ? pick('Mes livraisons & tournées', 'توصيلاتي وجولات التوزيع')
              : pick('Planification & Livraisons', 'تخطيط وجدولة التوصيل')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Planification des créneaux horaires, affectation des livreurs et suivi des tournées.',
              'جدولة الفترات الزمنية، تعيين الموزعين ومتابعة جولات التوصيل.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'Livreur' && (
            <span className="px-3 py-1 rounded bg-light-surface-container border border-light-outline-variant text-[12px] font-label font-semibold text-brand-navy">
              {pick(`Tournées affectées à ${user.name}`, `الجولات المسندة إلى ${user.name}`)} ({visibleDeliveries.length})
            </span>
          )}
          <div className="inline-flex rounded border border-light-outline-variant overflow-hidden bg-light-surface-container-lowest">
            <button
              type="button"
              onClick={() => setViewMode('liste')}
              className={`px-3.5 py-1.5 text-[12px] font-label font-semibold cursor-pointer ${
                viewMode === 'liste'
                  ? 'bg-brand-navy text-light-on-primary'
                  : 'text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              {pick('Liste', 'قائمة')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendrier')}
              className={`px-3.5 py-1.5 text-[12px] font-label font-semibold cursor-pointer ${
                viewMode === 'calendrier'
                  ? 'bg-brand-navy text-light-on-primary'
                  : 'text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              {pick('Planning Calendrier', 'التقويم الزمني')}
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'calendrier' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(groupedByDate).map(([dateKey, dayItems]) => {
            const dateLabel =
              dateKey === '__unplanned__' ? pick('À planifier', 'قيد الجدولة') : dateKey;
            return (
              <section
                key={dateKey}
                className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between border-b border-light-outline-variant pb-2">
                  <h2 className="font-headline text-[18px] font-bold text-brand-navy flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px] text-brand-gold" aria-hidden="true">
                      calendar_month
                    </span>
                    <span dir={dateKey === '__unplanned__' ? undefined : 'ltr'}>{dateLabel}</span>
                  </h2>
                  <span className="font-mono text-[12px] text-light-on-surface-variant">
                    {lang === 'ar'
                      ? `${dayItems.length} توصيل`
                      : `${dayItems.length} livraison${dayItems.length > 1 ? 's' : ''}`}
                  </span>
                </div>
                <div className="flex flex-col gap-2.5">
                  {dayItems.map((d) => (
                    <div
                      key={d.id}
                      className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-bold text-brand-navy" dir="ltr">
                            {d.cmd}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-light-surface-container text-[11px] font-mono text-brand-navy" dir="ltr">
                            {d.creneau || '08:00 - 12:00'}
                          </span>
                        </div>
                        <StatusBadge status={d.statut} />
                      </div>
                      <div className="text-[13px] font-semibold text-light-on-surface">{d.client}</div>
                      <div className="text-[12px] text-light-on-surface-variant">
                        {d.adresse} · {pick('Livreur :', 'الموزع :')}{' '}
                        {d.livreur || pick('À affecter', 'بانتظار التعيين')}
                      </div>
                      {d.statut === 'echec' && d.echecMotif && (
                        <div className="p-2 rounded bg-light-error-container text-light-on-error-container text-[12px]">
                          <strong>{pick("Motif d'échec :", 'سبب التعذر :')}</strong> {d.echecMotif}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => go('facture', { orderId: d.cmd })}
                          className="px-2.5 py-1 rounded border border-light-outline-variant text-brand-navy font-label text-[11px] font-semibold hover:bg-light-surface-container cursor-pointer"
                        >
                          {pick('Bon de livraison', 'وصل التسليم')}
                        </button>
                        {d.statut === 'en_cours' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void markDeliveryCompleted(d.id)}
                              className="px-2.5 py-1 rounded bg-success text-light-on-primary font-label text-[11px] font-semibold cursor-pointer"
                            >
                              {pick('Confirmer livraison', 'تأكيد التسليم')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFailingDeliveryId(d.id);
                                setFailureMotifDraft('');
                                setFailureMotifError(null);
                              }}
                              className="px-2.5 py-1 rounded border border-light-error text-light-error font-label text-[11px] font-semibold hover:bg-light-error-container cursor-pointer"
                            >
                              {pick('Signaler échec', 'تبليغ تعذر التسليم')}
                            </button>
                          </>
                        )}
                      </div>
                      {failingDeliveryId === d.id && (
                        <div className="mt-1 p-2.5 rounded bg-light-surface-container-lowest border border-light-error/40 flex flex-col gap-2">
                          <input
                            type="text"
                            dir="auto"
                            maxLength={300}
                            value={failureMotifDraft}
                            onChange={(e) => {
                              const clean = sanitizeByRule('requiredText', e.target.value);
                              setFailureMotifDraft(clean);
                              setFailureMotifError(null);
                            }}
                            placeholder={pick('Motif obligatoire (client absent, accès bloqué...)', 'السبب الإلزامي (الزبون غائب، الطريق مغلق...)')}
                            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-2.5 py-1.5 text-[12px]"
                          />
                          <FieldFeedback error={failureMotifError} />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setFailingDeliveryId(null)}
                              className="px-2.5 py-1 rounded border border-light-outline-variant text-[11px] font-label cursor-pointer"
                            >
                              {pick('Annuler', 'إلغاء')}
                            </button>
                            <button
                              type="button"
                              disabled={submittingFailure}
                              onClick={() => void handleConfirmFail(d.id)}
                              className="px-2.5 py-1 rounded bg-light-error text-light-on-primary text-[11px] font-label font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {pick("Confirmer l'échec", 'تأكيد التعذر')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
          <table className="w-full min-w-[780px] text-start border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Commande & client', 'الطلبية والزبون')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Adresse', 'العنوان')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Planification (Date & créneau)', 'الجدولة (التاريخ والفترة)')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Livreur', 'الموزع')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('État', 'الحالة')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Action', 'الإجراء')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {visibleDeliveries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[14px] text-light-on-surface-variant">
                    {pick('Aucune livraison affectée à ce compte.', 'لا توجد توصيلات مسندة لهذا الحساب.')}
                  </td>
                </tr>
              ) : (
                visibleDeliveries.map((d) => {
                const chosenDriver = selectedDriverByDelivery[d.id] || defaultDriver;
                const chosenDriverObj = drivers.find((dr) => dr.name === chosenDriver);
                const draft = scheduleDrafts[d.id] || {
                  prevue: d.prevue,
                  creneau: d.creneau || '08:00 - 12:00',
                };
                return (
                  <tr key={d.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[13px] font-semibold text-brand-navy" dir="ltr">
                        {d.cmd}
                      </div>
                      <div className="text-[12px] text-light-on-surface-variant">{d.client}</div>
                    </td>
                    <td className="px-4 py-3 text-[13px]">{d.adresse}</td>
                    <td className="px-4 py-3">
                      {canAssignDrivers && d.statut !== 'livree' && d.statut !== 'echec' ? (
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              dir="ltr"
                              inputMode="numeric"
                              maxLength={10}
                              placeholder="JJ/MM/AAAA"
                              aria-label={pick(`Date prévue pour ${d.cmd}`, `تاريخ التوصيل للطلبية ${d.cmd}`)}
                              value={draft.prevue}
                              onChange={(e) => {
                                const masked = sanitizeByRule('dateFr', e.target.value);
                                setScheduleDrafts((prev) => ({
                                  ...prev,
                                  [d.id]: { ...draft, prevue: masked },
                                }));
                                const res = validateField('dateFr', masked, {
                                  label: pick('Date prévue', 'التاريخ المتوقع'),
                                  lang,
                                });
                                setScheduleErrors((prev) => ({ ...prev, [d.id]: res.error }));
                              }}
                              className={getValidationInputClass(
                                'w-28 rounded bg-light-surface-container-low border border-light-outline-variant px-2 py-1 text-[12px] font-mono',
                                Boolean(scheduleErrors[d.id]),
                                false
                              )}
                            />
                            <select
                              aria-label={pick(`Créneau horaire pour ${d.cmd}`, `الفترة الزمنية للطلبية ${d.cmd}`)}
                              value={draft.creneau}
                              onChange={(e) =>
                                setScheduleDrafts((prev) => ({
                                  ...prev,
                                  [d.id]: { ...draft, creneau: e.target.value },
                                }))
                              }
                              className="rounded bg-light-surface-container-low border border-light-outline-variant px-2 py-1 text-[12px]"
                            >
                              <option value="08:00 - 12:00">08:00 - 12:00</option>
                              <option value="13:00 - 17:00">13:00 - 17:00</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const check = validateField('dateFr', draft.prevue, {
                                  label: pick('Date prévue', 'التاريخ المتوقع'),
                                  lang,
                                });
                                if (!check.valid) {
                                  setScheduleErrors((prev) => ({ ...prev, [d.id]: check.error }));
                                  return;
                                }
                                setScheduleErrors((prev) => ({ ...prev, [d.id]: null }));
                                updateDeliverySchedule(d.id, check.normalized, draft.creneau);
                              }}
                              className="px-2.5 py-1 rounded border border-brand-navy text-brand-navy font-label text-[11px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer"
                            >
                              {pick('Planifier', 'جدولة')}
                            </button>
                          </div>
                          <FieldFeedback error={scheduleErrors[d.id]} />
                        </div>
                      ) : (
                        <div className="text-[12px] font-mono" dir="ltr">
                          <div>{d.prevue}</div>
                          <div className="text-light-on-surface-variant">
                            {d.creneau || '08:00 - 12:00'}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[14px]">
                      {d.livreur || (
                        <span className="text-light-on-surface-variant italic">
                          {pick('À affecter', 'بانتظار التعيين')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.statut} />
                      {d.statut === 'echec' && d.echecMotif && (
                        <div className="text-[11px] text-light-error mt-1 max-w-[180px]">
                          {d.echecMotif}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {d.statut === 'a_affecter' ? (
                            canAssignDrivers ? (
                              <div className="flex items-center gap-2">
                                <select
                                  aria-label={pick(`Choisir un livreur pour ${d.cmd}`, `اختيار موزع للطلبية ${d.cmd}`)}
                                  value={chosenDriver}
                                  onChange={(e) =>
                                    setSelectedDriverByDelivery((prev) => ({
                                      ...prev,
                                      [d.id]: e.target.value,
                                    }))
                                  }
                                  className="rounded bg-light-surface-container-low border border-light-outline-variant px-2 py-1 text-[12px]"
                                >
                                  {(drivers.length ? drivers : [{ id: 0, code: 'LIV-2278', name: 'Yacine Boudjemaa' }]).map(
                                    (dr) => (
                                      <option key={dr.id} value={dr.name}>
                                        {dr.name}
                                      </option>
                                    )
                                  )}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => void assignDriver(d.id, chosenDriver, chosenDriverObj?.code)}
                                  className="px-3 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                                >
                                  {pick('Affecter', 'تعيين')}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[12px] text-light-on-surface-variant italic">
                                {pick("En attente d'affectation", 'بانتظار التعيين')}
                              </span>
                            )
                          ) : d.statut === 'en_cours' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void markDeliveryCompleted(d.id)}
                                className="px-3 py-1.5 rounded bg-success text-light-on-primary font-label text-[12px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer"
                              >
                                {pick('Confirmer livraison', 'تأكيد التسليم')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setFailingDeliveryId(d.id);
                                  setFailureMotifDraft('');
                                  setFailureMotifError(null);
                                }}
                                className="px-2.5 py-1.5 rounded border border-light-error text-light-error font-label text-[11px] font-semibold hover:bg-light-error-container whitespace-nowrap cursor-pointer"
                              >
                                {pick('Signaler échec', 'تبليغ تعذر')}
                              </button>
                            </>
                          ) : d.statut === 'echec' ? (
                            <span className="text-[12px] text-light-error font-medium">
                              {pick(`Échec signalé (${d.prevue})`, `تعذر التسليم (${d.prevue})`)}
                            </span>
                          ) : (
                            <span className="text-[12px] text-light-on-surface-variant">
                              {pick(`Clôturée (${d.prevue})`, `مختتمة (${d.prevue})`)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => go('facture', { orderId: d.cmd })}
                            className="px-2.5 py-1.5 rounded border border-light-outline-variant text-brand-navy font-label text-[11px] font-semibold hover:bg-light-surface-container whitespace-nowrap cursor-pointer"
                          >
                            {pick('Bon de livraison', 'وصل التسليم')}
                          </button>
                        </div>
                        {failingDeliveryId === d.id && (
                          <div className="p-2.5 rounded bg-light-surface-container-low border border-light-error/40 flex flex-col gap-1.5 max-w-xs">
                            <input
                              type="text"
                              dir="auto"
                              maxLength={300}
                              value={failureMotifDraft}
                              onChange={(e) => {
                                const clean = sanitizeByRule('requiredText', e.target.value);
                                setFailureMotifDraft(clean);
                                setFailureMotifError(null);
                              }}
                              placeholder={pick('Motif obligatoire (min. 5 caractères)...', 'سبب التعذر الإلزامي...')}
                              className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-2 py-1 text-[12px]"
                            />
                            <FieldFeedback error={failureMotifError} />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setFailingDeliveryId(null)}
                                className="px-2 py-1 rounded border border-light-outline-variant text-[11px] cursor-pointer"
                              >
                                {pick('Annuler', 'إلغاء')}
                              </button>
                              <button
                                type="button"
                                disabled={submittingFailure}
                                onClick={() => void handleConfirmFail(d.id)}
                                className="px-2 py-1 rounded bg-light-error text-light-on-primary text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                              >
                                {pick('Valider échec', 'تأكيد التعذر')}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </section>
      )}
    </AppShell>
  );
};

export const StocksView: React.FC = () => {
  const {
    products,
    categories,
    movements,
    hasPermission,
    recordStockMovement,
    reconcileInventoryGap,
  } = useStore();
  const { lang, pick } = useLanguage();
  const canManageStock = hasPermission('gerer_stocks');
  const [productId, setProductId] = useState<number>(products[0]?.id ?? 1);
  const [type, setType] = useState<'entree' | 'sortie'>('entree');
  const [depot, setDepot] = useState<string>('Dépôt Principal');
  const [stockSearch, setStockSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Toutes');
  const [onlyGaps, setOnlyGaps] = useState(false);

  const stockSchema = useMemo<Record<'qty' | 'motif', FieldSchema>>(
    () => ({
      qty: { rule: 'integer', options: { min: 1, max: 100000, label: pick('Quantité', 'الكمية') } },
      motif: { rule: 'requiredText', options: { minLength: 3, maxLength: 160, label: pick('Motif', 'السبب') } },
    }),
    [pick]
  );
  const { values, validateAll, getFieldProps, isSubmitting, setIsSubmitting } = useSmartForm(
    { qty: '25', motif: pick('Réapprovisionnement', 'إعادة التموين') },
    stockSchema
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStock || isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      recordStockMovement({
        productId,
        type,
        qty: Math.max(1, Number(values.qty) || 1),
        depot,
        motif: values.motif,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredStock = products.filter((p) => {
    const gap = p.stock - (p.stockComptable ?? p.stock);
    return (
      (catFilter === 'Toutes' || p.cat === catFilter) &&
      (!onlyGaps || gap !== 0 || p.stock < 20) &&
      (!stockSearch ||
        p.nom.toLowerCase().includes(stockSearch.toLowerCase()) ||
        p.ref.toLowerCase().includes(stockSearch.toLowerCase()))
    );
  });

  const gapsCount = products.filter((p) => p.stock - (p.stockComptable ?? p.stock) !== 0).length;

  const exportInventoryCsv = () => {
    downloadCsv(
      'inventaire-compare-cds2278.csv',
      [
        pick('CDS', 'المركز'),
        pick('Reference', 'المرجع'),
        pick('Designation', 'التسمية'),
        pick('Categorie', 'الفئة'),
        pick('Stock_Physique', 'المخزون_الفعلي'),
        pick('Stock_Comptable', 'المخزون_المحاسبي'),
        pick('Ecart', 'الفارق'),
        pick('Prix_DA', 'السعر_دج'),
      ],
      filteredStock.map((p) => {
        const comp = p.stockComptable ?? p.stock;
        return [
          p.cds || '2278',
          p.ref,
          p.nom,
          trCat(p.cat, lang),
          p.stock,
          comp,
          p.stock - comp,
          p.prix,
        ];
      })
    );
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Inventaire Comparé & Stocks (CDS 2278)', 'الجرد المقارن والمخزون (CDS 2278)')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Suivi du Stock Physique, Stock Comptable, Écarts et mouvements des dépôts.',
              'متابعة المخزون الفعلي والمحاسبي والفوارق وحركات المستودعات.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-[13px] tabular-nums">
            <span>{pick(`${products.length} réf.`, `${products.length} مرجع`)}</span>
            <span>·</span>
            <span className={gapsCount > 0 ? 'text-light-error font-semibold' : 'text-success'}>
              {lang === 'ar'
                ? `${gapsCount} فارق`
                : `${gapsCount} écart${gapsCount > 1 ? 's' : ''}`}
            </span>
          </div>
          <button
            type="button"
            onClick={exportInventoryCsv}
            className="no-print px-3.5 py-2 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            {pick('Exporter CSV', 'تصدير CSV')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print px-3.5 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-semibold hover:brightness-95 cursor-pointer"
          >
            {pick('Imprimer Inventaire', 'طباعة الجرد')}
          </button>
        </div>
      </div>

      {canManageStock && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="no-print rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
        >
        <div className="md:col-span-3 flex flex-col gap-1">
          <label htmlFor="sm-prod" className="font-label text-[12px] font-semibold">
            {pick('Produit', 'المنتج')}
          </label>
          <select
            id="sm-prod"
            value={productId}
            onChange={(e) => setProductId(Number(e.target.value))}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="sm-type" className="font-label text-[12px] font-semibold">
            {pick('Mouvement', 'نوع الحركة')}
          </label>
          <select
            id="sm-type"
            value={type}
            onChange={(e) => setType(e.target.value as 'entree' | 'sortie')}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            <option value="entree">{pick('Entrée', 'إدخال')}</option>
            <option value="sortie">{pick('Sortie', 'إخراج')}</option>
          </select>
        </div>

        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="sm-qty" className="font-label text-[12px] font-semibold">
            {pick('Quantité *', 'الكمية *')}
          </label>
          <SmartInput
            id="sm-qty"
            type="text"
            dir="ltr"
            maxLength={6}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono tabular-nums"
            {...getFieldProps('qty')}
          />
        </div>

        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="sm-depot" className="font-label text-[12px] font-semibold">
            {pick('Dépôt', 'المستودع')}
          </label>
          <select
            id="sm-depot"
            value={depot}
            onChange={(e) => setDepot(e.target.value)}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            <option value="Dépôt Principal">{trDepot('Dépôt Principal', lang)}</option>
            <option value="Dépôt Salamandre">{trDepot('Dépôt Salamandre', lang)}</option>
            <option value="S/S GD R2736 MOSTAGANEM">{trDepot('S/S GD R2736 MOSTAGANEM', lang)}</option>
          </select>
        </div>

        <div className="md:col-span-2 flex flex-col gap-1">
          <label htmlFor="sm-motif" className="font-label text-[12px] font-semibold">
            {pick('Motif *', 'السبب / المبرر *')}
          </label>
          <SmartInput
            id="sm-motif"
            type="text"
            maxLength={160}
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
            {...getFieldProps('motif')}
          />
        </div>

        <div className="md:col-span-1 md:pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-3 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {pick('Valider', 'تأكيد')}
          </button>
        </div>
        </form>
      )}

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
            {pick(`Tableau Inventaire Comparé (${filteredStock.length})`, `جدول الجرد المقارن (${filteredStock.length})`)}
          </h2>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              aria-label={pick('Filtrer par catégorie', 'تصفية حسب الفئة')}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full sm:w-auto rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 text-[13px]"
            >
              <option value="Toutes">{pick('Toutes catégories', 'جميع الفئات')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.nom}>
                  {trCat(c.nom, lang)}
                </option>
              ))}
            </select>
            <input
              type="search"
              value={stockSearch}
              onChange={(e) => setStockSearch(e.target.value)}
              placeholder={pick('Filtrer désignation...', 'تصفية حسب التسمية...')}
              aria-label={pick('Filtrer le stock', 'تصفية المخزون')}
              className="w-full sm:w-auto rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 text-[13px]"
            />
            <label className="inline-flex items-center gap-1.5 text-[12px] font-label font-semibold cursor-pointer px-2">
              <input
                type="checkbox"
                checked={onlyGaps}
                onChange={(e) => setOnlyGaps(e.target.checked)}
                className="accent-brand-navy"
              />
              <span>{pick('Écarts / seuils bas', 'الفوارق / المخزون المنخفض')}</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[460px] rounded border border-light-outline-variant">
          <table className="w-full min-w-[620px] text-start border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant sticky top-0">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                  {pick('CDS', 'المركز')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                  {pick('Réf.', 'المرجع')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                  {pick('Désignation', 'التسمية')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                  {pick('Stock Physique', 'المخزون الفعلي')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                  {pick('Stock Comptable', 'المخزون المحاسبي')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                  {pick('Écart', 'الفارق')}
                </th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">{pick('Actions', 'الإجراءات')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filteredStock.map((p) => {
                const comptable = p.stockComptable ?? p.stock;
                const ecart = p.stock - comptable;
                return (
                  <tr key={p.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-2.5 font-mono text-[12px] text-light-on-surface-variant" dir="ltr">
                      {p.cds || '2278'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap" dir="ltr">
                      {p.ref}
                    </td>
                    <td className="px-4 py-2.5 text-[13px] font-medium">
                      {p.nom}
                      <span className="ms-2 text-[11px] text-light-on-surface-variant">
                        ({trCat(p.cat, lang)})
                      </span>
                    </td>
                    <td
                      className={`px-4 py-2.5 font-mono font-bold text-end tabular-nums ${
                        p.stock < 20 ? 'text-light-error' : 'text-brand-navy'
                      }`}
                    >
                      {p.stock}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-end tabular-nums text-light-on-surface-variant">
                      {comptable}
                    </td>
                    <td
                      className={`px-4 py-2.5 font-mono font-semibold text-end tabular-nums ${
                        ecart === 0 ? 'text-success' : 'text-light-error'
                      }`}
                      dir="ltr"
                    >
                      {ecart > 0 ? `+${ecart}` : ecart}
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      {ecart !== 0 && canManageStock && (
                        <button
                          type="button"
                          onClick={() => reconcileInventoryGap(p.id)}
                          className="px-2.5 py-1 rounded border border-brand-navy text-brand-navy font-label text-[11px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer"
                        >
                          {pick('Régulariser', 'تسوية الفارق')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6">
        <h2 className="font-headline text-[20px] font-semibold text-brand-navy mb-3">
          {pick('Journal des mouvements', 'سجل حركات المخزون')}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-start border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                  {pick('Date & motif', 'التاريخ والسبب')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                  {pick('Produit', 'المنتج')}
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                  {pick('Qté', 'الكمية')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-[12px]">
                    <div className="font-mono text-light-on-surface-variant" dir="ltr">{m.date}</div>
                    <div className="text-light-on-surface">
                      {trDepot(m.depot, lang)} · {m.motif}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] font-medium">{m.produit}</td>
                  <td
                    className={`px-4 py-3 font-mono text-[13px] font-bold text-end tabular-nums whitespace-nowrap ${
                      m.type === 'entree' ? 'text-success' : 'text-light-error'
                    }`}
                    dir="ltr"
                  >
                    {m.type === 'entree' ? '+' : '-'}
                    {m.qty}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
};

export const ReclamationsView: React.FC = () => {
  const { user, claims, orders, hasPermission, createClaim, replyClaim } = useStore();
  const { lang, pick } = useLanguage();
  const canReplyClaims = hasPermission('traiter_reclamations') && !isClientRole(user) && user.role !== 'Livreur';
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<number, string | null>>({});
  const [showNewForm, setShowNewForm] = useState(isClientRole(user));

  const scopedOrders = filterOrdersForUser(orders, user);
  const [cmd, setCmd] = useState(scopedOrders[0]?.id ?? 'Général');

  const defaultClientLabel = user.code ? `${user.name} (${user.code})` : user.name;
  const claimSchema = useMemo<Record<'sujet' | 'client' | 'desc', FieldSchema>>(
    () => ({
      sujet: {
        rule: 'requiredText',
        options: { minLength: 3, maxLength: 160, label: pick('Objet', 'الموضوع') },
      },
      client: { rule: 'entityName', options: { label: pick('Client', 'الزبون') } },
      desc: {
        rule: 'requiredText',
        options: { minLength: 5, maxLength: 1000, label: pick('Description', 'التفاصيل') },
      },
    }),
    [pick]
  );
  const {
    values,
    setFieldValue,
    validateAll,
    resetForm,
    getFieldProps,
    isSubmitting,
    setIsSubmitting,
  } = useSmartForm(
    { sujet: '', client: defaultClientLabel, desc: '' },
    claimSchema
  );

  useEffect(() => {
    if (user.code) {
      setFieldValue('client', `${user.name} (${user.code})`);
    }
    setCmd(scopedOrders[0]?.id ?? 'Général');
  }, [user.code, user.name, scopedOrders.length, setFieldValue]);

  const visibleClaims = filterClaimsForUser(claims, user);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      await createClaim({
        sujet: values.sujet,
        client: isClientRole(user) ? defaultClientLabel : values.client,
        cmd,
        desc: values.desc,
      });
      resetForm({ sujet: '', client: defaultClientLabel, desc: '' });
      setShowNewForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Réclamations', 'الشكاوى والمساعدة')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick('Suivi et traitement des demandes clients.', 'متابعة ومعالجة شكاوى وطلبات الزبائن.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="w-full sm:w-auto px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 cursor-pointer"
        >
          {showNewForm ? pick('Fermer', 'إغلاق') : pick('+ Nouvelle réclamation', '+ شكوى جديدة')}
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreate}
          noValidate
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-start"
        >
          <SmartInput
            id="claim-sujet"
            type="text"
            placeholder={pick('Objet de la réclamation *', 'موضوع الشكوى *')}
            maxLength={160}
            {...getFieldProps('sujet')}
          />
          <SmartInput
            id="claim-client"
            type="text"
            placeholder={pick('Client *', 'الزبون *')}
            maxLength={140}
            readOnly={isClientRole(user)}
            {...getFieldProps('client')}
          />
          <select
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            aria-label={pick('Commande concernée', 'الطلبية المعنية')}
            className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
          >
            {scopedOrders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} — {o.client}
              </option>
            ))}
            <option value="Général">
              {pick('Demande générale (sans commande spécifique)', 'طلب عام (بدون طلبية محددة)')}
            </option>
          </select>
          <SmartInput
            id="claim-desc"
            type="text"
            placeholder={pick('Description détaillée *', 'الوصف التفصيلي *')}
            maxLength={1000}
            {...getFieldProps('desc')}
          />
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
            >
              {pick('Enregistrer la réclamation', 'إرسال وتسجيل الشكوى')}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-4">
        {visibleClaims.length === 0 ? (
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-8 text-center text-[14px] text-light-on-surface-variant">
            {pick('Aucune réclamation enregistrée pour ce compte.', 'لا توجد شكاوى مسجلة لهذا الحساب.')}
          </div>
        ) : (
          visibleClaims.map((c) => (
            <article
              key={c.id}
              className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                    {c.sujet}
                  </h2>
                  <div className="text-[12px] text-light-on-surface-variant mt-0.5">
                    {c.client} · <span dir="ltr">{c.date}</span> ·{' '}
                    {c.cmd === 'Général' ? pick('Général', 'عام') : <span dir="ltr">{c.cmd}</span>}
                  </div>
                </div>
                <StatusBadge status={c.statut} />
              </div>
              <p className="font-body text-[14px] text-light-on-surface">{c.desc}</p>
              {c.reponse ? (
                <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant text-[14px]">
                  <strong>{pick('Réponse :', 'الرد :')}</strong> {c.reponse}
                </div>
              ) : canReplyClaims ? (
                <div className="flex flex-col gap-1 pt-3 border-t border-light-outline-variant">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      dir="auto"
                      value={replyDrafts[c.id] ?? ''}
                      onChange={(e) => {
                        const clean = sanitizeByRule('requiredText', e.target.value);
                        setReplyDrafts((prev) => ({ ...prev, [c.id]: clean }));
                        const check = validateField('requiredText', clean, {
                          minLength: 3,
                          maxLength: 1000,
                          label: pick('Réponse', 'الرد'),
                          lang,
                        });
                        setReplyErrors((prev) => ({ ...prev, [c.id]: check.error }));
                      }}
                      placeholder={pick('Saisir la réponse (min. 3 caractères)...', 'أدخل الرد (3 أحرف على الأقل)...')}
                      aria-label={pick(`Réponse à ${c.sujet}`, `الرد على ${c.sujet}`)}
                      className={getValidationInputClass(
                        'w-full sm:w-auto sm:flex-1 sm:min-w-52 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]',
                        Boolean(replyErrors[c.id]),
                        false
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = replyDrafts[c.id] ?? '';
                        const check = validateField('requiredText', val, {
                          minLength: 3,
                          maxLength: 1000,
                          label: pick('Réponse', 'الرد'),
                          lang,
                        });
                        if (!check.valid) {
                          setReplyErrors((prev) => ({ ...prev, [c.id]: check.error }));
                          return;
                        }
                        setReplyErrors((prev) => ({ ...prev, [c.id]: null }));
                        void replyClaim(c.id, check.normalized);
                      }}
                      className="w-full sm:w-auto px-4 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary cursor-pointer"
                    >
                      {pick('Répondre', 'إرسال الرد')}
                    </button>
                  </div>
                  <FieldFeedback error={replyErrors[c.id]} />
                </div>
              ) : (
                <div className="text-[12px] text-light-on-surface-variant italic">
                  {pick('En attente de traitement par votre agent commercial.', 'في انتظار معالجة الشكوى من طرف العون التجاري.')}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </AppShell>
  );
};

export const NotificationsView: React.FC = () => {
  const {
    scopedNotifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useStore();
  const { pick } = useLanguage();

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Notifications', 'الإشعارات')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Alertes de commandes, niveaux de stock et livraisons concernant votre espace.',
              'تنبيهات الطلبيات ومستويات المخزون والتوصيل الخاصة بحسابك.'
            )}
          </p>
        </div>
        {unreadNotificationsCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="w-full sm:w-auto px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
          >
            {pick('Tout marquer comme lu', 'تحديد الكل كمقروء')}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {scopedNotifications.length === 0 ? (
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-8 text-center text-[14px] text-light-on-surface-variant">
            {pick('Aucune notification pour ce compte.', 'لا توجد إشعارات لهذا الحساب.')}
          </div>
        ) : (
          scopedNotifications.map((n) => (
            <article
              key={n.id}
              className={`rounded-lg bg-light-surface-container-lowest border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${
                n.lu ? 'border-light-outline-variant' : 'border-brand-gold'
              }`}
            >
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[16px] font-semibold text-brand-navy">{n.titre}</h2>
                <p className="text-[14px] text-light-on-surface">{n.msg}</p>
                <span className="font-mono text-[12px] text-light-on-surface-variant" dir="ltr">{n.date}</span>
              </div>
              {n.lu ? (
                <span className="px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-label text-[11px] font-semibold">
                  {pick('Lue', 'مقروءة')}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="px-3.5 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
                >
                  {pick('Marquer comme lue', 'تحديد كمقروءة')}
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </AppShell>
  );
};
