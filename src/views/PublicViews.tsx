import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  trAnnexe,
  trCat,
  trOrderMode,
  trPaymentMethod,
  trProfil,
  trProfilePresetDesc,
  trSubCat,
  trUnit,
} from '../i18n/domain';
import { BrandLogo } from '../components/BrandLogo';
import { ProductPhoto } from '../components/ProductPhoto';
import { AppShell, PublicShell } from '../components/Shells';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBadge } from '../components/StatusBadge';
import { getCategoryImage } from '../data/productImages';
import { PROFILE_LOGIN_PRESETS } from '../data/accountsSeed';
import {
  FieldFeedback,
  getValidationInputClass,
  PasswordStrengthMeter,
  SmartInput,
} from '../components/FormControls';
import { FieldSchema, useSmartForm } from '../hooks/useSmartForm';
import { sanitizeByRule, validateField } from '../utils/validation';
import { filterOrdersForUser, isStaffRole } from '../utils/rbac';
import { LoginMode } from '../types';

const getPresetLoginMode = (roleBadge: string): LoginMode => {
  const lower = roleBadge.toLowerCase();
  if (lower.includes('administrateur') || lower.includes('directeur')) return 'directeur';
  if (lower.includes('employ') || lower.includes('livreur') || lower.includes('agent')) return 'employe';
  return 'client';
};

const LoginModeToggle: React.FC<{
  value: LoginMode;
  onChange: (mode: LoginMode) => void;
  variant: 'navy' | 'light';
  fullWidth?: boolean;
}> = ({ value, onChange, variant, fullWidth = false }) => {
  const { pick } = useLanguage();
  const options: Array<{ mode: LoginMode; label: string; icon: string }> = [
    { mode: 'client', label: pick('Client', 'زبون'), icon: 'person' },
    { mode: 'employe', label: pick('Employé', 'موظف'), icon: 'badge' },
    { mode: 'directeur', label: pick('Directeur', 'مدير'), icon: 'admin_panel_settings' },
  ];

  return (
    <div
      role="group"
      aria-label={pick('Choisir votre profil de connexion', 'اختر صفتك لتسجيل الدخول')}
      className={`${
        fullWidth ? 'grid grid-cols-3 w-full' : 'inline-flex items-center'
      } rounded-lg overflow-hidden border text-[12px] sm:text-[13px] font-label font-semibold ${
        variant === 'navy'
          ? 'border-light-on-primary-container bg-brand-navy/60'
          : 'border-light-outline-variant bg-light-surface-container-low'
      }`}
    >
      {options.map((opt, idx) => {
        const active = value === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.mode)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 cursor-pointer transition-colors whitespace-nowrap ${
              idx > 0
                ? variant === 'navy'
                  ? 'border-s border-light-on-primary-container/60'
                  : 'border-s border-light-outline-variant'
                : ''
            } ${
              active
                ? variant === 'navy'
                  ? 'bg-brand-gold text-light-on-secondary-container'
                  : 'bg-brand-navy text-light-on-primary'
                : variant === 'navy'
                ? 'text-light-on-primary hover:bg-light-primary'
                : 'text-brand-navy hover:bg-light-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {opt.icon}
            </span>
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};

const CATEGORY_CARDS = [
  {
    name: 'Lubrifiants',
    icon: 'oil_barrel',
    desc: 'Naftilia, Chelia, Tassilia, Tiska, Top Tec, Edge, Magnatec',
    descAr: 'نفطيليا، شيلية، تاسيليا، تيسكا، توب تيك، إيدج، ماغناتيك',
  },
  {
    name: 'Pneumatiques',
    icon: 'tire_repair',
    desc: 'Tourisme R13–R18, Continental, 4x4/SUV, Utilitaire, Poids Lourd',
    descAr: 'سياحي R13–R18، كونتيننتال، دفع رباعي، نفعية، الوزن الثقيل',
  },
  {
    name: 'GPL & Butane',
    icon: 'propane_tank',
    desc: 'Bouteilles B13 & 06 kg, Réchaud POP-1, Détendeurs, Polyvannes',
    descAr: 'قوارير B13 و 06 كغ، موقد POP-1، منظمات الضغط والصمامات',
  },
  {
    name: 'Batteries',
    icon: 'battery_charging_full',
    desc: 'Kits Batteries sèches 36 à 200 AH + Eau acidulée 1.28, Humide 63 AH',
    descAr: 'أطقم بطاريات جافة 36 إلى 200 أمبير + ماء حمضي 1.28، سائلة 63 أمبير',
  },
  {
    name: 'Liquides',
    icon: 'water_drop',
    desc: 'Glaceol G12/G13, Lave-glace, Shampoing auto, Eau déminéralisée',
    descAr: 'غلاسيول G12/G13، سائل غسل الزجاج، شامبو السيارات، ماء منزوع المعادن',
  },
  {
    name: 'Carburants',
    icon: 'local_gas_station',
    desc: 'Essence Sans Plomb & Gas Oil réseau S/S GD',
    descAr: 'بنزين بدون رصاص ومازوت شبكة محطات S/S GD',
  },
];

export const AccueilView: React.FC = () => {
  const { products, navigateToLoginWithCode, go } = useStore();
  const { lang, pick, fmtDA, t } = useLanguage();

  const featuredProducts = useMemo(() => {
    const preferredCats = ['Lubrifiants', 'Pneumatiques', 'GPL & Butane', 'Batteries'];
    const picked = preferredCats
      .map((cat) => products.find((p) => p.cat === cat))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    if (picked.length === 4) return picked;
    const seen = new Set(picked.map((p) => p.id));
    for (const p of products) {
      if (picked.length >= 4) break;
      if (!seen.has(p.id)) {
        seen.add(p.id);
        picked.push(p);
      }
    }
    return picked;
  }, [products]);

  const flagshipCategories = CATEGORY_CARDS.slice(0, 2);
  const secondaryCategories = CATEGORY_CARDS.slice(2);

  const onboardingSteps = [
    {
      num: '01',
      title: pick("Dépôt du dossier à l'annexe", 'إيداع الملف بالملحقة'),
      desc: pick(
        "Les partenaires professionnels soumettent leur dossier administratif auprès de l'annexe commerciale de Mostaganem.",
        'يودع الشركاء المهنيون ملفهم الإداري لدى الملحقة التجارية لمستغانم.'
      ),
    },
    {
      num: '02',
      title: pick('Remise du code client', 'استلام رمز الزبون'),
      desc: pick(
        "Après validation, l'annexe délivre un code d'accès personnel permettant de se connecter en toute sécurité.",
        'بعد دراسة الملف والمصادقة عليه، تسلم الملحقة رمز دخول شخصياً للولوج الآمن إلى البوابة.'
      ),
    },
    {
      num: '03',
      title: pick('Commande directe', 'إرسال الطلبية مباشرة'),
      desc: pick(
        'Consultez les tarifs officiels CDS 2278, composez votre panier et confirmez votre commande en un clic.',
        'اطلع على الأسعار الرسمية CDS 2278، أضف منتجاتك وأكد طلبيتك مباشرة بكل سهولة.'
      ),
    },
  ];

  const accessSpaces: Array<{
    mode: LoginMode;
    icon: string;
    title: string;
    method: string;
    desc: string;
    cta: string;
    primary?: boolean;
  }> = [
    {
      mode: 'client',
      icon: 'person',
      title: pick('Espace Client', 'فضاء الزبون'),
      method: pick('Code client uniquement', 'برمز الزبون فقط'),
      desc: pick(
        "Réservé aux partenaires disposant d'un code remis par l'annexe de Mostaganem.",
        'مخصص للشركاء الحاصلين على رمز الدخول المسلم من ملحقة مستغانم.'
      ),
      cta: pick('Accéder', 'دخول'),
      primary: true,
    },
    {
      mode: 'employe',
      icon: 'badge',
      title: pick('Espace Employé', 'فضاء الموظف'),
      method: pick('E-mail professionnel uniquement', 'بالبريد الإلكتروني المهني فقط'),
      desc: pick(
        'Destiné aux agents commerciaux et équipes de distribution habilitées.',
        'مخصص للأعوان التجاريين وفرق التوزيع المعتمدة.'
      ),
      cta: pick('Connexion', 'دخول'),
    },
    {
      mode: 'directeur',
      icon: 'admin_panel_settings',
      title: pick('Espace Direction', 'فضاء المدير'),
      method: pick('E-mail de direction uniquement', 'ببريد الإدارة فقط'),
      desc: pick(
        'Supervision générale, administration des comptes et gestion du catalogue.',
        'الإشراف العام، تسيير الحسابات وإدارة الكتالوج الرسمي.'
      ),
      cta: pick('Connexion', 'دخول'),
    },
  ];

  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="rounded-2xl bg-brand-navy text-light-on-primary overflow-hidden border border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col items-start gap-5 min-w-0">
            <p className="font-label text-[12px] font-semibold uppercase tracking-widest text-brand-gold">
              {pick('Annexe de Mostaganem · Catalogue CDS 2278', 'ملحقة مستغانم · كتالوج CDS 2278')}
            </p>
            <h1 className="font-headline text-[32px] sm:text-[42px] lg:text-[46px] leading-[1.08] tracking-tight font-bold text-light-on-primary text-balance">
              {pick('Portail commercial NAFTAL SERVICE', 'البوابة التجارية نفطال سيرفيس')}
            </h1>
            <p className="font-body text-[15px] sm:text-[16px] leading-relaxed text-light-inverse-primary max-w-[52ch]">
              {pick(
                'Consultez les tarifs officiels des lubrifiants, pneumatiques, GPL, batteries et liquides. Les clients professionnels commandent directement avec leur code délivré par l’annexe.',
                'اطلع على الأسعار الرسمية للزيوت، الإطارات، قوارير الغاز، البطاريات والسوائل. يرسل الزبائن المهنيون طلبياتهم مباشرة باستخدام الرمز المسلم من الملحقة.'
              )}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => go('catalogue')}
                className="px-6 py-3 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition text-center"
              >
                {pick('Explorer le catalogue', 'تصفح الكتالوج')}
              </button>
              <button
                type="button"
                onClick={() => navigateToLoginWithCode('', 'client')}
                className="px-6 py-3 rounded-lg border border-white/30 text-light-on-primary font-label text-[14px] font-semibold hover:bg-white/10 whitespace-nowrap cursor-pointer transition-colors text-center"
              >
                {pick('Se connecter', 'تسجيل الدخول')}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 border-t border-white/15 w-full">
              <span className="font-label text-[12px] font-semibold text-light-inverse-primary whitespace-nowrap">
                {pick('Vous êtes :', 'أنت :')}
              </span>
              <LoginModeToggle
                value="client"
                variant="navy"
                onChange={(mode) => navigateToLoginWithCode('', mode)}
              />
            </div>
          </div>

          <div className="lg:col-span-6 h-full p-4 pt-0 lg:p-6 lg:ps-0">
            <div className="relative h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] rounded-xl overflow-hidden bg-brand-navy border border-white/10">
              <img
                src={getCategoryImage('Carburants')}
                alt={pick('Station-service NAFTAL', 'محطة خدمات نفطال')}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/85 via-brand-navy/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-light-surface-container-lowest p-1 border-2 border-brand-gold shrink-0">
                  <BrandLogo
                    alt={pick('Emblème NAFTAL SERVICE', 'شعار نفطال سيرفيس')}
                    className="w-full h-full rounded-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-headline text-[15px] font-bold text-light-on-primary truncate">
                    {pick('NAFTAL SERVICE · CDS 2278', 'نفطال سيرفيس · CDS 2278')}
                  </div>
                  <div className="font-body text-[12px] text-light-inverse-primary truncate">
                    {pick(
                      'Votre satisfaction, notre priorité',
                      'رضاكم هو أولويتنا'
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Service & Catalog Highlights Bar */}
      <section className="rounded-xl border border-light-outline-variant overflow-hidden bg-light-outline-variant">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px">
          <div className="bg-light-surface-container-lowest p-5 sm:p-6">
            <div className="font-headline text-[28px] sm:text-[32px] font-bold text-brand-navy tabular-nums leading-none">
              {products.length}
            </div>
            <div className="font-label text-[13px] font-semibold text-light-on-surface mt-2">
              {pick('Références officielles', 'منتج رسمي')}
            </div>
            <div className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
              {pick('Tarification CDS 2278 à jour', 'الأسعار الرسمية المحدثة')}
            </div>
          </div>

          <div className="bg-light-surface-container-lowest p-5 sm:p-6">
            <div className="font-headline text-[28px] sm:text-[32px] font-bold text-brand-navy tabular-nums leading-none">
              {CATEGORY_CARDS.length}
            </div>
            <div className="font-label text-[13px] font-semibold text-light-on-surface mt-2">
              {pick('Gammes certifiées', 'تشكيلات معتمدة')}
            </div>
            <div className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
              {pick('Lubrifiants, Pneus, GPL & plus', 'زيوت، إطارات، غاز والمزيد')}
            </div>
          </div>

          <div className="bg-light-surface-container-lowest p-5 sm:p-6">
            <div className="font-headline text-[28px] sm:text-[32px] font-bold text-brand-navy tabular-nums leading-none">
              24/7
            </div>
            <div className="font-label text-[13px] font-semibold text-light-on-surface mt-2">
              {pick('Commande directe', 'طلبيات مباشرة')}
            </div>
            <div className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
              {pick('Traitement rapide par l’annexe', 'معالجة سريعة من طرف الملحقة')}
            </div>
          </div>

          <div className="bg-light-surface-container-lowest p-5 sm:p-6">
            <div className="font-headline text-[28px] sm:text-[32px] font-bold text-brand-navy leading-none">
              FR / AR
            </div>
            <div className="font-label text-[13px] font-semibold text-light-on-surface mt-2">
              {pick('Portail bilingue', 'بوابة ثنائية اللغة')}
            </div>
            <div className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
              {pick('Français et Arabe intégral', 'فرنسية وعربية متكاملة')}
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Product Gammes Showcase */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-headline text-[24px] sm:text-[28px] font-bold tracking-tight text-brand-navy">
              {pick('Gammes de produits', 'تشكيلات المنتجات')}
            </h2>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
              {pick(
                'Parcourez les six familles disponibles dans le catalogue officiel CDS 2278.',
                'تصفح الفئات الست المتوفرة في الكتالوج الرسمي CDS 2278.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => go('catalogue', { category: 'Toutes' })}
            className="inline-flex items-center gap-1.5 font-label text-[14px] font-semibold text-brand-navy hover:text-light-secondary whitespace-nowrap cursor-pointer transition-colors"
          >
            <span>{pick('Tout afficher', 'عرض الكل')}</span>
            <span className="material-symbols-outlined text-[18px] rtl-flip" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {flagshipCategories.map((c) => {
            const count = products.filter((p) => p.cat === c.name).length;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => go('catalogue', { category: c.name })}
                className="group md:col-span-6 text-start rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col hover:border-brand-navy transition-colors cursor-pointer"
              >
                <div className="aspect-[16/9] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden">
                  <img
                    src={getCategoryImage(c.name)}
                    alt={trCat(c.name, lang)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 sm:p-6 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-headline text-[20px] font-bold text-brand-navy">
                      {trCat(c.name, lang)}
                    </h3>
                    <p className="font-body text-[13px] text-light-on-surface-variant mt-1 leading-relaxed">
                      {pick(c.desc, c.descAr)}
                    </p>
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-brand-navy tabular-nums whitespace-nowrap shrink-0">
                    {count} {pick('réf.', 'مرجع')}
                  </span>
                </div>
              </button>
            );
          })}

          {secondaryCategories.map((c) => {
            const count = products.filter((p) => p.cat === c.name).length;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => go('catalogue', { category: c.name })}
                className="group md:col-span-6 lg:col-span-3 text-start rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col hover:border-brand-navy transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden">
                  <img
                    src={getCategoryImage(c.name)}
                    alt={trCat(c.name, lang)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-headline text-[16px] font-bold text-brand-navy truncate">
                        {trCat(c.name, lang)}
                      </h3>
                      <span className="font-mono text-[11px] font-semibold text-light-on-surface-variant tabular-nums shrink-0">
                        {count}
                      </span>
                    </div>
                    <p className="font-body text-[12px] text-light-on-surface-variant mt-1 leading-relaxed line-clamp-2">
                      {pick(c.desc, c.descAr)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Catalog Selection */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-headline text-[24px] sm:text-[28px] font-bold tracking-tight text-brand-navy">
              {pick('Sélection du catalogue', 'مختارات من الكتالوج')}
            </h2>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
              {pick(
                'Aperçu représentatif des quatre principales gammes disponibles immédiatement.',
                'عرض مختار من الفئات الأربع الرئيسية المتوفرة في المخزون.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => go('catalogue')}
            className="inline-flex items-center gap-1.5 font-label text-[14px] font-semibold text-brand-navy hover:text-light-secondary whitespace-nowrap cursor-pointer transition-colors"
          >
            <span>
              {pick(`Voir les ${products.length} produits`, `عرض جميع المنتجات (${products.length})`)}
            </span>
            <span className="material-symbols-outlined text-[18px] rtl-flip" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {featuredProducts.map((p) => (
            <article
              key={p.id}
              className="group h-full rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col hover:border-brand-navy transition-colors"
            >
              <button
                type="button"
                onClick={() => go('produit-detail', { productId: p.id })}
                className="aspect-[4/3] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden cursor-pointer"
              >
                <ProductPhoto
                  nom={p.nom}
                  cat={p.cat}
                  sub={p.sub}
                  refCode={p.ref}
                  icon={p.icon}
                  image={p.image}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="flex-1 flex flex-col gap-1">
                  <div className="font-label text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                    {trCat(p.cat, lang)}
                  </div>
                  <h3 className="font-headline text-[16px] font-semibold text-light-on-surface leading-snug line-clamp-2">
                    {p.nom}
                  </h3>
                  <p className="font-mono text-[11px] text-light-on-surface-variant mt-0.5" dir="ltr">
                    {p.ref}
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                  <span className="font-mono text-[14px] font-bold text-brand-navy tabular-nums">
                    {fmtDA(p.prix)}
                  </span>
                  <button
                    type="button"
                    onClick={() => go('produit-detail', { productId: p.id })}
                    className="px-3.5 py-1.5 rounded-md bg-brand-navy text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {t('viewBtn')}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Onboarding & Role Access Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-[24px] sm:text-[28px] font-bold tracking-tight text-brand-navy">
              {pick('Comment accéder au portail', 'كيف تحصل على حساب الدخول')}
            </h2>
            <p className="font-body text-[14px] text-light-on-surface-variant mt-1.5 leading-relaxed">
              {pick(
                "L'accès aux commandes et aux outils professionnels est réservé aux comptes autorisés afin de garantir la fiabilité des transactions.",
                'يقتصر الولوج إلى الطلبيات والأدوات المهنية على الحسابات المعتمدة لضمان موثوقية وأمان جميع المعاملات.'
              )}
            </p>
          </div>

          <ol className="flex flex-col divide-y divide-light-outline-variant border-y border-light-outline-variant">
            {onboardingSteps.map((step) => (
              <li key={step.num} className="py-4 flex items-start gap-4">
                <span className="font-mono text-[13px] font-bold text-brand-gold tabular-nums pt-0.5 shrink-0">
                  {step.num}.
                </span>
                <div>
                  <h3 className="font-headline text-[15px] font-bold text-brand-navy">
                    {step.title}
                  </h3>
                  <p className="font-body text-[13px] text-light-on-surface-variant mt-1 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden divide-y divide-light-outline-variant">
            {accessSpaces.map((space) => (
              <div
                key={space.mode}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-brand-navy shrink-0">
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      {space.icon}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="font-headline text-[17px] font-bold text-brand-navy">
                        {space.title}
                      </h3>
                      <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                        {space.method}
                      </span>
                    </div>
                    <p className="font-body text-[13px] text-light-on-surface-variant mt-1 leading-relaxed">
                      {space.desc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToLoginWithCode('', space.mode)}
                  className={`px-5 py-2.5 rounded-lg font-label text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    space.primary
                      ? 'bg-light-secondary-container text-light-on-secondary-container hover:brightness-95'
                      : 'border border-brand-navy text-brand-navy hover:bg-brand-navy hover:text-light-on-primary'
                  }`}
                >
                  {space.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Final Action Band */}
      <section className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="max-w-xl">
          <h2 className="font-headline text-[20px] sm:text-[22px] font-bold text-brand-navy text-balance">
            {pick(
              'Prêt à consulter les tarifs officiels CDS 2278 ?',
              'هل أنت جاهز للاطلاع على الأسعار الرسمية CDS 2278؟'
            )}
          </h2>
          <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
            {pick(
              'Accédez librement au catalogue complet ou connectez-vous à votre espace dédié.',
              'تصفح الكتالوج الكامل بحرية أو سجل الدخول إلى فضائك المخصص.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go('catalogue')}
            className="px-5 py-2.5 rounded-lg bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary whitespace-nowrap cursor-pointer transition-colors"
          >
            {pick('Ouvrir le catalogue', 'فتح الكتالوج')}
          </button>
          <button
            type="button"
            onClick={() => navigateToLoginWithCode('', 'client')}
            className="px-5 py-2.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-brand-navy font-label text-[13px] font-semibold hover:border-brand-navy whitespace-nowrap cursor-pointer transition-colors"
          >
            {pick('Connexion', 'تسجيل الدخول')}
          </button>
        </div>
      </section>
    </PublicShell>
  );
};

export const CatalogueView: React.FC = () => {
  const {
    products,
    categories,
    catalogCategory,
    catalogQuery,
    cartCount,
    user,
    hasPermission,
    setCatalogCategory,
    setCatalogQuery,
    addToCart,
    deleteProduct,
    go,
  } = useStore();
  const { lang, pick, fmtDA, t } = useLanguage();
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  const staffMode = user.authenticated && isStaffRole(user.role);
  const canManageCatalog = hasPermission('gerer_catalogue');
  const Shell = staffMode ? AppShell : PublicShell;

  const deleteTarget =
    deleteTargetId !== null ? products.find((p) => p.id === deleteTargetId) ?? null : null;

  const categoryTabs = ['Toutes', ...categories.map((c) => c.nom)];
  const filtered = products.filter(
    (p) =>
      (catalogCategory === 'Toutes' || p.cat === catalogCategory) &&
      (!catalogQuery ||
        p.nom.toLowerCase().includes(catalogQuery.toLowerCase()) ||
        p.ref.toLowerCase().includes(catalogQuery.toLowerCase()) ||
        p.sub.toLowerCase().includes(catalogQuery.toLowerCase()))
  );

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {staffMode
              ? pick(
                  `Gestion du catalogue (${filtered.length})`,
                  `إدارة الكتالوج والمنتجات (${filtered.length})`
                )
              : pick(
                  `Catalogue des produits (${filtered.length})`,
                  `كتالوج المنتجات (${filtered.length})`
                )}
          </h1>
          <p className="font-body text-[13px] sm:text-[14px] text-light-on-surface-variant">
            {staffMode
              ? pick(
                  'Espace d’administration CDS 2278 : ajoutez, modifiez ou supprimez des produits. Aucune fonction d’achat dans l’espace de gestion.',
                  'فضاء الإدارة CDS 2278: إضافة أو تعديل أو حذف منتجات الكتالوج. لا توجد خاصية شراء في فضاء الإدارة.'
                )
              : pick(
                  'Inventaire officiel CDS 2278 · Compte actif :',
                  'المخزون الرسمي CDS 2278 · الحساب النشط :'
                )}
            {!staffMode && (
              <>
                {' '}
                {user.name}
                {user.code ? (
                  <>
                    {' '}
                    (<span dir="ltr">{user.code}</span>)
                  </>
                ) : null}
                .
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {canManageCatalog && (
            <button
              type="button"
              onClick={() => go('produit-form')}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>{pick('Ajouter un produit', 'إضافة منتج')}</span>
            </button>
          )}
          {!staffMode && user.role !== 'Livreur' && (
            <button
              type="button"
              onClick={() => go('panier')}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer tabular-nums transition"
            >
              {pick(`Mon panier (${cartCount})`, `سلة المشتريات (${cartCount})`)}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={pick('Filtrer par catégorie', 'تصفية حسب الفئة')}>
        {categoryTabs.map((c) => {
          const count =
            c === 'Toutes' ? products.length : products.filter((p) => p.cat === c).length;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCatalogCategory(c)}
              className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded font-label text-[12px] sm:text-[13px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                catalogCategory === c
                  ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                  : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-brand-navy'
              }`}
            >
              {c === 'Toutes' ? t('allLabel') : trCat(c, lang)} ({count})
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-3 sm:p-4 flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3">
        <span
          className="material-symbols-outlined text-light-on-surface-variant text-[20px] shrink-0"
          aria-hidden="true"
        >
          search
        </span>
        <input
          type="search"
          value={catalogQuery}
          onChange={(e) => setCatalogQuery(e.target.value)}
          placeholder={pick(
            'Rechercher par désignation, référence ou dimension...',
            'ابحث بالاسم أو المرجع أو المقاس...'
          )}
          aria-label={pick('Rechercher un produit', 'البحث عن منتج')}
          className="flex-1 min-w-0 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] text-light-on-surface focus:outline-none focus:border-brand-navy"
        />
        {catalogQuery && (
          <button
            type="button"
            onClick={() => setCatalogQuery('')}
            className="px-3 py-2 rounded border border-light-outline-variant text-[12px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer shrink-0"
          >
            {pick('Effacer', 'مسح')}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-10 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-[42px] text-brand-navy" aria-hidden="true">
            inventory_2
          </span>
          <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
            {pick('Aucun produit trouvé', 'لم يتم العثور على أي منتج')}
          </h2>
          <p className="text-[14px] text-light-on-surface-variant">
            {pick(
              'Essayez un autre mot-clé ou réinitialisez les filtres de catégorie.',
              'جرّب كلمة بحث أخرى أو أعد ضبط مرشحات الفئات.'
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setCatalogCategory('Toutes');
              setCatalogQuery('');
            }}
            className="px-5 py-2.5 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold cursor-pointer"
          >
            {pick('Afficher tout le catalogue', 'عرض الكتالوج بالكامل')}
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => go('produit-detail', { productId: p.id })}
                className="relative aspect-[4/3] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden cursor-pointer"
              >
                <ProductPhoto
                  nom={p.nom}
                  cat={p.cat}
                  sub={p.sub}
                  refCode={p.ref}
                  icon={p.icon}
                  image={p.image}
                  showBadge
                  className="w-full h-full object-cover"
                />
                <span
                  dir="ltr"
                  className="absolute bottom-2 end-2 px-2 py-0.5 rounded bg-light-surface-container-lowest/90 border border-light-outline-variant font-mono text-[11px] font-semibold text-brand-navy"
                >
                  {p.ref}
                </span>
              </button>
              <div className="p-5 flex-1 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-label font-medium text-light-on-surface-variant">
                    {trCat(p.cat, lang)} · {trSubCat(p.sub, lang)}
                  </span>
                  <span
                    className={`font-body font-semibold tabular-nums ${
                      p.stock < 20 ? 'text-light-error' : 'text-success'
                    }`}
                  >
                    {pick('Stock :', 'المخزون :')} {p.stock}
                  </span>
                </div>
                <div className="flex-1">
                  <button
                    type="button"
                    onClick={() => go('produit-detail', { productId: p.id })}
                    className="text-start font-headline text-[18px] font-semibold text-light-on-surface hover:text-brand-navy cursor-pointer leading-snug"
                  >
                    {p.nom}
                  </button>
                  <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
                    {p.desc}
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[15px] font-bold text-brand-navy tabular-nums">
                      {fmtDA(p.prix)}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant ms-1">
                      / {trUnit(p.unite, lang)}
                    </span>
                  </div>
                  {staffMode ? (
                    canManageCatalog ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => go('produit-detail', { productId: p.id, edit: true })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            edit
                          </span>
                          <span>{pick('Modifier', 'تعديل')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(p.id)}
                          aria-label={pick(`Supprimer ${p.nom}`, `حذف ${p.nom}`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error hover:text-light-on-error whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            delete
                          </span>
                          <span>{pick('Supprimer', 'حذف')}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => go('produit-detail', { productId: p.id })}
                        className="px-3.5 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {pick('Consulter', 'عرض')}
                      </button>
                    )
                  ) : (
                    user.role !== 'Livreur' && (
                      <button
                        type="button"
                        disabled={p.stock <= 0}
                        onClick={() => addToCart(p.id, 1)}
                        className="px-4 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {pick('+ Panier', '+ السلة')}
                      </button>
                    )
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        tone="danger"
        title={pick('Supprimer ce produit ?', 'حذف هذا المنتج؟')}
        description={
          deleteTarget
            ? pick(
                `La référence ${deleteTarget.ref} (${deleteTarget.nom}) sera définitivement supprimée du catalogue.`,
                `سيتم حذف المرجع ${deleteTarget.ref} (${deleteTarget.nom}) نهائياً من الكتالوج.`
              )
            : ''
        }
        confirmLabel={pick('Supprimer définitivement', 'حذف نهائي')}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          setDeleteTargetId(null);
          await deleteProduct(id);
        }}
      />
    </Shell>
  );
};

export const ProduitDetailView: React.FC = () => {
  const {
    user,
    products,
    categories,
    reviews,
    selectedProductId,
    productEditMode,
    setProductEditMode,
    hasPermission,
    addToCart,
    buyNow,
    updateProduct,
    deleteProduct,
    addReview,
    go,
  } = useStore();
  const { lang, pick, fmtDA } = useLanguage();
  const product = products.find((p) => p.id === selectedProductId) ?? products[0];
  const staffMode = user.authenticated && isStaffRole(user.role);
  const Shell = staffMode ? AppShell : PublicShell;

  const [qtyStr, setQtyStr] = useState<string>('1');
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [revRating, setRevRating] = useState<number>(5);

  const editSchema = useMemo<
    Record<'nom' | 'cat' | 'sub' | 'prix' | 'unite' | 'desc', FieldSchema>
  >(
    () => ({
      nom: { rule: 'entityName', options: { maxLength: 180, label: pick('Nom du produit', 'اسم المنتج') } },
      cat: { rule: 'entityName', options: { maxLength: 100, label: pick('Catégorie', 'الفئة') } },
      sub: { rule: 'entityName', options: { required: false, maxLength: 120, label: pick('Sous-catégorie', 'الفئة الفرعية') } },
      prix: { rule: 'amount', options: { min: 1, max: 100000000, label: pick('Prix unitaire', 'سعر الوحدة') } },
      unite: { rule: 'entityName', options: { maxLength: 40, label: pick('Unité', 'الوحدة') } },
      desc: { rule: 'requiredText', options: { minLength: 3, maxLength: 600, label: pick('Description', 'الوصف') } },
    }),
    [pick]
  );
  const editForm = useSmartForm(
    {
      nom: product?.nom ?? '',
      cat: product?.cat ?? '',
      sub: product?.sub ?? '',
      prix: String(product?.prix ?? 0),
      unite: product?.unite ?? '',
      desc: product?.desc ?? '',
    },
    editSchema
  );

  const revSchema = useMemo<Record<'comment', FieldSchema>>(
    () => ({
      comment: { rule: 'requiredText', options: { minLength: 3, maxLength: 600, label: pick('Commentaire', 'التعليق') } },
    }),
    [pick]
  );
  const revForm = useSmartForm({ comment: '' }, revSchema);

  const canEditCatalog = hasPermission('gerer_catalogue');

  useEffect(() => {
    if (product) {
      editForm.resetForm({
        nom: product.nom,
        cat: product.cat,
        sub: product.sub,
        prix: String(product.prix),
        unite: product.unite,
        desc: product.desc,
      });
      setQtyStr('1');
      setQtyError(null);
      setEditing(Boolean(productEditMode && canEditCatalog));
      if (productEditMode) setProductEditMode(false);
    }
  }, [product?.id, productEditMode, canEditCatalog]);

  if (!product) {
    return (
      <Shell>
        <p>{pick('Produit introuvable.', 'المنتج غير موجود.')}</p>
      </Shell>
    );
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editForm.isSubmitting) return;
    if (!editForm.validateAll()) return;
    editForm.setIsSubmitting(true);
    try {
      await updateProduct(product.id, {
        nom: editForm.values.nom.trim() || product.nom,
        cat: editForm.values.cat.trim() || product.cat,
        sub: editForm.values.sub.trim() || product.sub,
        prix: Math.max(1, Number(editForm.values.prix) || product.prix),
        unite: editForm.values.unite.trim() || product.unite,
        desc: editForm.values.desc.trim() || product.desc,
      });
      setEditing(false);
    } finally {
      editForm.setIsSubmitting(false);
    }
  };

  const validateQtyBeforeAction = (): number | null => {
    const check = validateField('integer', qtyStr, {
      min: 1,
      max: Math.max(1, product.stock),
      label: pick('Quantité', 'الكمية'),
      lang,
    });
    if (!check.valid) {
      setQtyError(check.error);
      return null;
    }
    setQtyError(null);
    return Number(check.normalized);
  };

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => go('catalogue')}
          className="inline-flex items-center gap-1 font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px] rtl-flip" aria-hidden="true">
            arrow_back
          </span>
          <span>
            {staffMode
              ? pick('Gestion du catalogue', 'إدارة الكتالوج')
              : pick('Catalogue', 'الكتالوج')}
          </span>
        </button>
        {canEditCatalog && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {editing ? 'close' : 'edit'}
              </span>
              <span>
                {editing
                  ? pick('Annuler modification', 'إلغاء التعديل')
                  : pick('Modifier le produit', 'تعديل المنتج')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error hover:text-light-on-error cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                delete
              </span>
              <span>{pick('Supprimer', 'حذف المنتج')}</span>
            </button>
          </div>
        )}
      </div>
      <article className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-light-surface-container-low border-b lg:border-b-0 lg:border-e border-light-outline-variant flex flex-col justify-between">
          <div className="aspect-[4/3] w-full overflow-hidden">
            <ProductPhoto
              nom={product.nom}
              cat={product.cat}
              sub={product.sub}
              refCode={product.ref}
              icon={product.icon}
              image={product.image}
              showBadge
              className="w-full h-full object-cover"
              iconClassName="text-[76px]"
            />
          </div>
          <div className="px-5 py-3 border-t border-light-outline-variant font-mono text-[12px] text-light-on-surface-variant flex items-center justify-between">
            <span>
              {pick('Réf.', 'المرجع')} <span dir="ltr">{product.ref}</span>
            </span>
            <span dir="ltr">CDS {product.cds || '2278'}</span>
          </div>
        </div>
        <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between gap-6 min-w-0">
          <div className="flex flex-col gap-3">
            <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
              {trCat(product.cat, lang)} · {trSubCat(product.sub, lang)}
            </div>
            <h1 className="font-headline text-2xl sm:text-[30px] font-bold text-brand-navy">
              {product.nom}
            </h1>
            <p className="font-body text-[15px] sm:text-[16px] text-light-on-surface-variant leading-relaxed">
              {product.desc}
            </p>
            <div className="flex items-baseline gap-2 pt-2 flex-wrap">
              <span className="font-mono text-2xl sm:text-[30px] font-bold text-brand-navy tabular-nums">
                {fmtDA(product.prix)}
              </span>
              <span className="font-body text-[14px] text-light-on-surface-variant">
                / {trUnit(product.unite, lang)}
              </span>
            </div>
            <div
              className={`font-body text-[14px] font-semibold tabular-nums ${
                product.stock < 20 ? 'text-light-error' : 'text-success'
              }`}
            >
              {pick('Disponible :', 'المتوفر :')} {product.stock} {trUnit(product.unite, lang)}
            </div>
          </div>

          {editing && canEditCatalog ? (
            <form
              onSubmit={handleSaveEdit}
              noValidate
              className="pt-4 border-t border-light-outline-variant grid grid-cols-1 sm:grid-cols-2 gap-3 items-start"
            >
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label htmlFor="edit-nom" className="font-label text-[12px] font-semibold">
                  {pick('Nom du produit *', 'اسم المنتج *')}
                </label>
                <SmartInput
                  id="edit-nom"
                  type="text"
                  maxLength={180}
                  {...editForm.getFieldProps('nom')}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-cat" className="font-label text-[12px] font-semibold">
                  {pick('Catégorie *', 'الفئة *')}
                </label>
                <select
                  id="edit-cat"
                  value={editForm.values.cat}
                  onChange={(e) => editForm.setFieldValue('cat', e.target.value)}
                  className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
                >
                  {Array.from(
                    new Set([...categories.map((c) => c.nom), editForm.values.cat].filter(Boolean))
                  ).map((c) => (
                    <option key={c} value={c}>
                      {trCat(c, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-sub" className="font-label text-[12px] font-semibold">
                  {pick('Sous-catégorie', 'الفئة الفرعية')}
                </label>
                <SmartInput
                  id="edit-sub"
                  type="text"
                  maxLength={120}
                  {...editForm.getFieldProps('sub')}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-prix" className="font-label text-[12px] font-semibold">
                  {pick('Prix unitaire (DA) *', 'سعر الوحدة (د.ج) *')}
                </label>
                <SmartInput
                  id="edit-prix"
                  type="text"
                  maxLength={12}
                  className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
                  {...editForm.getFieldProps('prix')}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-unite" className="font-label text-[12px] font-semibold">
                  {pick('Unité *', 'الوحدة *')}
                </label>
                <SmartInput
                  id="edit-unite"
                  type="text"
                  maxLength={40}
                  {...editForm.getFieldProps('unite')}
                />
              </div>
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label htmlFor="edit-desc" className="font-label text-[12px] font-semibold">
                  {pick('Description *', 'الوصف *')}
                </label>
                <textarea
                  id="edit-desc"
                  dir="auto"
                  rows={2}
                  maxLength={600}
                  value={editForm.values.desc}
                  onChange={(e) => editForm.setFieldValue('desc', e.target.value)}
                  onBlur={() => editForm.handleBlur('desc')}
                  className={getValidationInputClass(
                    'rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]',
                    Boolean(editForm.touched.desc && editForm.errors.desc),
                    Boolean(editForm.touched.desc && !editForm.errors.desc)
                  )}
                />
                <FieldFeedback error={editForm.touched.desc ? editForm.errors.desc : null} />
              </div>
              <div className="sm:col-span-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-[13px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
                >
                  {pick('Annuler', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={editForm.isSubmitting}
                  className="px-5 py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
                >
                  {pick('Enregistrer les modifications', 'حفظ التعديلات')}
                </button>
              </div>
            </form>
          ) : staffMode ? (
            <div className="pt-6 border-t border-light-outline-variant flex flex-col gap-3">
              <p className="text-[13px] text-light-on-surface-variant">
                {pick(
                  'Mode gestion : aucune option d’achat n’est affichée pour l’administration et les agents commerciaux.',
                  'وضع الإدارة: لا تظهر خيارات الشراء لحساب الإدارة والأعوان التجاريين.'
                )}
              </p>
              {canEditCatalog && (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      edit
                    </span>
                    <span>{pick('Modifier la fiche', 'تعديل المنتج')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded border border-light-error text-light-error font-label text-[13px] font-semibold hover:bg-light-error hover:text-light-on-error cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete
                    </span>
                    <span>{pick('Supprimer le produit', 'حذف المنتج')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => go('produit-form')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 cursor-pointer transition"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add
                    </span>
                    <span>{pick('Ajouter un produit', 'إضافة منتج')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : user.role === 'Livreur' ? (
            <div className="pt-6 border-t border-light-outline-variant text-[13px] text-light-on-surface-variant">
              {pick(
                'Consultation seule : le profil Livreur est dédié aux tournées et bons de livraison.',
                'عرض فقط: حساب الموزع مخصص لمتابعة جولات التوصيل ووصلات التسليم.'
              )}
            </div>
          ) : (
            <div className="pt-6 border-t border-light-outline-variant flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="detail-qty" className="sr-only">
                  {pick('Quantité', 'الكمية')}
                </label>
                <input
                  id="detail-qty"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={6}
                  value={qtyStr}
                  onChange={(e) => {
                    const clean = sanitizeByRule('integer', e.target.value);
                    setQtyStr(clean);
                    const check = validateField('integer', clean, {
                      min: 1,
                      max: Math.max(1, product.stock),
                      label: pick('Quantité', 'الكمية'),
                      lang,
                    });
                    setQtyError(check.error);
                  }}
                  className={getValidationInputClass(
                    'w-24 sm:w-28 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px] font-mono tabular-nums',
                    Boolean(qtyError),
                    false
                  )}
                />
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    const validQty = validateQtyBeforeAction();
                    if (validQty !== null) addToCart(product.id, validQty);
                  }}
                  className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded border border-brand-navy text-brand-navy font-label text-[14px] font-semibold hover:bg-brand-navy hover:text-light-on-primary disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
                >
                  {pick('Ajouter au panier', 'أضف إلى السلة')}
                </button>
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    const validQty = validateQtyBeforeAction();
                    if (validQty !== null) buyNow(product.id, validQty);
                  }}
                  className="w-full sm:w-auto px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 disabled:opacity-50 whitespace-nowrap cursor-pointer transition"
                >
                  {pick('Commander', 'اطلب الآن')}
                </button>
              </div>
              <FieldFeedback error={qtyError} />
            </div>
          )}
        </div>
      </article>

      {/* Avis clients sur ce produit */}
      <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
              {pick('Avis clients & évaluations', 'آراء وتقييمات الزبائن')}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant">
              {pick(
                `Partagez votre retour d'utilisation sur ${product.nom}.`,
                `شارك تجربتك حول المنتج ${product.nom}.`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => go('avis')}
            className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-brand-navy hover:underline cursor-pointer"
          >
            <span>{pick('Voir tous les avis', 'عرض جميع التقييمات')}</span>
            <span className="material-symbols-outlined text-[16px] rtl-flip" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (revForm.isSubmitting) return;
            if (!revForm.validateAll()) return;
            revForm.setIsSubmitting(true);
            try {
              addReview({
                productId: product.id,
                productName: product.nom,
                rating: revRating,
                comment: revForm.values.comment,
              });
              revForm.resetForm({ comment: '' });
            } finally {
              revForm.setIsSubmitting(false);
            }
          }}
          noValidate
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
        >
          <select
            aria-label={pick('Note produit', 'تقييم المنتج')}
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            className="md:col-span-3 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
          >
            <option value={5}>★★★★★ (5/5) {pick('Excellent', 'ممتاز')}</option>
            <option value={4}>★★★★☆ (4/5) {pick('Très bien', 'جيد جداً')}</option>
            <option value={3}>★★★☆☆ (3/5) {pick('Correct', 'مقبول')}</option>
            <option value={2}>★★☆☆☆ (2/5) {pick('Moyen', 'متوسط')}</option>
            <option value={1}>★☆☆☆☆ (1/5) {pick('Insuffisant', 'ضعيف')}</option>
          </select>
          <SmartInput
            id="detail-rev-comment"
            type="text"
            placeholder={pick(
              'Votre commentaire sur ce produit (min. 3 car.)...',
              'تعليقك حول هذا المنتج (3 أحرف على الأقل)...'
            )}
            maxLength={600}
            wrapperClassName="md:col-span-7 flex flex-col gap-0.5 min-w-0"
            className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px]"
            {...revForm.getFieldProps('comment')}
          />
          <button
            type="submit"
            disabled={revForm.isSubmitting}
            className="md:col-span-2 py-2 px-4 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary disabled:opacity-60 cursor-pointer"
          >
            {pick('Publier', 'نشر')}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {reviews
            .filter((r) => r.productId === product.id || r.productName === product.nom)
            .map((r) => (
              <div
                key={r.id}
                className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[13px] text-brand-navy">{r.client}</span>
                  <span className="font-mono text-[13px] text-brand-gold font-bold" dir="ltr">
                    {'★'.repeat(r.rating)}
                    {'☆'.repeat(5 - r.rating)}
                  </span>
                </div>
                <p className="text-[13px] text-light-on-surface">{r.comment}</p>
                <span className="text-[11px] font-mono text-light-on-surface-variant" dir="ltr">
                  {r.date}
                </span>
              </div>
            ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        tone="danger"
        title={pick('Supprimer ce produit ?', 'حذف هذا المنتج؟')}
        description={pick(
          `La référence ${product.ref} (${product.nom}) sera définitivement supprimée du catalogue.`,
          `سيتم حذف المرجع ${product.ref} (${product.nom}) نهائياً من الكتالوج.`
        )}
        confirmLabel={pick('Supprimer définitivement', 'حذف نهائي')}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          setConfirmDeleteOpen(false);
          const ok = await deleteProduct(product.id);
          if (ok) go('catalogue');
        }}
      />
    </Shell>
  );
};

export const PanierView: React.FC = () => {
  const {
    cart,
    products,
    user,
    localites,
    updateCartQty,
    removeFromCart,
    submitOrder,
    go,
  } = useStore();
  const { lang, pick, fmtDA } = useLanguage();
  const [mode, setMode] = useState('Livraison à domicile');
  const [paymentMethod, setPaymentMethod] = useState('Virement bancaire');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const checkoutSchema = useMemo<Record<'client' | 'adresse', FieldSchema>>(
    () => ({
      client: { rule: 'entityName', options: { label: pick('Client / Code client', 'الزبون / رمز الزبون') } },
      adresse: { rule: 'address', options: { label: pick('Adresse de livraison', 'عنوان التوصيل') } },
    }),
    [pick]
  );

  const checkoutForm = useSmartForm(
    {
      client: user.authenticated && user.code ? `${user.name} (${user.code})` : '',
      adresse: user.authenticated ? user.adresse || 'Route de Mazagran, Mostaganem' : '',
    },
    checkoutSchema
  );

  useEffect(() => {
    if (user.authenticated && user.code) {
      checkoutForm.resetForm({
        client: `${user.name} (${user.code})`,
        adresse: user.adresse || 'Route de Mazagran, Mostaganem',
      });
    } else if (!user.authenticated) {
      checkoutForm.resetForm({ client: '', adresse: '' });
    }
  }, [user.authenticated, user.code, user.name, user.adresse]);

  const rows = cart
    .map((item) => {
      const p = products.find((x) => x.id === item.productId);
      return p ? { ...item, p, sub: p.prix * item.qty } : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const total = rows.reduce((s, r) => s + r.sub, 0);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !checkoutForm.validateAll()) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await submitOrder({
        client: checkoutForm.values.client,
        mode,
        adresse: checkoutForm.values.adresse,
        paymentMethod,
      });
      if (!res.ok) {
        setSubmitError(
          res.error || pick('Impossible d’enregistrer la commande.', 'تعذر تسجيل الطلبية.')
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (user.authenticated && isStaffRole(user.role)) {
    return (
      <AppShell>
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-8 flex flex-col items-start gap-4">
          <h1 className="font-headline text-2xl font-bold text-brand-navy">
            {pick('Panier non disponible pour la gestion', 'سلة المشتريات غير متاحة لفضاء الإدارة')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              "L'espace de gestion (Administrateur / Employé commercial) permet d'ajouter, modifier et supprimer des produits du catalogue, et non de passer des achats.",
              'فضاء الإدارة (المدير / العون التجاري) مخصص لإضافة وتعديل وحذف منتجات الكتالوج، وليس للشراء.'
            )}
          </p>
          <button
            type="button"
            onClick={() => go('catalogue')}
            className="px-5 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 cursor-pointer"
          >
            {pick('Ouvrir la gestion du catalogue', 'فتح إدارة الكتالوج')}
          </button>
        </section>
      </AppShell>
    );
  }

  return (
    <PublicShell>
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => go('catalogue')}
          className="self-start inline-flex items-center gap-1 font-label text-[13px] font-semibold text-brand-navy hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px] rtl-flip" aria-hidden="true">
            arrow_back
          </span>
          <span>{pick('Catalogue', 'الكتالوج')}</span>
        </button>
        <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
          {pick('Mon panier', 'سلة المشتريات')}
        </h1>
      </div>

      {rows.length === 0 ? (
        <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-10 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-[48px] text-brand-navy" aria-hidden="true">
            shopping_cart
          </span>
          <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
            {pick('Votre panier est vide', 'سلة المشتريات فارغة')}
          </h2>
          <p className="text-[14px] text-light-on-surface-variant">
            {pick(
              'Parcourez notre catalogue pour ajouter des lubrifiants, pneumatiques ou équipements.',
              'تصفح الكتالوج لإضافة الزيوت أو الإطارات أو التجهيزات.'
            )}
          </p>
          <button
            type="button"
            onClick={() => go('catalogue')}
            className="px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 cursor-pointer"
          >
            {pick('Parcourir le catalogue', 'تصفح الكتالوج')}
          </button>
        </section>
      ) : (
        <>
          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <table className="w-full min-w-[540px] text-start border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    {pick('Produit', 'المنتج')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-end">
                    {pick('Prix', 'السعر')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    {pick('Quantité', 'الكمية')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-end">
                    {pick('Sous-total', 'المجموع الفرعي')}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">{pick('Actions', 'إجراءات')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {rows.map((r) => (
                  <tr key={r.p.id}>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-11 rounded border border-light-outline-variant overflow-hidden shrink-0 bg-light-surface-container-low">
                          <ProductPhoto
                            nom={r.p.nom}
                            cat={r.p.cat}
                            icon={r.p.icon}
                            image={r.p.image}
                            className="w-full h-full object-cover"
                            iconClassName="text-[20px]"
                          />
                        </div>
                        <span className="font-headline text-[15px] font-semibold text-brand-navy">
                          {r.p.nom}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono text-[13px] text-end tabular-nums whitespace-nowrap">
                      {fmtDA(r.p.prix)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={pick(
                            `Diminuer la quantité de ${r.p.nom}`,
                            `تقليل كمية ${r.p.nom}`
                          )}
                          onClick={() => updateCartQty(r.p.id, -1)}
                          className="w-8 h-8 rounded border border-light-outline-variant font-label font-semibold hover:bg-light-surface-container cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono text-[13px] px-2 tabular-nums">{r.qty}</span>
                        <button
                          type="button"
                          aria-label={pick(
                            `Augmenter la quantité de ${r.p.nom}`,
                            `زيادة كمية ${r.p.nom}`
                          )}
                          onClick={() => updateCartQty(r.p.id, 1)}
                          className="w-8 h-8 rounded border border-light-outline-variant font-label font-semibold hover:bg-light-surface-container cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono text-[13px] font-semibold text-end tabular-nums whitespace-nowrap">
                      {fmtDA(r.sub)}
                    </td>
                    <td className="px-4 py-4 text-end">
                      <button
                        type="button"
                        onClick={() => removeFromCart(r.p.id)}
                        className="px-3 py-1.5 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error-container cursor-pointer"
                      >
                        {pick('Retirer', 'إزالة')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-light-surface-container-low border-t border-light-outline-variant">
                <tr>
                  <th colSpan={3} className="px-4 py-3 text-end font-label text-[14px] font-semibold">
                    {pick('Total estimé', 'الإجمالي التقديري')}
                  </th>
                  <th
                    colSpan={2}
                    className="px-4 py-3 font-mono text-[18px] font-bold text-brand-navy text-end tabular-nums"
                  >
                    {fmtDA(total)}
                  </th>
                </tr>
              </tfoot>
            </table>
          </section>

          {!user.authenticated ? (
            <section className="rounded-lg bg-light-surface-container-lowest border border-brand-navy/40 p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-[18px] font-semibold text-brand-navy">
                  {pick(
                    'Connexion requise pour finaliser la commande',
                    'تسجيل الدخول مطلوب لإتمام الطلبية'
                  )}
                </h2>
                <p className="text-[13px] text-light-on-surface-variant mt-1">
                  {pick(
                    `Votre panier (${rows.length} article${rows.length > 1 ? 's' : ''}) est conservé. Connectez-vous avec votre code client pour finaliser votre commande.`,
                    `سلتك (${rows.length} منتج) محفوظة. قم بتسجيل الدخول برمز الزبون الخاص بك لإتمام طلبيتك.`
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => go('connexion')}
                className="w-full sm:w-auto px-6 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 cursor-pointer"
              >
                {pick('Se connecter pour commander', 'تسجيل الدخول لإرسال الطلبية')}
              </button>
            </section>
          ) : (
            <form
              onSubmit={handleSubmitOrder}
              noValidate
              className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 lg:p-8 flex flex-col gap-5"
            >
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick(
                  'Informations de livraison et de paiement',
                  'معلومات التوصيل والدفع'
                )}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="order-client"
                    className="font-label text-[13px] font-semibold text-light-on-surface-variant"
                  >
                    {pick('Client / Code client (Cod_clt) *', 'الزبون / رمز الزبون (Cod_clt) *')}
                  </label>
                  <SmartInput
                    id="order-client"
                    list={user.role === 'Client' ? undefined : 'naftal-clients-list'}
                    type="text"
                    readOnly={user.role === 'Client'}
                    maxLength={140}
                    className={`w-full rounded border border-light-outline-variant px-3 py-2 text-[14px] ${
                      user.role === 'Client'
                        ? 'bg-light-surface-container text-brand-navy font-semibold'
                        : 'bg-light-surface-container-low'
                    }`}
                    {...checkoutForm.getFieldProps('client')}
                  />
                  {user.role !== 'Client' && (
                    <datalist id="naftal-clients-list">
                      {localites.map((l) => (
                        <option key={l.id} value={`${l.nom} (${l.code})`} />
                      ))}
                    </datalist>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="order-mode"
                    className="font-label text-[13px] font-semibold text-light-on-surface-variant"
                  >
                    {pick('Mode de réception', 'طريقة الاستلام')}
                  </label>
                  <select
                    id="order-mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
                  >
                    <option value="Livraison à domicile">{trOrderMode('Livraison à domicile', lang)}</option>
                    <option value="Retrait à l’annexe">{trOrderMode('Retrait à l’annexe', lang)}</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="order-addr"
                    className="font-label text-[13px] font-semibold text-light-on-surface-variant"
                  >
                    {pick('Adresse de livraison *', 'عنوان التوصيل *')}
                  </label>
                  <SmartInput
                    id="order-addr"
                    type="text"
                    maxLength={255}
                    {...checkoutForm.getFieldProps('adresse')}
                  />
                </div>
                <div className="md:col-span-2 flex flex-col gap-1.5">
                  <label
                    htmlFor="order-payment"
                    className="font-label text-[13px] font-semibold text-light-on-surface-variant"
                  >
                    {pick('Mode de paiement', 'طريقة الدفع')}
                  </label>
                  <select
                    id="order-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
                  >
                    <option value="Virement bancaire">
                      {pick(
                        "Virement bancaire (Sous réserve d'encaissement)",
                        'تحويل بنكي (رهن التحصيل)'
                      )}
                    </option>
                    <option value="Chèque certifié">
                      {pick(
                        "Chèque certifié à l'ordre de NAFTAL",
                        'صك مصادق عليه باسم نفطال'
                      )}
                    </option>
                    <option value="CIB / Edahabia">
                      {pick(
                        'Carte CIB / Edahabia (Validation immédiate)',
                        'بطاقة CIB / الذهبية (تأكيد فوري)'
                      )}
                    </option>
                    <option value="Espèces (à la livraison)">
                      {trPaymentMethod('Espèces (à la livraison)', lang)}
                    </option>
                  </select>
                </div>
              </div>
              {submitError && (
                <p className="text-[13px] font-medium text-light-error">{submitError}</p>
              )}
              <div className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
                <span className="font-headline text-[20px] font-semibold text-brand-navy tabular-nums">
                  {pick('Total', 'الإجمالي')} : {fmtDA(total)}
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 py-3 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer transition"
                >
                  {submitting
                    ? pick('Envoi en cours...', 'جاري إرسال الطلبية...')
                    : pick('Confirmer la commande', 'تأكيد الطلبية')}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </PublicShell>
  );
};

const ORDER_STEPS: Array<{ key: string; labelFr: string; labelAr: string }> = [
  { key: 'en_attente', labelFr: 'Soumise', labelAr: 'مُرسلة' },
  { key: 'acceptee', labelFr: 'Confirmée', labelAr: 'مؤكدة' },
  { key: 'en_preparation', labelFr: 'Préparation', labelAr: 'قيد التحضير' },
  { key: 'en_livraison', labelFr: 'En livraison', labelAr: 'قيد التوصيل' },
  { key: 'livree', labelFr: 'Livrée', labelAr: 'تم التسليم' },
];

export const SuiviCommandesView: React.FC = () => {
  const { orders, user, selectedOrderId, updateOrderStatus, go } = useStore();
  const { lang, pick, fmtDA } = useLanguage();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [refusingId, setRefusingId] = useState<string | null>(null);
  const [refuseReason, setRefuseReason] = useState('');
  const [publicLookupOrder, setPublicLookupOrder] = useState<{
    id: string;
    date: string;
    client: string;
    statut: string;
    annexe: string;
    mode: string;
    itemsCount?: number;
  } | null>(null);

  const staffMode = user.authenticated && isStaffRole(user.role);
  const Shell = user.authenticated ? AppShell : PublicShell;

  const cleanCmdMatch = query.trim().match(/CMD-\d{4}-\d+/i);
  const extractedOrderId = cleanCmdMatch ? cleanCmdMatch[0].toUpperCase() : '';

  useEffect(() => {
    if (user.authenticated || !extractedOrderId) {
      setPublicLookupOrder(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/orders/track?ref=${encodeURIComponent(extractedOrderId)}`);
        if (!res.ok) {
          if (active) setPublicLookupOrder(null);
          return;
        }
        const body = await res.json();
        if (active && body?.ok && body.order) {
          setPublicLookupOrder(body.order);
        }
      } catch {
        if (active) setPublicLookupOrder(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [extractedOrderId, user.authenticated]);

  const scopedOrders = !user.authenticated
    ? []
    : filterOrdersForUser(orders, user);

  const filtered = scopedOrders.filter(
    (o) =>
      (statusFilter === 'ALL' || o.statut === statusFilter) &&
      (!query ||
        o.id.toLowerCase().includes(query.toLowerCase()) ||
        (extractedOrderId && o.id.toUpperCase() === extractedOrderId) ||
        o.client.toLowerCase().includes(query.toLowerCase()))
  );

  const stepIndex = (statut: string) => {
    if (statut === 'prete') return 2;
    const idx = ORDER_STEPS.findIndex((s) => s.key === statut);
    return idx === -1 ? 0 : idx;
  };

  const statusChips: Array<[string, string]> = [
    ['ALL', pick(`Toutes (${scopedOrders.length})`, `الكل (${scopedOrders.length})`)],
    ['en_attente', pick('En attente', 'في الانتظار')],
    ['acceptee', pick('Confirmée', 'مؤكدة')],
    ['en_preparation', pick('En préparation', 'قيد التحضير')],
    ['prete', pick('Prête', 'جاهزة')],
    ['en_livraison', pick('En livraison', 'قيد التوصيل')],
    ['livree', pick('Livrée', 'تم التسليم')],
    ['refusee', pick('Refusée', 'مرفوضة')],
  ];

  const getNextStaffAction = (
    statut: string
  ): { next: 'acceptee' | 'en_preparation' | 'prete' | 'en_livraison' | 'livree'; label: string } | null => {
    switch (statut) {
      case 'en_attente':
        return { next: 'acceptee', label: pick('Confirmer', 'تأكيد') };
      case 'acceptee':
        return { next: 'en_preparation', label: pick('Mettre en préparation', 'بدء التحضير') };
      case 'en_preparation':
        return { next: 'prete', label: pick('Marquer prête', 'جاهزة للشحن') };
      case 'prete':
        return { next: 'en_livraison', label: pick('Lancer livraison', 'إرسال للتوصيل') };
      case 'en_livraison':
        return { next: 'livree', label: pick('Marquer livrée', 'تأكيد التسليم') };
      default:
        return null;
    }
  };

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Suivi des commandes & Vérification QR', 'تتبع الطلبيات والتحقق عبر رمز QR')}
          </h1>
          <p className="font-body text-[13px] sm:text-[14px] text-light-on-surface-variant">
            {staffMode
              ? pick(
                  'Supervisez l’avancement des commandes, validez les étapes et accédez aux factures / bons de livraison.',
                  'أشرف على تقدم الطلبيات، حدّث حالتها مباشرة واطلع على الفواتير ووصولات التسليم.'
                )
              : !user.authenticated
              ? pick(
                  'Saisissez un numéro exact de commande ou collez un code QR (ex. FAC-CMD-2026-0411).',
                  'أدخل رقم الطلبية بدقة أو الصق رمز QR (مثال: FAC-CMD-2026-0411).'
                )
              : pick(
                  "Consultez l'état d'avancement ou vérifiez un code QR de facture / bon de livraison.",
                  'اطّلع على مراحل التقدم أو تحقق من رمز QR الخاص بالفاتورة أو وصل التسليم.'
                )}
          </p>
        </div>
        {staffMode ? (
          <button
            type="button"
            onClick={() => go('commandes')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary cursor-pointer transition-colors"
          >
            {pick('Gestion des commandes', 'إدارة الطلبيات')}
          </button>
        ) : (
          user.role !== 'Livreur' && (
            <button
              type="button"
              onClick={() => go('catalogue')}
              className="w-full sm:w-auto px-5 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 cursor-pointer"
            >
              {pick('+ Passer une commande', '+ تقديم طلبية جديدة')}
            </button>
          )
        )}
      </div>

      {user.authenticated && (
        <div className="flex flex-wrap gap-2">
          {statusChips.map(([val, label]) => {
            const count = val === 'ALL' ? scopedOrders.length : scopedOrders.filter((o) => o.statut === val).length;
            if (val !== 'ALL' && count === 0) return null;
            const active = statusFilter === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3.5 py-1.5 rounded-md font-label text-[12px] font-semibold border cursor-pointer transition-colors tabular-nums ${
                  active
                    ? 'bg-brand-navy text-light-on-primary border-brand-navy'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-brand-navy'
                }`}
              >
                {val === 'ALL' ? label : `${label} (${count})`}
              </button>
            );
          })}
        </div>
      )}

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
        <span
          className="material-symbols-outlined text-light-on-surface-variant text-[20px] shrink-0"
          aria-hidden="true"
        >
          qr_code_scanner
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            !user.authenticated
              ? pick('N° commande (CMD-2026-0412) ou Code QR...', 'رقم الطلبية (CMD-2026-0412) أو رمز QR...')
              : pick('Rechercher par numéro, client ou code QR...', 'ابحث بالرقم أو الزبون أو رمز QR...')
          }
          aria-label={pick('Rechercher une commande ou vérifier un code QR', 'البحث عن طلبية أو التحقق من رمز QR')}
          className="flex-1 min-w-0 rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
        />
      </div>

      <div className="flex flex-col gap-4">
        {!user.authenticated && publicLookupOrder ? (
          <article className="rounded-lg bg-light-surface-container-lowest border border-brand-navy p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[16px] sm:text-[18px] font-bold text-brand-navy" dir="ltr">
                    {publicLookupOrder.id}
                  </span>
                  <StatusBadge status={publicLookupOrder.statut} />
                </div>
                <div className="text-[13px] text-light-on-surface-variant mt-1">
                  {publicLookupOrder.client} · <span dir="ltr" className="font-mono">{publicLookupOrder.date}</span> ·{' '}
                  {trOrderMode(publicLookupOrder.mode, lang)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => go('connexion')}
                className="px-4 py-2 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer"
              >
                {pick('Connexion pour facture complète', 'تسجيل الدخول لعرض الفاتورة الكاملة')}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ORDER_STEPS.map((st, idx) => {
                const done = idx <= stepIndex(publicLookupOrder.statut);
                return (
                  <div key={st.key} className="flex flex-col gap-1.5">
                    <div className={`h-2 rounded-full ${done ? 'bg-brand-navy' : 'bg-light-surface-container'}`} />
                    <span className={`text-[11px] font-label font-semibold ${done ? 'text-brand-navy' : 'text-light-on-surface-variant'}`}>
                      {lang === 'ar' ? st.labelAr : st.labelFr}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-8 text-center flex flex-col items-center gap-3">
            <p className="text-[14px] text-light-on-surface-variant">
              {!user.authenticated
                ? pick(
                    'Connectez-vous ou saisissez votre numéro de commande exact pour suivre une livraison.',
                    'سجّل الدخول أو أدخل رقم الطلبية بدقة لمتابعة عملية التوصيل.'
                  )
                : pick('Aucune commande trouvée pour ce filtre.', 'لا توجد أي طلبية مطابقة لهذا الفلتر.')}
            </p>
            {!user.authenticated && (
              <button
                type="button"
                onClick={() => go('connexion')}
                className="px-5 py-2 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold cursor-pointer"
              >
                {pick('Se connecter', 'تسجيل الدخول')}
              </button>
            )}
          </div>
        ) : (
          filtered.map((o) => {
            const activeStep = stepIndex(o.statut);
            const nextAction = staffMode ? getNextStaffAction(o.statut) : null;
            const canRefuse =
              staffMode && ['en_attente', 'acceptee', 'en_preparation'].includes(o.statut);
            return (
              <article
                key={o.id}
                className={`rounded-lg bg-light-surface-container-lowest border p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 ${
                  o.id === selectedOrderId ? 'border-brand-navy' : 'border-light-outline-variant'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="font-mono text-[16px] sm:text-[18px] font-bold text-brand-navy" dir="ltr">
                        {o.id}
                      </span>
                      <StatusBadge status={o.statut} />
                    </div>
                    <div className="text-[13px] text-light-on-surface-variant mt-1">
                      {o.client} · <span dir="ltr" className="font-mono">{o.date}</span> ·{' '}
                      {trOrderMode(o.mode, lang)} · {o.adresse}
                    </div>
                  </div>
                  <div className="sm:text-end">
                    <div className="font-mono text-[18px] font-bold text-brand-navy tabular-nums">
                      {fmtDA(o.total)}
                    </div>
                    <div className="mt-1 flex flex-wrap sm:justify-end gap-3">
                      {staffMode && (
                        <button
                          type="button"
                          onClick={() => go('commande-detail', { orderId: o.id })}
                          className="font-label text-[12px] font-semibold text-brand-navy hover:underline cursor-pointer"
                        >
                          {pick('Détails & gestion', 'التفاصيل والإدارة')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => go('facture', { orderId: o.id })}
                        className="font-label text-[12px] font-semibold text-brand-navy hover:underline cursor-pointer"
                      >
                        {pick('Voir facture & Code QR', 'عرض الفاتورة ورمز QR')}
                      </button>
                    </div>
                  </div>
                </div>

                {o.statut === 'refusee' ? (
                  <div className="p-3.5 rounded bg-light-error-container text-light-on-error-container text-[13px] font-medium">
                    {pick('Commande refusée par le service commercial', 'تم رفض الطلبية من طرف المصلحة التجارية')}
                    {o.motifRefus ? ` : ${o.motifRefus}` : '.'}{' '}
                    {pick('Le stock réservé a été réintégré.', 'تمت إعادة الكمية المحجوزة إلى المخزون.')}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {ORDER_STEPS.map((st, idx) => {
                      const done = idx <= activeStep;
                      return (
                        <div key={st.key} className="flex flex-col gap-1.5">
                          <div
                            className={`h-2 rounded-full ${
                              done ? 'bg-brand-navy' : 'bg-light-surface-container'
                            }`}
                          />
                          <span
                            className={`text-[11px] font-label font-semibold ${
                              done ? 'text-brand-navy' : 'text-light-on-surface-variant'
                            }`}
                          >
                            {lang === 'ar' ? st.labelAr : st.labelFr}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="text-[12px] text-light-on-surface-variant border-t border-light-outline-variant pt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {o.items.map((it, idx) => (
                      <span key={`${it.nom}-${idx}`}>
                        <span dir="ltr" className="font-mono">{it.qty}×</span> {it.nom}
                      </span>
                    ))}
                  </div>

                  {staffMode && (nextAction || canRefuse) && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {nextAction && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(o.id, nextAction.next)}
                          className="px-3.5 py-1.5 rounded-md bg-brand-navy text-light-on-primary font-label text-[12px] font-semibold hover:bg-light-primary whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {nextAction.label}
                        </button>
                      )}
                      {canRefuse && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefusingId(refusingId === o.id ? null : o.id);
                            setRefuseReason('');
                          }}
                          className="px-3 py-1.5 rounded-md border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error hover:text-white whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {pick('Refuser', 'رفض')}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {staffMode && refusingId === o.id && (
                  <div className="p-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={refuseReason}
                      onChange={(e) => setRefuseReason(e.target.value)}
                      placeholder={pick('Motif du refus (optionnel)...', 'سبب الرفض (اختياري)...')}
                      className="flex-1 min-w-0 rounded bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateOrderStatus(o.id, 'refusee', refuseReason.trim() || undefined);
                          setRefusingId(null);
                          setRefuseReason('');
                        }}
                        className="px-4 py-2 rounded bg-light-error text-white font-label text-[12px] font-semibold cursor-pointer"
                      >
                        {pick('Confirmer le refus', 'تأكيد الرفض')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRefusingId(null)}
                        className="px-3 py-2 rounded border border-light-outline-variant font-label text-[12px] font-semibold cursor-pointer"
                      >
                        {pick('Annuler', 'إلغاء')}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </Shell>
  );
};

export const ConnexionView: React.FC = () => {
  const {
    localites,
    user,
    prefillLoginCode,
    preferredLoginMode,
    setPrefillLoginCode,
    setPreferredLoginMode,
    loginUser,
    logoutUser,
    lookupRecoveryAccount,
    forgotPasswordReset,
    go,
  } = useStore();
  const { lang, pick, t } = useLanguage();
  const [loginMode, setLoginMode] = useState<LoginMode>(preferredLoginMode || 'client');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isClientMode = loginMode === 'client';

  const loginSchema = useMemo<Record<'identifier' | 'password', FieldSchema>>(
    () => ({
      identifier: isClientMode
        ? {
            rule: 'accountCode',
            options: { label: pick('Code client', 'رمز الزبون') },
          }
        : {
            rule: 'email',
            options: {
              maxLength: 160,
              label:
                loginMode === 'directeur'
                  ? pick('E-mail Directeur', 'البريد الإلكتروني للمدير')
                  : pick('E-mail professionnel', 'البريد الإلكتروني المهني'),
            },
          },
      password: { rule: 'passwordLogin', options: { label: pick('Mot de passe', 'كلمة المرور') } },
    }),
    [isClientMode, loginMode, pick]
  );
  const loginForm = useSmartForm(
    { identifier: prefillLoginCode || '', password: '' },
    loginSchema
  );

  useEffect(() => {
    setLoginMode(preferredLoginMode || 'client');
    loginForm.resetForm({ identifier: prefillLoginCode || '', password: '' });
    setErrorMsg('');
  }, [preferredLoginMode, prefillLoginCode]);

  const handleModeChange = (nextMode: LoginMode) => {
    if (nextMode === loginMode) return;
    setLoginMode(nextMode);
    setPreferredLoginMode(nextMode);
    setPrefillLoginCode('');
    loginForm.resetForm({ identifier: '', password: '' });
    setErrorMsg('');
  };

  const [forgotMode, setForgotMode] = useState(false);
  const [recSentStep, setRecSentStep] = useState(false);
  const [recMsg, setRecMsg] = useState('');

  const recLookupSchema = useMemo<Record<'recIdentifier', FieldSchema>>(
    () => ({
      recIdentifier: {
        rule: isClientMode ? 'accountCode' : 'email',
        options: {
          maxLength: 160,
          label: isClientMode
            ? pick('Code client', 'رمز الزبون')
            : pick('Adresse e-mail', 'البريد الإلكتروني'),
        },
      },
    }),
    [isClientMode, pick]
  );
  const recLookupForm = useSmartForm({ recIdentifier: '' }, recLookupSchema);

  const recResetSchema = useMemo<Record<'recOtpInput' | 'recNewPassword', FieldSchema>>(
    () => ({
      recOtpInput: { rule: 'otp', options: { label: pick('Code OTP', 'رمز التحقق OTP') } },
      recNewPassword: { rule: 'passwordStrong', options: { label: pick('Nouveau mot de passe', 'كلمة المرور الجديدة') } },
    }),
    [pick]
  );
  const recResetForm = useSmartForm({ recOtpInput: '', recNewPassword: '' }, recResetSchema);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginForm.isSubmitting) return;
    if (!loginForm.validateAll()) return;
    loginForm.setIsSubmitting(true);
    try {
      const res = await loginUser(loginForm.values.identifier, loginForm.values.password, loginMode);
      if (!res.ok) {
        setErrorMsg(res.error || pick('Identifiants invalides.', 'بيانات الدخول غير صحيحة.'));
      } else {
        setErrorMsg('');
      }
    } finally {
      loginForm.setIsSubmitting(false);
    }
  };

  const handleRequestRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recLookupForm.isSubmitting) return;
    if (!recLookupForm.validateAll()) return;
    recLookupForm.setIsSubmitting(true);
    try {
      const res = await lookupRecoveryAccount(recLookupForm.values.recIdentifier);
      if (!res.ok) {
        setRecMsg(res.error || pick('Demande refusée.', 'تعذر إرسال الطلب.'));
        setRecSentStep(false);
        return;
      }
      recResetForm.resetForm({ recOtpInput: '', recNewPassword: '' });
      setRecSentStep(true);
      setRecMsg('');
    } finally {
      recLookupForm.setIsSubmitting(false);
    }
  };

  const handleConfirmRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recResetForm.isSubmitting) return;
    if (!recResetForm.validateAll()) return;
    recResetForm.setIsSubmitting(true);
    try {
      const res = await forgotPasswordReset(
        recLookupForm.values.recIdentifier,
        recResetForm.values.recOtpInput,
        recResetForm.values.recNewPassword
      );
      if (!res.ok) {
        setRecMsg(res.error || pick('Impossible de réinitialiser le mot de passe.', 'تعذر إعادة تعيين كلمة المرور.'));
        return;
      }
      loginForm.resetForm({
        identifier: res.code || recLookupForm.values.recIdentifier,
        password: '',
      });
      setForgotMode(false);
      setRecSentStep(false);
      recResetForm.resetForm({ recOtpInput: '', recNewPassword: '' });
      setRecMsg('');
    } finally {
      recResetForm.setIsSubmitting(false);
    }
  };

  return (
    <PublicShell>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start py-2">
        <section className="lg:col-span-5 min-w-0 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 sm:p-8 flex flex-col gap-5 sm:gap-6">
          <div className="flex flex-col items-center text-center gap-2">
            <BrandLogo className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border border-light-outline-variant p-1" />
            <h1 className="font-headline text-[22px] sm:text-[24px] font-semibold text-brand-navy">
              {forgotMode
                ? pick('Mot de passe oublié', 'نسيت كلمة المرور')
                : pick('Connexion au portail', 'تسجيل الدخول إلى البوابة')}
            </h1>
            <p className="font-body text-[13px] sm:text-[14px] text-light-on-surface-variant">
              {forgotMode
                ? pick(
                    'Réinitialisez votre mot de passe par code de confirmation OTP.',
                    'أعد تعيين كلمة المرور عبر رمز التأكيد OTP.'
                  )
                : isClientMode
                ? pick(
                    'Entrez le code client remis par l’annexe Naftal après dépôt de votre dossier.',
                    'أدخل رمز الزبون الذي تمنحه لك ملحقة نفطال بعد إيداع ملفك.'
                  )
                : loginMode === 'employe'
                ? pick(
                    'Les employés (agent commercial et livreur) se connectent uniquement par e-mail.',
                    'الموظفون (العون التجاري والموزع) يسجلون الدخول بالبريد الإلكتروني فقط.'
                  )
                : pick(
                    'Le directeur se connecte uniquement avec son adresse e-mail professionnelle.',
                    'المدير يسجل الدخول ببريده الإلكتروني المهني فقط.'
                  )}
            </p>
          </div>

          {!forgotMode && (
            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant text-center">
                {pick('Sélectionnez votre profil', 'اختر صفتك قبل تسجيل الدخول')}
              </span>
              <LoginModeToggle
                value={loginMode}
                onChange={handleModeChange}
                variant="light"
                fullWidth
              />
            </div>
          )}

          {user.authenticated && !forgotMode && (
            <div className="p-3.5 rounded-lg bg-light-surface-container-low border border-brand-navy/30 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-label font-semibold text-light-on-surface-variant">
                  {pick('Session active', 'الجلسة النشطة')} ({trProfil(user.profilType || user.role, lang)})
                </div>
                <div className="text-[13px] font-semibold text-brand-navy truncate">
                  {user.name}{' '}
                  {user.code ? (
                    <span dir="ltr" className="font-mono">({user.code})</span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={logoutUser}
                className="px-3 py-1.5 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error-container whitespace-nowrap cursor-pointer"
              >
                {pick('Déconnexion', 'تسجيل الخروج')}
              </button>
            </div>
          )}

          {!forgotMode ? (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {isClientMode ? (
                <div className="p-3 rounded-lg bg-light-surface-container-low border border-brand-gold/50 text-[12px] text-brand-navy flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0 text-brand-navy" aria-hidden="true">
                    badge
                  </span>
                  <span>
                    {pick(
                      'Accès réservé aux clients : utilisez le code remis par votre annexe Naftal lors du dépôt du dossier.',
                      'الدخول مخصص للزبائن فقط: استعمل الرمز الذي سلّمته لك ملحقة نفطال عند إيداع الملف.'
                    )}
                  </span>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-light-surface-container-low border border-brand-navy/25 text-[12px] text-brand-navy flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0 text-brand-navy" aria-hidden="true">
                    mail
                  </span>
                  <span>
                    {loginMode === 'directeur'
                      ? pick(
                          'Accès Directeur : connexion autorisée uniquement avec votre adresse e-mail.',
                          'دخول المدير: مسموح فقط بالبريد الإلكتروني.'
                        )
                      : pick(
                          'Accès Employé : connexion autorisée uniquement avec votre adresse e-mail professionnelle.',
                          'دخول الموظف: مسموح فقط بالبريد الإلكتروني المهني.'
                        )}
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-identifier" className="font-label text-[13px] font-semibold">
                  {isClientMode
                    ? pick('Code client (Cod_clt) *', 'رمز الزبون (Cod_clt) *')
                    : loginMode === 'directeur'
                    ? pick('Adresse e-mail Directeur *', 'البريد الإلكتروني للمدير *')
                    : pick('Adresse e-mail professionnelle *', 'البريد الإلكتروني المهني *')}
                </label>
                <SmartInput
                  id="login-identifier"
                  type={isClientMode ? 'text' : 'email'}
                  dir="ltr"
                  autoComplete="username"
                  placeholder={
                    isClientMode
                      ? pick('Ex. N7619, C3454, R2736, R3121', 'مثال: N7619، C3454، R2736، R3121')
                      : loginMode === 'directeur'
                      ? 'k.benali@naftal-service.dz'
                      : 'n.mansouri@naftal-service.dz'
                  }
                  maxLength={isClientMode ? 24 : 160}
                  {...loginForm.getFieldProps('identifier')}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="login-password" className="font-label text-[13px] font-semibold">
                    {pick('Mot de passe *', 'كلمة المرور *')}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      recLookupForm.resetForm({ recIdentifier: loginForm.values.identifier });
                      setRecMsg('');
                      setRecSentStep(false);
                    }}
                    className="text-[12px] font-label font-semibold text-brand-navy hover:underline cursor-pointer"
                  >
                    {pick('Mot de passe oublié ?', 'نسيت كلمة المرور؟')}
                  </button>
                </div>
                <div className="flex gap-2 items-start min-w-0">
                  <SmartInput
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    wrapperClassName="flex-1 min-w-0 flex flex-col gap-0.5"
                    className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
                    {...loginForm.getFieldProps('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="px-3 py-2 rounded border border-light-outline-variant text-[12px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer shrink-0"
                  >
                    {showPassword ? pick('Masquer', 'إخفاء') : pick('Afficher', 'إظهار')}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded bg-light-error-container text-light-on-error-container text-[13px] font-medium"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loginForm.isSubmitting}
                className="w-full py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer transition"
              >
                {pick('Se connecter', 'تسجيل الدخول')}
              </button>
            </form>
          ) : !recSentStep ? (
            <form onSubmit={handleRequestRecoveryOtp} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="rec-id" className="font-label text-[13px] font-semibold">
                  {isClientMode
                    ? pick('Votre code client *', 'رمز الزبون *')
                    : pick('Votre adresse e-mail *', 'بريدك الإلكتروني *')}
                </label>
                <SmartInput
                  id="rec-id"
                  type={isClientMode ? 'text' : 'email'}
                  dir="ltr"
                  placeholder={
                    isClientMode
                      ? pick('Ex. N7619', 'مثال: N7619')
                      : 'n.mansouri@naftal-service.dz'
                  }
                  maxLength={isClientMode ? 24 : 160}
                  {...recLookupForm.getFieldProps('recIdentifier')}
                />
              </div>
              {recMsg && (
                <div role="alert" className="p-3 rounded bg-light-error-container text-light-on-error-container text-[13px]">
                  {recMsg}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  className="px-4 py-2.5 rounded border border-light-outline-variant text-[13px] font-label font-semibold cursor-pointer"
                >
                  {pick('Retour', 'رجوع')}
                </button>
                <button
                  type="submit"
                  disabled={recLookupForm.isSubmitting}
                  className="flex-1 py-2.5 rounded bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary disabled:opacity-60 cursor-pointer"
                >
                  {pick('Envoyer le code OTP', 'إرسال رمز التحقق OTP')}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleConfirmRecovery} noValidate className="flex flex-col gap-4">
              <div className="p-3 rounded bg-light-surface-container-low border border-brand-navy/30 text-[13px]">
                {t('forgotOtpSentNotice')}
              </div>
              <SmartInput
                id="rec-otp"
                type="text"
                dir="ltr"
                placeholder={pick('Code OTP à 6 chiffres *', 'رمز OTP من 6 أرقام *')}
                maxLength={6}
                className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono tracking-widest"
                {...recResetForm.getFieldProps('recOtpInput')}
              />
              <div className="flex flex-col gap-1">
                <SmartInput
                  id="rec-new-pwd"
                  type="password"
                  autoComplete="new-password"
                  placeholder={pick(
                    'Nouveau mot de passe (min. 8 car., lettre + chiffre) *',
                    'كلمة مرور جديدة (8 أحرف على الأقل، حرف + رقم) *'
                  )}
                  maxLength={128}
                  {...recResetForm.getFieldProps('recNewPassword')}
                />
                <PasswordStrengthMeter password={recResetForm.values.recNewPassword} />
              </div>
              {recMsg && (
                <div role="alert" className="p-3 rounded bg-light-error-container text-light-on-error-container text-[13px]">
                  {recMsg}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRecSentStep(false)}
                  className="px-4 py-2.5 rounded border border-light-outline-variant text-[13px] font-label font-semibold cursor-pointer"
                >
                  {pick('Annuler', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={recResetForm.isSubmitting}
                  className="flex-1 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
                >
                  {pick('Réinitialiser', 'إعادة التعيين')}
                </button>
              </div>
            </form>
          )}

          <p className="text-center font-body text-[14px] text-light-on-surface-variant">
            {pick('Pas encore de compte ?', 'ليس لديك حساب بعد؟')}{' '}
            <button
              type="button"
              onClick={() => go('inscription')}
              className="font-semibold text-brand-navy hover:underline cursor-pointer"
            >
              {pick('Créer un compte', 'إنشاء حساب')}
            </button>
          </p>
        </section>

        <section className="lg:col-span-7 min-w-0 flex flex-col gap-4">
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 sm:p-6 flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-[20px] font-semibold text-brand-navy">
                {pick(
                  'Les 7 profils officiels du portail NAFTAL SERVICE',
                  'الأدوار والملفات الرسمية السبعة لبوابة نفطال سيرفيس'
                )}
              </h2>
              <p className="text-[13px] text-light-on-surface-variant mt-1">
                {t('loginSecurityNotice')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PROFILE_LOGIN_PRESETS.map((preset) => {
                const presetMode = getPresetLoginMode(preset.roleBadge);
                const isClientPreset = presetMode === 'client';
                const fillValue = isClientPreset ? preset.code : preset.email;
                const isMatchingMode = presetMode === loginMode;
                return (
                  <article
                    key={preset.code}
                    className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isMatchingMode
                        ? 'bg-light-surface-container-low border-brand-navy'
                        : 'bg-light-surface-container-low border-light-outline-variant opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[11px] font-semibold px-2 py-0.5 rounded bg-brand-navy text-light-on-primary">
                          {trProfil(preset.roleBadge, lang)}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-light-on-surface-variant">
                          {isClientPreset ? pick('Code', 'بالرمز') : pick('E-mail', 'بالإيميل')}
                        </span>
                      </div>
                      <h3 className="font-headline text-[15px] font-semibold text-light-on-surface mt-2">
                        {preset.label}
                      </h3>
                      <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                        {trProfilePresetDesc(preset.code, preset.desc, lang)}
                      </p>
                      <div className="mt-2 pt-2 border-t border-light-outline-variant font-mono text-[11px] text-light-on-surface-variant break-all">
                        <span>
                          {isClientPreset
                            ? pick('Code client :', 'رمز الزبون :')
                            : pick('E-mail :', 'البريد الإلكتروني :')}{' '}
                          <span dir="ltr" className="font-semibold text-brand-navy">
                            {fillValue}
                          </span>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode(presetMode);
                        setPreferredLoginMode(presetMode);
                        setPrefillLoginCode(fillValue);
                        loginForm.resetForm({ identifier: fillValue, password: '' });
                        setErrorMsg('');
                      }}
                      className="w-full py-1.5 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary cursor-pointer transition-colors"
                    >
                      {t('loginFillBtn')} ({isClientPreset ? preset.code : pick('E-mail', 'إيميل')})
                    </button>
                  </article>
                );
              })}
            </div>

            {isClientMode && (
              <div className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-[12px] font-semibold text-brand-navy">
                    {t('loginLocalitesTitle')}
                  </span>
                </div>
                <select
                  aria-label={pick('Choisir un identifiant client', 'اختر معرف زبون')}
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    loginForm.setFieldValue('identifier', e.target.value);
                    loginForm.setFieldValue('password', '');
                    setErrorMsg('');
                  }}
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px]"
                >
                  <option value="">
                    {pick(
                      `— Sélectionner un code client (${localites.length} localités PVA / GL / GD) —`,
                      `— اختر رمز زبون (${localites.length} نقطة بيع PVA / GL / GD) —`
                    )}
                  </option>
                  {localites.map((c) => (
                    <option key={`${c.id}-${c.code}`} value={c.code}>
                      [{c.type}] {c.code} — {c.nom}{c.codeSecondary ? ` (${c.codeSecondary})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </section>
      </div>
    </PublicShell>
  );
};

export const InscriptionView: React.FC = () => {
  const { annexes, registerUser, go } = useStore();
  const { lang, pick } = useLanguage();
  const [typeCompte, setTypeCompte] = useState('PVA (Point de Vente Agréé)');
  const [annexe, setAnnexe] = useState(
    annexes[0]?.nom ?? 'Annexe commerciale — Mostaganem (CDS 2278)'
  );
  const [errorMsg, setErrorMsg] = useState('');

  const isStationOrCompany =
    typeCompte.startsWith('Station') ||
    typeCompte.includes('S/S GD') ||
    typeCompte.includes('Entreprise');

  const signupSchema = useMemo<
    Record<
      'code' | 'name' | 'email' | 'tel' | 'adresse' | 'password' | 'confirmPassword',
      FieldSchema
    >
  >(
    () => ({
      code: { rule: 'accountCode', options: { required: false, label: pick('Code compte', 'رمز الحساب') } },
      name: {
        rule: isStationOrCompany ? 'entityName' : 'personName',
        options: {
          label: isStationOrCompany
            ? pick('Raison sociale', 'الاسم التجاري / المحطة')
            : pick('Nom complet', 'الاسم الكامل'),
        },
      },
      email: { rule: 'email', options: { label: pick('E-mail', 'البريد الإلكتروني') } },
      tel: { rule: 'phone', options: { label: pick('Téléphone', 'رقم الهاتف') } },
      adresse: { rule: 'address', options: { label: pick('Adresse', 'العنوان') } },
      password: { rule: 'passwordStrong', options: { label: pick('Mot de passe', 'كلمة المرور') } },
      confirmPassword: {
        rule: 'confirmPassword',
        options: (vals) => ({ matchValue: vals.password, label: pick('Confirmation', 'تأكيد كلمة المرور') }),
      },
    }),
    [isStationOrCompany, pick]
  );

  const {
    values,
    validateAll,
    getFieldProps,
    isSubmitting,
    setIsSubmitting,
  } = useSmartForm(
    {
      code: '',
      name: '',
      email: '',
      tel: '',
      adresse: '',
      password: '',
      confirmPassword: '',
    },
    signupSchema
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateAll()) return;
    setIsSubmitting(true);
    try {
      const res = await registerUser({
        code: values.code,
        name: values.name,
        email: values.email,
        tel: values.tel,
        typeCompte,
        annexe,
        adresse: values.adresse,
        password: values.password,
      });
      if (!res.ok) {
        setErrorMsg(res.error || pick('Impossible de créer le compte.', 'تعذر إنشاء الحساب.'));
      } else {
        setErrorMsg('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicShell>
      <div className="flex justify-center py-2 sm:py-4">
        <section className="w-full max-w-2xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <BrandLogo className="w-14 h-14 rounded-full object-cover border border-light-outline-variant p-0.5 shrink-0" />
            <div>
              <h1 className="font-headline text-[22px] sm:text-[24px] font-semibold text-brand-navy">
                {pick('Créer un compte NAFTAL SERVICE', 'إنشاء حساب نفطال للخدمات')}
              </h1>
              <p className="font-body text-[13px] sm:text-[14px] text-light-on-surface-variant">
                {pick(
                  "Ouvrez un compte client dédié (Client PVA/GL/GD, Station S/S GD ou Entreprise). Les comptes internes sont attribués par l'Administrateur.",
                  'افتح حساب زبون مخصصاً (PVA/GL/GD، محطة S/S GD أو مؤسسة). الحسابات الداخلية تمنح من طرف المسؤول.'
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <SmartInput
              id="reg-code"
              type="text"
              placeholder={pick('Code client souhaité (ex. N9901, C3480)', 'رمز الزبون المطلوب (مثال: N9901، C3480)')}
              maxLength={24}
              hint={pick('Optionnel — généré automatiquement si vide.', 'اختياري — يتم إنشاؤه تلقائياً إذا بقي فارغاً.')}
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px] font-mono uppercase"
              {...getFieldProps('code')}
            />
            <SmartInput
              id="reg-name"
              type="text"
              placeholder={
                isStationOrCompany
                  ? pick('Raison sociale / Station *', 'الاسم التجاري / المحطة *')
                  : pick('Nom complet (lettres uniquement) *', 'الاسم الكامل (أحرف فقط) *')
              }
              maxLength={120}
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
              {...getFieldProps('name')}
            />
            <SmartInput
              id="reg-email"
              type="email"
              placeholder={pick('E-mail (ex. contact@station.dz) *', 'البريد الإلكتروني (مثال: contact@station.dz) *')}
              maxLength={160}
              showSuccess
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
              {...getFieldProps('email')}
            />
            <SmartInput
              id="reg-tel"
              type="tel"
              placeholder={pick('Téléphone (ex. 0550 88 12 00) *', 'رقم الهاتف (مثال: 0550 88 12 00) *')}
              maxLength={16}
              showSuccess
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px] font-mono"
              {...getFieldProps('tel')}
            />
            <select
              value={typeCompte}
              onChange={(e) => setTypeCompte(e.target.value)}
              aria-label={pick('Profil du compte', 'نوع الحساب')}
              className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
            >
              <option value="PVA (Point de Vente Agréé)">{trProfil('PVA (Point de Vente Agréé)', lang)}</option>
              <option value="GL (Gérance Libre)">{trProfil('GL (Gérance Libre)', lang)}</option>
              <option value="GD (Gestion Directe)">{trProfil('GD (Gestion Directe)', lang)}</option>
              <option value="Station S/S GD">{trProfil('Station S/S GD', lang)}</option>
              <option value="Entreprise">{trProfil('Entreprise', lang)}</option>
            </select>
            <select
              value={annexe}
              onChange={(e) => setAnnexe(e.target.value)}
              aria-label={pick('Annexe de rattachement', 'الملحقة التجارية التابعة')}
              className="rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
            >
              {annexes.map((a) => (
                <option key={a.id} value={a.nom}>
                  {trAnnexe(a.nom, lang)}
                </option>
              ))}
            </select>
            <SmartInput
              id="reg-addr"
              type="text"
              placeholder={pick('Adresse / Dépôt de rattachement *', 'العنوان / المستودع التابع *')}
              maxLength={255}
              wrapperClassName="md:col-span-2 flex flex-col gap-0.5 min-w-0"
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
              {...getFieldProps('adresse')}
            />
            <div className="flex flex-col gap-1">
              <SmartInput
                id="reg-pass"
                type="password"
                autoComplete="new-password"
                placeholder={pick('Mot de passe (8+ car., lettre + chiffre) *', 'كلمة المرور (8+ أحرف، حرف + رقم) *')}
                maxLength={128}
                className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
                {...getFieldProps('password')}
              />
              <PasswordStrengthMeter password={values.password} />
            </div>
            <SmartInput
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              placeholder={pick('Confirmer le mot de passe *', 'تأكيد كلمة المرور *')}
              maxLength={128}
              showSuccess
              className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5 text-[14px]"
              {...getFieldProps('confirmPassword')}
            />
            {errorMsg && (
              <div
                role="alert"
                className="md:col-span-2 p-3 rounded bg-light-error-container text-light-on-error-container text-[13px] font-medium"
              >
                {errorMsg}
              </div>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="md:col-span-2 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-[14px] font-semibold hover:brightness-95 disabled:opacity-60 cursor-pointer"
            >
              {pick('Créer mon compte et accéder au portail', 'إنشاء حسابي والدخول إلى البوابة')}
            </button>
          </form>

          <p className="text-center font-body text-[14px] text-light-on-surface-variant">
            {pick('Déjà inscrit ?', 'لديك حساب بالفعل؟')}{' '}
            <button
              type="button"
              onClick={() => go('connexion')}
              className="font-semibold text-brand-navy hover:underline cursor-pointer"
            >
              {pick('Se connecter', 'تسجيل الدخول')}
            </button>
          </p>
        </section>
      </div>
    </PublicShell>
  );
};
