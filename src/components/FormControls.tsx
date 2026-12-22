import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  evaluatePasswordStrength,
  getInputAttributes,
  ValidationRuleType,
} from '../utils/validation';

interface FieldFeedbackProps {
  error?: string | null;
  hint?: string;
  valid?: boolean;
  showSuccess?: boolean;
  id?: string;
}

export const FieldFeedback: React.FC<FieldFeedbackProps> = ({
  error,
  hint,
  valid,
  showSuccess = false,
  id,
}) => {
  const { t } = useLanguage();
  if (error) {
    return (
      <p
        id={id}
        role="alert"
        className="text-[12px] font-medium text-light-error leading-snug mt-0.5 flex items-start gap-1"
      >
        <span className="material-symbols-outlined text-[14px] shrink-0 mt-0.5" aria-hidden="true">
          error
        </span>
        <span>{error}</span>
      </p>
    );
  }
  if (showSuccess && valid) {
    return (
      <p className="text-[11px] font-medium text-success leading-snug mt-0.5 flex items-center gap-1">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          check_circle
        </span>
        <span>{t('validFormat')}</span>
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id} className="text-[11px] text-light-on-surface-variant leading-snug mt-0.5">
        {hint}
      </p>
    );
  }
  return null;
};

export function getValidationInputClass(
  baseClass: string,
  hasError: boolean,
  isValidAndTouched: boolean
): string {
  const cleanBase = baseClass
    .replace(/\bborder-light-outline-variant\b/g, '')
    .trim();
  if (hasError) {
    return `${cleanBase} border-light-error focus:border-light-error focus:outline-none focus:ring-1 focus:ring-light-error/30`;
  }
  if (isValidAndTouched) {
    return `${cleanBase} border-success focus:border-success focus:outline-none`;
  }
  return `${cleanBase} border-light-outline-variant focus:border-brand-navy focus:outline-none`;
}

export const PasswordStrengthMeter: React.FC<{ password: string }> = ({ password }) => {
  const { lang, t } = useLanguage();
  if (!password) return null;
  const { score, label, checks } = evaluatePasswordStrength(password, lang);
  const barColors = [
    'bg-light-surface-container',
    'bg-light-error',
    'bg-warning',
    'bg-brand-navy',
    'bg-success',
  ];
  const labelColors = [
    'text-light-on-surface-variant',
    'text-light-error',
    'text-warning',
    'text-brand-navy',
    'text-success',
  ];

  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <div className="flex items-center justify-between gap-2 text-[11px] font-label">
        <span className="text-light-on-surface-variant">{t('pwdStrengthLabel')}</span>
        <span className={`font-semibold ${labelColors[score]}`}>{label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              score >= step ? barColors[score] : 'bg-light-surface-container'
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
        <span className={checks.minLength ? 'text-success font-medium' : 'text-light-on-surface-variant'}>
          {checks.minLength ? '✓' : '○'} {t('pwdCheckLen')}
        </span>
        <span className={checks.hasLetter ? 'text-success font-medium' : 'text-light-on-surface-variant'}>
          {checks.hasLetter ? '✓' : '○'} {t('pwdCheckLetter')}
        </span>
        <span className={checks.hasDigit ? 'text-success font-medium' : 'text-light-on-surface-variant'}>
          {checks.hasDigit ? '✓' : '○'} {t('pwdCheckDigit')}
        </span>
        <span className={checks.hasUpperOrSymbol ? 'text-success font-medium' : 'text-light-on-surface-variant'}>
          {checks.hasUpperOrSymbol ? '✓' : '○'} {t('pwdCheckUpperSymbol')}
        </span>
      </div>
    </div>
  );
};

interface SmartInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  rule: ValidationRuleType;
  value: string;
  onValueChange: (val: string) => void;
  error?: string | null;
  touched?: boolean;
  hint?: string;
  showSuccess?: boolean;
  onFieldBlur?: () => void;
  wrapperClassName?: string;
}

export const SmartInput = React.forwardRef<HTMLInputElement, SmartInputProps>(
  (
    {
      rule,
      value,
      onValueChange,
      error,
      touched = false,
      hint,
      showSuccess = false,
      onFieldBlur,
      className = 'w-full rounded bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[14px]',
      wrapperClassName = 'flex flex-col gap-0.5 min-w-0',
      id,
      ...rest
    },
    ref
  ) => {
    const attrs = getInputAttributes(rule);
    const hasError = Boolean(touched && error);
    const isValid = Boolean(touched && !error && value.trim().length > 0);
    const errId = id ? `${id}-err` : undefined;

    return (
      <div className={wrapperClassName}>
        <input
          ref={ref}
          id={id}
          value={value}
          inputMode={rest.inputMode ?? attrs.inputMode}
          autoComplete={rest.autoComplete ?? attrs.autoComplete}
          dir={rest.dir ?? attrs.dir}
          aria-invalid={hasError ? 'true' : undefined}
          aria-describedby={hasError || hint ? errId : undefined}
          onChange={(e) => onValueChange(e.target.value)}
          onBlur={(e) => {
            onFieldBlur?.();
            rest.onBlur?.(e);
          }}
          className={getValidationInputClass(className, hasError, isValid)}
          {...rest}
        />
        <FieldFeedback
          id={errId}
          error={hasError ? error : null}
          hint={hint}
          valid={isValid}
          showSuccess={showSuccess}
        />
      </div>
    );
  }
);

SmartInput.displayName = 'SmartInput';
