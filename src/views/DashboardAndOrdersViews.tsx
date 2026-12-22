import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  trAnnexe,
  trDepot,
  trOrderMode,
  trPaymentMethod,
  trPayStatut,
  trProfil,
  trRole,
} from '../i18n/domain';
import { OrderStatus } from '../types';
import { BrandLogo } from '../components/BrandLogo';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { AppShell } from '../components/Shells';
import { StatusBadge } from '../components/StatusBadge';
import { FieldFeedback, getValidationInputClass } from '../components/FormControls';
import { sanitizeByRule, validateField } from '../utils/validation';
import {
  filterClaimsForUser,
  filterDeliveriesForUser,
  filterOrdersForUser,
  filterPaymentsForUser,
  getCanonicalRoleKey,
  isStaffRole,
} from '../utils/rbac';

export const DashboardView: React.FC = () => {
  const {
    user,
    cartCount,
    orders,
    products,
    claims,
    deliveries,
    scopedNotifications,
    payments,
    users,
    go,
  } = useStore();
  const { lang, t, fmtDA, pick } = useLanguage();

  const roleKey = getCanonicalRoleKey(user);
  const scopedOrders = filterOrdersForUser(orders, user);
  const scopedClaims = filterClaimsForUser(claims, user);
  const scopedPayments = filterPaymentsForUser(payments, orders, user);
  const myDeliveries = filterDeliveriesForUser(deliveries, user);

  const pending = scopedOrders.filter((o) => o.statut === 'en_attente').length;
  const deliveredOrdersCount = scopedOrders.filter((o) => o.statut === 'livree').length;
  const lowStock = products.filter((p) => p.stock < 20).length;
  const totalSales = scopedOrders
    .filter((o) => o.statut !== 'refusee')
    .reduce((s, o) => s + o.total, 0);
  const openClaims = scopedClaims.filter((c) => c.statut === 'en_cours').length;

  const topProducts = Object.entries(
    scopedOrders.reduce<Record<string, number>>((acc, o) => {
      if (o.statut === 'refusee') return acc;
      for (const it of o.items) {
        acc[it.nom] = (acc[it.nom] || 0) + it.qty;
      }
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxQty = Math.max(1, ...topProducts.map(([, q]) => q));

  const roleBannerConfig: Record<
    string,
    { badgeFr: string; badgeAr: string; descFr: string; descAr: string }
  > = {
    directeur_admin: {
      badgeFr: 'Direction Générale · Administration',
      badgeAr: 'الإدارة العامة · الإشراف الكامل',
      descFr: 'Supervision exécutive, comptes & rôles, catalogue CDS 2278, journal d’audit et base XAMPP.',
      descAr: 'الإشراف التنفيذي، إدارة الحسابات والصلاحيات، كتالوج CDS 2278، سجل التدقيق وقاعدة البيانات.',
    },
    agent_commercial: {
      badgeFr: 'Agent Commercial · CDS 2278',
      badgeAr: 'عون تجاري · المركز التجاري 2278',
      descFr: 'Validation des commandes en attente, suivi des stocks, facturation QR et affectation livreurs.',
      descAr: 'معالجة الطلبيات، مراقبة المخزون، إصدار الفواتير QR وتعيين الموزعين.',
    },
    livreur: {
      badgeFr: 'Livreur · Tournées Assignées',
      badgeAr: 'موزع · جولات التوصيل المسندة',
      descFr: 'Suivi exclusif de vos livraisons assignées, bons de livraison et signalement d’incidents.',
      descAr: 'متابعة جولات التوصيل المخصصة لك فقط ووصلات التسليم والتبليغ عن التعذر.',
    },
    client_pva: {
      badgeFr: 'Client PVA · Point de Vente Agréé',
      badgeAr: 'زبون PVA · نقطة بيع معتمدة',
      descFr: 'Approvisionnement réseau agréé (lubrifiants, pneumatiques, GPL) et factures personnelles.',
      descAr: 'تموين نقاط البيع المعتمدة (الزيوت، الإطارات، غاز البوتان) ومتابعة الفواتير الخاصة.',
    },
    client_gl: {
      badgeFr: 'Client GL · Station Gérance Libre',
      badgeAr: 'زبون GL · محطة تسيير حر',
      descFr: 'Gestion des commandes station GL, livraisons programmées et paiements dédiés.',
      descAr: 'إدارة طلبيات محطة التسيير الحر، المواعيد المجدولة والمدفوعات الخاصة.',
    },
    client_gd: {
      badgeFr: 'Client GD · Gestion Directe',
      badgeAr: 'زبون GD · التسيير المباشر',
      descFr: 'Approvisionnement direct NAFTAL (Code GD / Code K), suivi logistique et réclamations.',
      descAr: 'التموين المباشر نفطال (رمز GD / الكود K)، المتابعة اللوجستية والشكاوى.',
    },
    station_ss_gd: {
      badgeFr: 'Station S/S GD · Réseau Carburants & Service',
      badgeAr: 'محطة خدمات S/S GD · الشبكة المباشرة',
      descFr: 'Réapprovisionnement station-service S/S GD, lubrifiants, baies d’entretien et bons de livraison.',
      descAr: 'تموين محطة الخدمات S/S GD بالزيوت واللوازم ومتابعة وصولات التسليم.',
    },
  };

  const roleMeta = roleBannerConfig[roleKey] ?? roleBannerConfig.client_pva;

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block mb-1.5 px-2.5 py-0.5 rounded bg-brand-navy text-light-on-primary font-label text-[11px] font-semibold">
            {pick(roleMeta.badgeFr, roleMeta.badgeAr)}
          </span>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick(`Bonjour ${user.name}`, `مرحباً ${user.name}`)}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {trProfil(user.profilType || user.role, lang)}
            {user.code ? (
              <>
                {' · '}
                {pick('Code', 'الرمز')} <span className="font-mono" dir="ltr">{user.code}</span>
              </>
            ) : null}{' '}
            · {trAnnexe(user.annexe, lang)}
          </p>
          <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
            {pick(roleMeta.descFr, roleMeta.descAr)}
          </p>
        </div>
        {user.role === 'Livreur' ? (
          <button
            type="button"
            onClick={() => go('livraisons')}
            className="w-full sm:w-auto px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition"
          >
            {pick('Voir mes tournées', 'عرض جولات التوصيل')}
          </button>
        ) : isStaffRole(user.role) ? (
          <button
            type="button"
            onClick={() => go('catalogue')}
            className="w-full sm:w-auto px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition"
          >
            {pick('Gérer le catalogue', 'إدارة الكتالوج')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => go(cartCount > 0 ? 'panier' : 'catalogue')}
            className="w-full sm:w-auto px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition"
          >
            {pick('+ Nouvelle commande', '+ طلبية جديدة')}
          </button>
        )}
      </div>

      {/* Role-specific quick bar for each of the 7 roles */}
      {roleKey === 'directeur_admin' && (
        <section className="rounded-lg bg-light-surface-container-lowest border border-brand-navy/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[13px] font-medium text-brand-navy">
            {pick(
              `Supervision globale : ${users.length} comptes actifs · ${orders.length} commandes · ${products.length} références CDS 2278`,
              `الإشراف الشامل: ${users.length} حساباً نشطاً · ${orders.length} طلبية · ${products.length} مرجعاً`
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              [pick('Gestion du catalogue', 'إدارة الكتالوج'), 'catalogue'],
              [t('sideUsers'), 'utilisateurs'],
              [t('sideRoles'), 'roles'],
              [t('sideAudit'), 'journal'],
              [t('sideDatabase'), 'database'],
              [t('sideReports'), 'rapports'],
            ].map(([label, target]) => (
              <button
                key={target}
                type="button"
                onClick={() => go(target as Parameters<typeof go>[0])}
                className="px-3 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {roleKey === 'agent_commercial' && (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap gap-2">
          {[
            [`${t('sideOrders')} (${pending})`, 'commandes'],
            [t('sideDeliveries'), 'livraisons'],
            [t('sideStocks'), 'stocks'],
            [t('sideInvoices'), 'facture'],
            [t('sidePayments'), 'paiements'],
            [t('sideClaims'), 'reclamations'],
            [t('sideLocalites'), 'localites'],
          ].map(([label, target]) => (
            <button
              key={target}
              type="button"
              onClick={() => go(target as Parameters<typeof go>[0])}
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
            >
              {label}
            </button>
          ))}
        </section>
      )}

      {user.role === 'Client' && (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap gap-2">
          {[
            [t('sideCatalog'), 'catalogue'],
            [`${t('navCart')} (${cartCount})`, 'panier'],
            [t('sideMyOrders'), 'commandes'],
            [t('navTrack'), 'suivi'],
            [t('sideMyInvoices'), 'facture'],
            [t('sideMyPayments'), 'paiements'],
            [t('sideNotifications'), 'notifications'],
            [t('sideMyClaims'), 'reclamations'],
            [t('sideReviews'), 'avis'],
            [t('sideProfile'), 'profil'],
          ].map(([label, target]) => (
            <button
              key={label}
              type="button"
              onClick={() => go(target as Parameters<typeof go>[0])}
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
            >
              {label}
            </button>
          ))}
        </section>
      )}

      {user.role !== 'Livreur' && user.role !== 'Client' && lowStock > 0 && (
        <div className="rounded-lg bg-light-error-container text-light-on-error-container px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[13px] font-medium">
            <strong>{pick('Alerte stock faible :', 'تنبيه انخفاض المخزون :')}</strong>{' '}
            {pick(
              `${lowStock} produit(s) CDS 2278 sont passés sous le seuil minimum (20 unités).`,
              `${lowStock} منتج(ات) في المركز التجاري CDS 2278 انخفضت تحت الحد الأدنى (20 وحدة).`
            )}
          </div>
          <button
            type="button"
            onClick={() => go('stocks')}
            className="px-3.5 py-1.5 rounded bg-brand-navy text-light-on-primary font-label text-[12px] font-semibold cursor-pointer"
          >
            {pick('Vérifier les stocks', 'فحص المخزون')}
          </button>
        </div>
      )}

      {user.role === 'Livreur' ? (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
              <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                {t('dashAssignedDeliveries')}
              </div>
              <div className="font-headline text-[34px] font-bold text-brand-navy mt-2 tabular-nums">
                {myDeliveries.length}
              </div>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
              <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                {pick('Mes livraisons en cours', 'توصيلاتي الجارية')}
              </div>
              <div className="font-headline text-[34px] font-bold text-brand-navy mt-2 tabular-nums">
                {myDeliveries.filter((d) => d.statut === 'en_cours').length}
              </div>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
              <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                {pick('Livraisons clôturées', 'التوصيلات المكتملة')}
              </div>
              <div className="font-headline text-[34px] font-bold text-success mt-2 tabular-nums">
                {myDeliveries.filter((d) => d.statut === 'livree').length}
              </div>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
              <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                {t('dashFailedDeliveries')}
              </div>
              <div className="font-headline text-[34px] font-bold text-light-error mt-2 tabular-nums">
                {myDeliveries.filter((d) => d.statut === 'echec').length}
              </div>
            </article>
          </section>

          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {t('dashAssignedListTitle')}
              </h2>
              <button
                type="button"
                onClick={() => go('livraisons')}
                className="font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
              >
                {t('dashSeeAllDeliveries')}
              </button>
            </div>
            {myDeliveries.length === 0 ? (
              <p className="text-[14px] text-light-on-surface-variant">{t('delivNoAssigned')}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myDeliveries.slice(0, 6).map((d) => (
                  <div
                    key={d.id}
                    className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-bold text-brand-navy" dir="ltr">
                        {d.cmd}
                      </span>
                      <StatusBadge status={d.statut} />
                    </div>
                    <div className="text-[14px] font-semibold">{d.client}</div>
                    <div className="text-[12px] text-light-on-surface-variant">
                      {d.adresse} · <span dir="ltr">{d.prevue} ({d.creneau})</span>
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => go('facture', { orderId: d.cmd })}
                        className="px-3 py-1 rounded border border-brand-navy text-brand-navy font-label text-[11px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer"
                      >
                        {pick('Bon de livraison (BL)', 'وصل التسليم (BL)')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
              {user.role === 'Client'
                ? pick('Mes commandes', 'طلبياتي')
                : pick('Commandes totales', 'إجمالي الطلبيات')}
            </div>
            <div className="font-headline text-[34px] font-bold text-brand-navy mt-2 tabular-nums">
              {scopedOrders.length}
            </div>
            <div className="text-[12px] text-light-on-surface-variant mt-1">
              {pick(`${pending} en attente de validation`, `${pending} بانتظار المصادقة`)}
            </div>
          </article>
          <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
              {pick('Commandes livrées', 'الطلبيات المسلمة')}
            </div>
            <div className="font-headline text-[34px] font-bold text-success mt-2 tabular-nums">
              {deliveredOrdersCount}
            </div>
            <div className="text-[12px] text-light-on-surface-variant mt-1">
              {pick('Délai moyen : 24h – 48h', 'متوسط المهلة: 24 – 48 ساعة')}
            </div>
          </article>
          <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
              {user.role === 'Client'
                ? pick('Paiements validés', 'المدفوعات المصادق عليها')
                : pick('Notifications ciblées', 'الإشعارات الموجهة')}
            </div>
            <div className="font-headline text-[34px] font-bold text-brand-navy mt-2 tabular-nums">
              {user.role === 'Client'
                ? scopedPayments.filter((p) => p.statut === 'payee').length
                : scopedNotifications.length}
            </div>
            <div className="text-[12px] text-light-on-surface-variant mt-1">
              {user.role === 'Client'
                ? pick(`${openClaims} réclamation(s) en cours`, `${openClaims} شكوى قيد المعالجة`)
                : pick(`${lowStock} produit(s) en stock bas`, `${lowStock} منتج في مخزون منخفض`)}
            </div>
          </article>
          <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6">
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
              {user.role === 'Client'
                ? pick('Mon volume commandé', 'إجمالي قيمة طلبياتي')
                : pick('Volume des ventes', 'حجم المبيعات')}
            </div>
            <div className="font-headline text-[24px] font-bold text-brand-navy mt-2 tabular-nums">
              {fmtDA(totalSales)}
            </div>
            <div className="text-[12px] text-light-on-surface-variant mt-1">
              {pick('TVA 19 % incluse (TTC)', 'شامل الرسم على القيمة المضافة 19%')}
            </div>
          </article>
        </section>
      )}

      {user.role !== 'Livreur' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-8 min-w-0 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {user.role === 'Client'
                  ? pick('Mes commandes récentes', 'طلبياتي الأخيرة')
                  : pick('Commandes récentes', 'أحدث الطلبيات')}
              </h2>
              <button
                type="button"
                onClick={() => go('commandes')}
                className="font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
              >
                {pick('Toutes', 'عرض الكل')}
              </button>
            </div>
            <div className="overflow-x-auto rounded border border-light-outline-variant">
              {scopedOrders.length === 0 ? (
                <div className="p-6 text-center text-[14px] text-light-on-surface-variant">
                  {pick(
                    'Aucune commande enregistrée pour votre compte pour le moment.',
                    'لا توجد أي طلبيات مسجلة لحسابك في الوقت الحالي.'
                  )}
                </div>
              ) : (
                <table className="w-full min-w-[560px] text-start border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                        {pick('Commande', 'الطلبية')}
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                        {pick('Client', 'الزبون')}
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-end">
                        {pick('Montant', 'المبلغ')}
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                        {pick('Statut', 'الحالة')}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <span className="sr-only">{pick('Actions', 'الإجراءات')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {scopedOrders.slice(0, 5).map((o) => (
                      <tr key={o.id} className="hover:bg-light-surface-container-low">
                        <td className="px-4 py-3 font-mono text-[13px] font-semibold text-brand-navy whitespace-nowrap" dir="ltr">
                          {o.id}
                        </td>
                        <td className="px-4 py-3 font-body text-[14px]">{o.client}</td>
                        <td className="px-4 py-3 font-mono text-[13px] text-end tabular-nums whitespace-nowrap">
                          {fmtDA(o.total)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={o.statut} />
                        </td>
                        <td className="px-4 py-3 text-end">
                          <button
                            type="button"
                            onClick={() => go('commande-detail', { orderId: o.id })}
                            className="px-3 py-1 rounded border border-light-outline-variant font-label text-[12px] font-semibold text-brand-navy hover:bg-light-surface-container cursor-pointer"
                          >
                            {pick('Détails', 'التفاصيل')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section className="xl:col-span-4 min-w-0 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick('Produits les plus demandés', 'المنتجات الأكثر طلباً')}
              </h2>
              <div className="flex flex-col gap-2.5">
                {topProducts.map(([nom, qty]) => (
                  <div key={nom} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="font-medium text-brand-navy truncate">{nom}</span>
                      <span className="font-mono font-semibold tabular-nums shrink-0">
                        {qty} {pick('u.', 'و.')}
                      </span>
                    </div>
                    <progress
                      value={Math.round((qty / maxQty) * 100)}
                      max={100}
                      className="w-full h-2 rounded-full overflow-hidden accent-brand-navy"
                    />
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => go(user.role === 'Client' ? 'reclamations' : 'rapports')}
              className="w-full py-2.5 rounded border border-brand-navy text-brand-navy font-label text-[14px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
            >
              {user.role === 'Client'
                ? pick(`Réclamations (${openClaims})`, `الشكاوى (${openClaims})`)
                : pick('Ouvrir rapports complets', 'فتح التقارير الكاملة')}
            </button>
          </section>
        </div>
      )}
    </AppShell>
  );
};

export const CommandesView: React.FC = () => {
  const { user, cartCount, orders, orderFilter, setOrderFilter, go } = useStore();
  const { t, fmtDA, pick } = useLanguage();
  const [query, setQuery] = useState('');

  const baseOrders = filterOrdersForUser(orders, user);

  const list = baseOrders.filter(
    (o) =>
      (!orderFilter || o.statut === orderFilter) &&
      (!query ||
        o.id.toLowerCase().includes(query.toLowerCase()) ||
        o.client.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {user.role === 'Client'
              ? pick('Mes commandes', 'طلبياتي')
              : pick('Commandes', 'الطلبيات')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick('Suivi et validation des commandes.', 'متابعة والمصادقة على الطلبيات.')}
          </p>
        </div>
        {!isStaffRole(user.role) && user.role !== 'Livreur' && (
          <button
            type="button"
            onClick={() => go(cartCount > 0 ? 'panier' : 'catalogue')}
            className="w-full sm:w-auto px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer"
          >
            {pick('+ Nouvelle commande', '+ طلبية جديدة')}
          </button>
        )}
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
        <select
          aria-label={pick('Filtrer par statut', 'تصفية حسب الحالة')}
          value={orderFilter}
          onChange={(e) => setOrderFilter(e.target.value)}
          className="w-full sm:w-auto rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        >
          <option value="">{pick('Tous les statuts', 'جميع الحالات')}</option>
          <option value="en_attente">{t('stEnAttente')}</option>
          <option value="acceptee">{t('stAcceptee')}</option>
          <option value="en_preparation">{t('stEnPreparation')}</option>
          <option value="prete">{t('stPrete')}</option>
          <option value="en_livraison">{t('stEnLivraison')}</option>
          <option value="livree">{t('stLivree')}</option>
          <option value="refusee">{t('stRefusee')}</option>
        </select>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={pick('Rechercher par numéro ou client...', 'ابحث برقم الطلبية أو اسم الزبون...')}
          aria-label={pick('Rechercher une commande', 'البحث عن طلبية')}
          className="w-full sm:w-auto sm:flex-1 sm:min-w-52 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        />
      </div>

      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        {list.length === 0 ? (
          <div className="p-8 text-center text-[14px] text-light-on-surface-variant">
            {pick('Aucune commande ne correspond à vos critères.', 'لا توجد طلبيات تطابق معايير البحث.')}
          </div>
        ) : (
          <table className="w-full min-w-[640px] text-start border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                  {pick('Commande', 'الطلبية')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                  {pick('Date', 'التاريخ')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                  {pick('Client', 'الزبون')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-end">
                  {pick('Montant', 'المبلغ')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                  {pick('Statut', 'الحالة')}
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">{pick('Actions', 'الإجراءات')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {list.map((o) => (
                <tr key={o.id} className="hover:bg-light-surface-container-low">
                  <td className="px-4 py-3 font-mono text-[13px] font-semibold text-brand-navy whitespace-nowrap" dir="ltr">
                    {o.id}
                  </td>
                  <td className="px-4 py-3 font-body text-[14px] tabular-nums whitespace-nowrap" dir="ltr">
                    {o.date}
                  </td>
                  <td className="px-4 py-3 font-body text-[14px]">{o.client}</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-end tabular-nums whitespace-nowrap">
                    {fmtDA(o.total)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.statut} />
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => go('commande-detail', { orderId: o.id })}
                      className="px-3 py-1 rounded border border-light-outline-variant font-label text-[12px] font-semibold text-brand-navy hover:bg-light-surface-container cursor-pointer"
                    >
                      {pick('Détails', 'التفاصيل')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </AppShell>
  );
};

export const CommandeDetailView: React.FC = () => {
  const { user, orders, deliveries, selectedOrderId, updateOrderStatus, hasPermission, go } =
    useStore();
  const { lang, t, fmtDA, pick } = useLanguage();

  const accessibleOrders = filterOrdersForUser(orders, user);

  const order = accessibleOrders.find((o) => o.id === selectedOrderId) ?? accessibleOrders[0];
  const [nextStatus, setNextStatus] = useState<OrderStatus>(order?.statut ?? 'acceptee');
  const [motifRefus, setMotifRefus] = useState('');
  const [refusError, setRefusError] = useState<string | null>(null);

  useEffect(() => {
    if (order) {
      setNextStatus(order.statut);
      setMotifRefus(order.motifRefus || '');
      setRefusError(null);
    }
  }, [order]);

  if (!order) {
    return (
      <AppShell>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-light-on-surface-variant">
            {pick('Aucune commande accessible pour votre compte.', 'لا توجد أي طلبية متاحة لحسابك.')}
          </p>
          <button
            type="button"
            onClick={() => go('catalogue')}
            className="px-4 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold cursor-pointer"
          >
            {pick('Parcourir le catalogue', 'تصفح الكتالوج')}
          </button>
        </div>
      </AppShell>
    );
  }

  const linkedDelivery = deliveries.find((d) => d.cmd === order.id);

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => go('commandes')}
            className="inline-flex items-center gap-1 font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] rtl-flip" aria-hidden="true">
              arrow_back
            </span>
            <span>{pick('Commandes', 'الطلبيات')}</span>
          </button>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy" dir="ltr">
              {order.id}
            </h1>
            <StatusBadge status={order.statut} />
          </div>
        </div>
        <div className="sm:text-end">
          <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
            {pick('Montant total', 'المبلغ الإجمالي')}
          </div>
          <div className="font-mono text-[22px] sm:text-[24px] font-bold text-brand-navy tabular-nums">
            {fmtDA(order.total)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 min-w-0 flex flex-col gap-6">
          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick('Articles', 'المنتجات المطلوبة')}
              </h2>
              <button
                type="button"
                onClick={() => go('facture', { orderId: order.id })}
                className="px-4 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[13px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
              >
                {pick('Voir la facture PDF', 'عرض الفاتورة PDF')}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-start border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                      {pick('Produit', 'المنتج')}
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold">
                      {pick('Dépôt', 'المستودع')}
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                      {pick('Qté', 'الكمية')}
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-end">
                      {pick('Total', 'الإجمالي')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {order.items.map((it, idx) => (
                    <tr key={`${it.nom}-${idx}`}>
                      <td className="px-4 py-3 text-[14px] font-medium">{it.nom}</td>
                      <td className="px-4 py-3 text-[13px] text-light-on-surface-variant">
                        {trDepot(it.depot, lang)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-end tabular-nums">
                        {it.qty}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] font-semibold text-end tabular-nums whitespace-nowrap">
                        {fmtDA(it.qty * it.pu)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="xl:col-span-4 min-w-0 flex flex-col gap-6">
          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-2 text-[14px]">
            <h2 className="font-headline text-[20px] font-semibold text-brand-navy mb-1">
              {pick('Informations', 'معلومات الطلبية')}
            </h2>
            <div>
              <strong>{pick('Client :', 'الزبون :')}</strong> {order.client}
            </div>
            <div>
              <strong>{pick('Mode :', 'طريقة الاستلام :')}</strong> {trOrderMode(order.mode, lang)}
            </div>
            <div>
              <strong>{pick('Adresse :', 'العنوان :')}</strong> {order.adresse}
            </div>
            <div>
              <strong>{pick('Date :', 'التاريخ :')}</strong> <span dir="ltr">{order.date}</span>
            </div>
            <div>
              <strong>{pick('Paiement :', 'الدفع :')}</strong>{' '}
              {trPaymentMethod(order.paymentMethod || 'Virement bancaire', lang)} (
              {trPayStatut(order.paymentStatus === 'payee' ? 'Payée' : 'En attente', lang)})
            </div>
            {order.statut === 'refusee' && order.motifRefus && (
              <div className="p-2.5 rounded bg-light-error-container text-light-on-error-container text-[12px]">
                <strong>{pick('Motif du refus :', 'سبب الرفض :')}</strong> {order.motifRefus}
              </div>
            )}
            {linkedDelivery && (
              <div className="pt-2 mt-2 border-t border-light-outline-variant text-[13px]">
                <strong>{pick('Livreur :', 'الموزع :')}</strong>{' '}
                {linkedDelivery.livreur || (
                  <span className="italic text-light-on-surface-variant">
                    {pick('À affecter', 'بانتظار التعيين')}
                  </span>
                )}
              </div>
            )}
          </section>

          {hasPermission('valider_commandes') && (
            <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-3">
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick('Traitement', 'معالجة الطلبية')}
              </h2>
              {order.statut === 'en_attente' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(order.id, 'acceptee')}
                    className="py-2 rounded bg-success text-light-on-primary font-label text-[12px] font-semibold hover:brightness-95 cursor-pointer"
                  >
                    {pick('✓ Accepter', '✓ قبول الطلبية')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateOrderStatus(
                        order.id,
                        'refusee',
                        motifRefus.trim() ||
                          pick(
                            'Stock / dossier client non conforme',
                            'عدم مطابقة المخزون أو ملف الزبون'
                          )
                      )
                    }
                    className="py-2 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error-container cursor-pointer"
                  >
                    {pick('✕ Refuser', '✕ رفض الطلبية')}
                  </button>
                </div>
              )}
              <select
                aria-label={pick('Statut de la commande', 'حالة الطلبية')}
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
              >
                <option value="en_attente">{t('stEnAttente')}</option>
                <option value="acceptee">{t('stAcceptee')}</option>
                <option value="en_preparation">{t('stEnPreparation')}</option>
                <option value="prete">{t('stPrete')}</option>
                <option value="en_livraison">{t('stEnLivraison')}</option>
                <option value="livree">{t('stLivree')}</option>
                <option value="refusee">{t('stRefusee')}</option>
              </select>
              {nextStatus === 'refusee' && (
                <div className="flex flex-col gap-0.5">
                  <input
                    type="text"
                    dir="auto"
                    value={motifRefus}
                    maxLength={250}
                    onChange={(e) => {
                      const clean = sanitizeByRule('requiredText', e.target.value);
                      setMotifRefus(clean);
                      const check = validateField('requiredText', clean, {
                        minLength: 3,
                        maxLength: 250,
                        label: pick('Motif du refus', 'سبب الرفض'),
                        lang,
                      });
                      setRefusError(check.error);
                    }}
                    placeholder={pick(
                      'Motif du refus (min. 3 car., notifié au client)...',
                      'سبب الرفض (3 أحرف على الأقل، يتم إشعار الزبون به)...'
                    )}
                    className={getValidationInputClass(
                      'rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]',
                      Boolean(refusError),
                      false
                    )}
                  />
                  <FieldFeedback error={refusError} />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (nextStatus === 'refusee') {
                    const check = validateField('requiredText', motifRefus, {
                      minLength: 3,
                      maxLength: 250,
                      label: pick('Motif du refus', 'سبب الرفض'),
                      lang,
                    });
                    if (!check.valid) {
                      setRefusError(check.error);
                      return;
                    }
                    setRefusError(null);
                    updateOrderStatus(order.id, nextStatus, check.normalized);
                    return;
                  }
                  setRefusError(null);
                  updateOrderStatus(order.id, nextStatus, motifRefus);
                }}
                className="py-2.5 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary cursor-pointer transition-colors"
              >
                {pick('Mettre à jour', 'تحديث الحالة')}
              </button>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
};

export const FactureView: React.FC = () => {
  const { user, orders, deliveries, selectedOrderId, go } = useStore();
  const { lang, fmtDA, pick } = useLanguage();
  const isDriver = user.role === 'Livreur';
  const [docMode, setDocMode] = useState<'facture' | 'bl'>(isDriver ? 'bl' : 'facture');
  const effectiveMode: 'facture' | 'bl' = isDriver ? 'bl' : docMode;

  const myDeliveries = filterDeliveriesForUser(deliveries, user);
  const accessibleOrders = isDriver
    ? orders.filter((o) => myDeliveries.some((d) => d.cmd === o.id))
    : filterOrdersForUser(orders, user);

  const order = accessibleOrders.find((o) => o.id === selectedOrderId) ?? accessibleOrders[0];

  if (!order) {
    return (
      <AppShell>
        <p>{pick('Aucun document disponible pour votre compte.', 'لا توجد وثائق متاحة لحسابك.')}</p>
      </AppShell>
    );
  }

  const linkedDelivery = deliveries.find((d) => d.cmd === order.id);
  const totalHT = Math.round((order.total / 1.19) * 100) / 100;
  const totalTVA = Math.round((order.total - totalHT) * 100) / 100;
  const qrPayload = isDriver
    ? `BL-${order.id}|${order.date}`
    : `${effectiveMode === 'facture' ? 'FAC' : 'BL'}-${order.id}|TTC:${order.total}|${order.date}`;

  return (
    <AppShell>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              go(user.role === 'Livreur' ? 'livraisons' : 'commande-detail', { orderId: order.id })
            }
            className="inline-flex items-center gap-1 font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] rtl-flip" aria-hidden="true">
              arrow_back
            </span>
            <span>
              {user.role === 'Livreur'
                ? pick('Retour aux livraisons', 'العودة إلى التوصيلات')
                : pick(`Commande ${order.id}`, `الطلبية ${order.id}`)}
            </span>
          </button>
          {accessibleOrders.length > 1 && (
            <select
              aria-label={pick('Choisir une facture', 'اختيار فاتورة')}
              value={order.id}
              onChange={(e) => go('facture', { orderId: e.target.value })}
              className="rounded bg-light-surface-container-lowest border border-light-outline-variant px-2.5 py-1.5 text-[12px] font-mono"
            >
              {accessibleOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} — {o.client}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isDriver && (
            <button
              type="button"
              onClick={() => setDocMode('facture')}
              className={`px-3.5 py-2 rounded font-label text-[12px] font-semibold border cursor-pointer transition-colors ${
                effectiveMode === 'facture'
                  ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                  : 'border-light-outline-variant text-brand-navy hover:border-brand-navy'
              }`}
            >
              {pick('Facture commerciale', 'فاتورة تجارية')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setDocMode('bl')}
            className={`px-3.5 py-2 rounded font-label text-[12px] font-semibold border cursor-pointer transition-colors ${
              effectiveMode === 'bl'
                ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                : 'border-light-outline-variant text-brand-navy hover:border-brand-navy'
            }`}
          >
            {pick('Bon de Livraison (BL)', 'وصل التسليم (BL)')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold inline-flex items-center gap-1.5 hover:brightness-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              print
            </span>
            <span>{pick('Imprimer / PDF', 'طباعة / PDF')}</span>
          </button>
        </div>
      </div>

      <section className="max-w-4xl w-full mx-auto rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-8 flex flex-col gap-6 sm:gap-8">
        <header className="pb-5 sm:pb-6 border-b-4 border-brand-gold flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <BrandLogo className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-light-outline-variant p-0.5 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-headline text-[20px] sm:text-[24px] font-bold text-brand-navy">
                NAFTAL SERVICE
              </h1>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                {pick('Annexe commerciale Mostaganem · CDS 2278', 'الملحقة التجارية مستغانم · CDS 2278')}
              </p>
              <p className="font-mono text-[11px] text-light-on-surface-variant" dir="ltr">
                RC 99 B 9691 · Route des Dunes — Chéraga Alger
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="sm:text-end">
              <div className="font-mono text-[17px] sm:text-[20px] font-bold text-brand-navy break-words">
                {effectiveMode === 'facture'
                  ? pick(`Facture FAC-${order.id}`, `فاتورة FAC-${order.id}`)
                  : pick(`Bon de Livraison BL-${order.id}`, `وصل تسليم BL-${order.id}`)}
              </div>
              <div className="font-body text-[12px] text-light-on-surface-variant">
                {pick('Émis le', 'حُرّر بتاريخ')} <span dir="ltr">{order.date}</span>
              </div>
              <div className="mt-1">
                <StatusBadge status={order.paymentStatus === 'payee' && !isDriver ? 'payee' : order.statut} />
              </div>
            </div>
            <QrCodeSvg value={qrPayload} size={84} label={`QR ${order.id}`} />
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant uppercase">
              {effectiveMode === 'facture'
                ? pick('Facturé à', 'مفوتر إلى')
                : pick('Destinataire / Client', 'المرسل إليه / الزبون')}
            </div>
            <div className="font-headline text-[16px] font-semibold text-brand-navy mt-1">
              {order.client}
            </div>
            <div className="font-body text-[13px] text-light-on-surface-variant">
              {order.adresse}
            </div>
          </div>
          <div className="sm:text-end">
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant uppercase">
              {isDriver
                ? pick('Référence tournée & réception', 'مرجع التوصيل والاستلام')
                : pick('Référence & Paiement', 'المرجع وطريقة الدفع')}
            </div>
            <div className="font-mono font-semibold text-brand-navy mt-1" dir="ltr">{order.id}</div>
            <div className="font-body text-[12px] text-light-on-surface-variant">
              {trOrderMode(order.mode, lang)}
              {!isDriver && ` · ${trPaymentMethod(order.paymentMethod || 'Virement bancaire', lang)}`}
            </div>
            {effectiveMode === 'bl' && (
              <div className="font-body text-[12px] text-brand-navy font-semibold mt-1">
                {pick('Livreur :', 'الموزع :')}{' '}
                {linkedDelivery?.livreur || pick('À affecter', 'بانتظار التعيين')}
                {linkedDelivery?.creneau ? ` · ${linkedDelivery.creneau}` : ''}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-start border-collapse border border-light-outline-variant">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Produit', 'المنتج')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold">
                  {pick('Dépôt', 'المستودع')}
                </th>
                {effectiveMode === 'facture' && !isDriver && (
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                    {pick('PU TTC', 'سعر الوحدة TTC')}
                  </th>
                )}
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                  {pick('Qté', 'الكمية')}
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-end">
                  {effectiveMode === 'facture' && !isDriver
                    ? pick('Montant TTC', 'المبلغ TTC')
                    : pick('Contrôle livraison', 'مراقبة التسليم')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {order.items.map((it, idx) => (
                <tr key={`${it.nom}-${idx}`}>
                  <td className="px-4 py-3 text-[14px]">{it.nom}</td>
                  <td className="px-4 py-3 text-[13px] text-light-on-surface-variant">
                    {trDepot(it.depot, lang)}
                  </td>
                  {effectiveMode === 'facture' && !isDriver && (
                    <td className="px-4 py-3 font-mono text-[13px] text-end tabular-nums whitespace-nowrap">
                      {fmtDA(it.pu)}
                    </td>
                  )}
                  <td className="px-4 py-3 font-mono text-[13px] text-end tabular-nums">
                    {it.qty}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] font-semibold text-end tabular-nums whitespace-nowrap">
                    {effectiveMode === 'facture' && !isDriver
                      ? fmtDA(it.qty * it.pu)
                      : pick('Conforme [  ]', 'مطابق [  ]')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {effectiveMode === 'facture' && !isDriver ? (
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-light-outline-variant pt-4">
            <div className="text-[12px] text-light-on-surface-variant max-w-sm">
              {pick('Document authentifié par Code QR NAFTAL SERVICE. Vérifiable sur la page ', 'وثيقة موثقة برمز QR NAFTAL SERVICE. قابلة للتحقق في صفحة ')}
              <strong>{pick('Suivi & Vérification QR', 'المتابعة والتحقق عبر QR')}</strong>.
            </div>
            <div className="flex flex-col w-full sm:w-auto sm:items-end gap-1.5">
              <div className="text-[13px] text-light-on-surface-variant flex justify-between sm:justify-end gap-4 sm:gap-8 w-full">
                <span>{pick('Sous-total HT :', 'المجموع بدون رسم (HT) :')}</span>
                <span className="font-mono font-semibold tabular-nums text-brand-navy">
                  {fmtDA(totalHT)}
                </span>
              </div>
              <div className="text-[13px] text-light-on-surface-variant flex justify-between sm:justify-end gap-4 sm:gap-8 w-full">
                <span>{pick('TVA (19 %) :', 'الرسم على القيمة المضافة (19%) :')}</span>
                <span className="font-mono font-semibold tabular-nums text-brand-navy">
                  {fmtDA(totalTVA)}
                </span>
              </div>
              <div className="font-headline text-[18px] sm:text-[20px] font-bold text-brand-navy flex justify-between sm:justify-end gap-4 sm:gap-8 pt-2 border-t border-light-outline-variant mt-1 w-full">
                <span>{pick('Total TTC à payer :', 'المبلغ الإجمالي مستحق الدفع (TTC) :')}</span>
                <span className="font-mono tabular-nums">{fmtDA(order.total)}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-light-outline-variant">
            <div className="p-4 rounded border border-light-outline-variant min-h-24">
              <div className="font-label text-[11px] font-semibold uppercase text-light-on-surface-variant">
                {pick('Visa Magasinier (CDS 2278)', 'تأشيرة أمين المخزن (CDS 2278)')}
              </div>
            </div>
            <div className="p-4 rounded border border-light-outline-variant min-h-24">
              <div className="font-label text-[11px] font-semibold uppercase text-light-on-surface-variant">
                {pick('Visa Livreur', 'تأشيرة الموزع')} (
                {linkedDelivery?.livreur || pick('Non assigné', 'غير معيّن')})
              </div>
            </div>
            <div className="p-4 rounded border border-light-outline-variant min-h-24">
              <div className="font-label text-[11px] font-semibold uppercase text-light-on-surface-variant">
                {pick('Accusé de réception Client', 'إشعار استلام الزبون')}
              </div>
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
};

