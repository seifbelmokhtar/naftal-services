import React, { useEffect, useId, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'warning',
  onConfirm,
  onCancel,
}) => {
  const { t } = useLanguage();
  const titleId = useId();
  const descId = useId();
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const confirmClass =
    tone === 'danger'
      ? 'bg-light-error text-light-on-error hover:brightness-95'
      : tone === 'warning'
      ? 'bg-light-secondary-container text-light-on-secondary-container hover:brightness-95'
      : 'bg-brand-navy text-light-on-primary hover:bg-light-primary';

  const iconName =
    tone === 'danger' ? 'warning' : tone === 'warning' ? 'help' : 'info';

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="max-w-md w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span
            className={`material-symbols-outlined text-[24px] shrink-0 ${
              tone === 'danger' ? 'text-light-error' : 'text-brand-navy'
            }`}
            aria-hidden="true"
          >
            {iconName}
          </span>
          <div className="flex flex-col gap-1 min-w-0">
            <h2 id={titleId} className="font-headline text-[18px] font-bold text-brand-navy">
              {title}
            </h2>
            <p id={descId} className="font-body text-[13px] text-light-on-surface-variant leading-relaxed">
              {description}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-[13px] font-semibold hover:bg-light-surface-container-low cursor-pointer"
          >
            {cancelLabel ?? t('cancelDefault')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded font-label text-[13px] font-semibold cursor-pointer transition ${confirmClass}`}
          >
            {confirmLabel ?? t('confirmDefault')}
          </button>
        </div>
      </div>
    </div>
  );
};
