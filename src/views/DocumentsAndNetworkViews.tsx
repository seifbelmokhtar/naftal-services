import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { trLocaliteType, trRegion } from '../i18n/domain';
import { AppShell, PublicShell } from '../components/Shells';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { isStaffRole } from '../utils/rbac';
import { DepotStation, LocaliteClient } from '../types';

export const LocalitesView: React.FC = () => {
  const {
    localites,
    user,
    navigateToLoginWithCode,
    addLocalite,
    updateLocalite,
    deleteLocalite,
    go,
  } = useStore();
  const { lang, pick } = useLanguage();
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'PVA' | 'GL' | 'GD'>('ALL');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formSecondary, setFormSecondary] = useState('');
  const [formNom, setFormNom] = useState('');
  const [formType, setFormType] = useState<'PVA' | 'GL' | 'GD'>('PVA');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LocaliteClient | null>(null);

  const staffMode = user.authenticated && isStaffRole(user.role);
  const isAdmin = user.authenticated && user.role === 'Administrateur';
  const Shell = staffMode ? AppShell : PublicShell;

  const openCreateForm = () => {
    setEditingId(null);
    setFormCode('');
    setFormSecondary('');
    setFormNom('');
    setFormType('PVA');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (item: LocaliteClient) => {
    setEditingId(item.id);
    setFormCode(item.code);
    setFormSecondary(item.codeSecondary || '');
    setFormNom(item.nom);
    setFormType(item.type);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = formCode.trim().toUpperCase();
    const codeSecondary = formSecondary.trim().toUpperCase();
    const nom = formNom.trim();
    if (code.length < 3) {
      setFormError(pick('Code client requis (min. 3 caractères).', 'رمز الزبون مطلوب (3 أحرف على الأقل).'));
      return;
    }
    if (nom.length < 2) {
      setFormError(pick('Désignation / localité requise.', 'التسمية / المنطقة مطلوبة.'));
      return;
    }
    setSaving(true);
    setFormError('');
    const result = editingId
      ? await updateLocalite(editingId, { code, codeSecondary, nom, type: formType })
      : await addLocalite({
          code,
          ...(codeSecondary ? { codeSecondary } : {}),
          nom,
          type: formType,
        });
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || pick('Erreur lors de l’enregistrement.', 'حدث خطأ أثناء الحفظ.'));
      return;
    }
    setFormOpen(false);
    setEditingId(null);
  };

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
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Localités & Réseau Clients (Mostaganem)', 'المناطق والعملاء (مستغانم)')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              'Répertoire des Points de Vente Agréés (PVA), Gérances Libres (GL) et Gestions Directes (GD) avec leur code client ',
              'دليل نقاط البيع المعتمدة (PVA)، محطات التسيير الحر (GL) والتسيير المباشر (GD) مع رمز الزبون '
            )}
            <span className="font-mono" dir="ltr">Cod_clt</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 text-[13px] font-mono tabular-nums text-light-on-surface-variant" dir="ltr">
            <span>PVA : {countByType.PVA}</span>
            <span>·</span>
            <span>GL : {countByType.GL}</span>
            <span>·</span>
            <span>GD : {countByType.GD}</span>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateForm}
              className="px-4 py-2.5 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition"
            >
              {pick('+ Ajouter une localité / client', '+ إضافة منطقة / عميل')}
            </button>
          )}
        </div>
      </div>

      {isAdmin && formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-light-surface-container-lowest border border-brand-navy p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-[18px] font-bold text-brand-navy">
              {editingId
                ? pick('Modifier la localité / client', 'تعديل المنطقة / العميل')
                : pick('Nouvelle localité / client', 'إضافة منطقة / عميل جديد')}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
                setFormError('');
              }}
              className="text-[13px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer"
            >
              {pick('Annuler', 'إلغاء')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Code client (Cod_clt) *', 'رمز العميل (Cod_clt) *')}
              </span>
              <input
                type="text"
                dir="ltr"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder="ex. N7890"
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Code secondaire (Code K)', 'الرمز الثانوي (Code K)')}
              </span>
              <input
                type="text"
                dir="ltr"
                value={formSecondary}
                onChange={(e) => setFormSecondary(e.target.value)}
                placeholder="ex. K2290"
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Type *', 'النوع *')}
              </span>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as 'PVA' | 'GL' | 'GD')}
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
              >
                <option value="PVA">{pick('PVA — Point de Vente Agréé', 'PVA — نقطة بيع معتمدة')}</option>
                <option value="GL">{pick('GL — Gérance Libre', 'GL — التسيير الحر')}</option>
                <option value="GD">{pick('GD — Gestion Directe', 'GD — التسيير المباشر')}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Désignation / Localité *', 'التسمية / المنطقة *')}
              </span>
              <input
                type="text"
                value={formNom}
                onChange={(e) => setFormNom(e.target.value)}
                placeholder={pick('ex. PVA OUED EL KHEIR', 'مثال: PVA OUED EL KHEIR')}
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
              />
            </label>
          </div>
          {formError && (
            <p className="text-[13px] font-medium text-light-error">{formError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary disabled:opacity-60 cursor-pointer transition-colors"
            >
              {saving
                ? pick('Enregistrement...', 'جاري الحفظ...')
                : editingId
                ? pick('Enregistrer les modifications', 'حفظ التعديلات')
                : pick('Ajouter au répertoire', 'إضافة إلى الدليل')}
            </button>
          </div>
        </form>
      )}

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
        <table className="w-full min-w-[640px] text-start border-collapse">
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
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="px-3 py-1 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {pick('Modifier', 'تعديل')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="px-3 py-1 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error hover:text-white whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {pick('Supprimer', 'حذف')}
                        </button>
                      </>
                    ) : isStaffRole(user) ? (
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={pick('Supprimer cette localité / client ?', 'حذف هذه المنطقة / العميل؟')}
        description={
          deleteTarget
            ? pick(
                `Confirmez la suppression définitive de ${deleteTarget.code} — ${deleteTarget.nom}.`,
                `هل تؤكد الحذف النهائي لـ ${deleteTarget.code} — ${deleteTarget.nom}؟`
              )
            : ''
        }
        confirmLabel={pick('Supprimer', 'حذف')}
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteLocalite(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </Shell>
  );
};

export const DepotsNetworkView: React.FC = () => {
  const {
    depots,
    user,
    navigateToLoginWithCode,
    addDepot,
    updateDepot,
    deleteDepot,
    go,
  } = useStore();
  const { lang, pick } = useLanguage();
  const [regionFilter, setRegionFilter] = useState<string>('Toutes');
  const [uniteFilter, setUniteFilter] = useState<string>('Toutes');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formRaison, setFormRaison] = useState('');
  const [formRegion, setFormRegion] = useState<'Mostaganem' | 'Oran' | 'SBA'>('Mostaganem');
  const [formDi, setFormDi] = useState('222');
  const [formSecteur, setFormSecteur] = useState('25');
  const [formUnite, setFormUnite] = useState('822');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DepotStation | null>(null);

  const staffMode = user.authenticated && isStaffRole(user.role);
  const isAdmin = user.authenticated && user.role === 'Administrateur';
  const Shell = staffMode ? AppShell : PublicShell;

  const openCreateForm = () => {
    setEditingId(null);
    setFormCode('');
    setFormRaison('');
    setFormRegion('Mostaganem');
    setFormDi('222');
    setFormSecteur('25');
    setFormUnite('822');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (d: DepotStation) => {
    setEditingId(d.id);
    setFormCode(d.code);
    setFormRaison(d.raisonSociale);
    setFormRegion(d.region);
    setFormDi(d.di);
    setFormSecteur(d.secteur);
    setFormUnite(d.unite);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = formCode.trim().toUpperCase();
    const raisonSociale = formRaison.trim();
    if (code.length < 3) {
      setFormError(pick('Code station requis (min. 3 caractères).', 'رمز المحطة مطلوب (3 أحرف على الأقل).'));
      return;
    }
    if (raisonSociale.length < 3) {
      setFormError(pick('Raison sociale requise.', 'التسمية الاجتماعية مطلوبة.'));
      return;
    }
    setSaving(true);
    setFormError('');
    const payload = {
      code,
      raisonSociale,
      region: formRegion,
      di: formDi.trim() || '222',
      secteur: formSecteur.trim() || '25',
      unite: formUnite.trim() || '822',
    };
    const result = editingId
      ? await updateDepot(editingId, payload)
      : await addDepot(payload);
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || pick('Erreur lors de l’enregistrement.', 'حدث خطأ أثناء الحفظ.'));
      return;
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const regions = ['Toutes', 'Mostaganem', 'Oran', 'SBA'];
  const unites = ['Toutes', ...Array.from(new Set(['822', '831', ...depots.map((d) => d.unite)]))];

  const filtered = depots.filter(
    (d) =>
      (regionFilter === 'Toutes' || d.region === regionFilter) &&
      (uniteFilter === 'Toutes' || d.unite === uniteFilter) &&
      (!query ||
        d.raisonSociale.toLowerCase().includes(query.toLowerCase()) ||
        d.code.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <Shell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-[32px] font-bold text-brand-navy">
            {pick('Stations-Services & Dépôts (Réseau Ouest)', 'المحطات والمستودعات (شبكة الغرب)')}
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant">
            {pick(
              `${depots.length} stations en Gestion Directe (S/S GD) — Division 222 · Secteur 25 · Unités commerciales 822 et 831.`,
              `${depots.length} محطة في التسيير المباشر (S/S GD) — المديرية 222 · القطاع 25 · الوحدات التجارية 822 و 831.`
            )}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2.5 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-label text-[13px] font-semibold hover:brightness-95 whitespace-nowrap cursor-pointer transition"
          >
            {pick('+ Ajouter une station / dépôt', '+ إضافة محطة / مستودع')}
          </button>
        )}
      </div>

      {isAdmin && formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-light-surface-container-lowest border border-brand-navy p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-[18px] font-bold text-brand-navy">
              {editingId
                ? pick('Modifier la station / dépôt', 'تعديل المحطة / المستودع')
                : pick('Nouvelle station / dépôt', 'إضافة محطة / مستودع جديد')}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
                setFormError('');
              }}
              className="text-[13px] font-label font-semibold text-light-on-surface-variant hover:text-brand-navy cursor-pointer"
            >
              {pick('Annuler', 'إلغاء')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Code station *', 'رمز المحطة *')}
              </span>
              <input
                type="text"
                dir="ltr"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder="ex. R2740"
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Raison sociale *', 'التسمية الاجتماعية *')}
              </span>
              <input
                type="text"
                value={formRaison}
                onChange={(e) => setFormRaison(e.target.value)}
                placeholder="ex. S/S GD R2740 MOSTAGANEM NORD"
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-brand-navy">
                {pick('Pôle / Wilaya *', 'القطب / الولاية *')}
              </span>
              <select
                value={formRegion}
                onChange={(e) => setFormRegion(e.target.value as 'Mostaganem' | 'Oran' | 'SBA')}
                className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]"
              >
                <option value="Mostaganem">{trRegion('Mostaganem', lang)}</option>
                <option value="Oran">{trRegion('Oran', lang)}</option>
                <option value="SBA">{trRegion('SBA', lang)}</option>
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-brand-navy">Di</span>
                <input
                  type="text"
                  dir="ltr"
                  value={formDi}
                  onChange={(e) => setFormDi(e.target.value)}
                  className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-brand-navy">
                  {pick('Secteur', 'القطاع')}
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={formSecteur}
                  onChange={(e) => setFormSecteur(e.target.value)}
                  className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-brand-navy">
                  {pick('Unité c.', 'الوحدة ت.')}
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={formUnite}
                  onChange={(e) => setFormUnite(e.target.value)}
                  className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px] font-mono"
                />
              </label>
            </div>
          </div>
          {formError && (
            <p className="text-[13px] font-medium text-light-error">{formError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-brand-navy text-light-on-primary font-label text-[13px] font-semibold hover:bg-light-primary disabled:opacity-60 cursor-pointer transition-colors"
            >
              {saving
                ? pick('Enregistrement...', 'جاري الحفظ...')
                : editingId
                ? pick('Enregistrer les modifications', 'حفظ التعديلات')
                : pick('Ajouter la station', 'إضافة المحطة')}
            </button>
          </div>
        </form>
      )}

      {/* Regional quick filter cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
        <table className="w-full min-w-[700px] text-start border-collapse">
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
                {pick('Actions', 'الإجراءات')}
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
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(d)}
                          className="px-3 py-1 rounded border border-brand-navy text-brand-navy font-label text-[12px] font-semibold hover:bg-brand-navy hover:text-light-on-primary whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {pick('Modifier', 'تعديل')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(d)}
                          className="px-3 py-1 rounded border border-light-error text-light-error font-label text-[12px] font-semibold hover:bg-light-error hover:text-white whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {pick('Supprimer', 'حذف')}
                        </button>
                      </>
                    ) : isStaffRole(user) ? (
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={pick('Supprimer cette station / dépôt ?', 'حذف هذه المحطة / المستودع؟')}
        description={
          deleteTarget
            ? pick(
                `Confirmez la suppression définitive de ${deleteTarget.code} — ${deleteTarget.raisonSociale}.`,
                `هل تؤكد الحذف النهائي لـ ${deleteTarget.code} — ${deleteTarget.raisonSociale}؟`
              )
            : ''
        }
        confirmLabel={pick('Supprimer', 'حذف')}
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteDepot(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </Shell>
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
          label: pick('Recevoir le numéro de commande et suivre son état', 'استلام رقم الطلبية ومتابعة حالتها'),
          icon: 'receipt_long',
          route: 'suivi' as const,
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

