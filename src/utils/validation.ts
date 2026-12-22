import { getStoredLang } from '../i18n/domain';
import { translate } from '../i18n/translations';
import { Lang } from '../i18n/types';

export type ValidationRuleType =
  | 'requiredText'
  | 'personName'
  | 'entityName'
  | 'email'
  | 'phone'
  | 'integer'
  | 'amount'
  | 'dateFr'
  | 'passwordLogin'
  | 'passwordStrong'
  | 'confirmPassword'
  | 'accountCode'
  | 'productRef'
  | 'supplierCode'
  | 'orderCode'
  | 'otp'
  | 'address'
  | 'url'
  | 'localBridgeUrl'
  | 'dbIdentifier'
  | 'dbUsername';

export interface FieldValidationOptions {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  matchValue?: string;
  label?: string;
  lang?: Lang;
}

export interface ValidationResult {
  valid: boolean;
  error: string | null;
  normalized: string;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: {
    minLength: boolean;
    hasLetter: boolean;
    hasDigit: boolean;
    hasUpperOrSymbol: boolean;
  };
}

// Unicode ranges: Latin + French accents + Arabic + Arabic Supplement + spaces/punctuation
const PERSON_CHAR_FILTER = /[^A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\u0750-\u077F\s'-]/g;
const PERSON_VALID_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\u0750-\u077F]+(?:[\s'-]+[A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\u0750-\u077F]+)*$/;
const ENTITY_DISALLOWED = /[<>{}$\\^`~]/g;
const ADDRESS_DISALLOWED = /[<>{}$\\^`~]/g;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ACCOUNT_CODE_FILTER = /[^A-Za-z0-9-]/g;
const PRODUCT_REF_FILTER = /[^A-Za-z0-9\-./]/g;
const DATE_FR_REGEX = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export function collapseSpaces(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function sanitizeByRule(rule: ValidationRuleType, rawValue: string): string {
  const value = rawValue ?? '';
  switch (rule) {
    case 'phone': {
      const trimmedLeft = value.replace(/^\s+/, '');
      const hasPlus = trimmedLeft.startsWith('+');
      const digitsOnly = trimmedLeft.replace(/\D/g, '');
      if (hasPlus) {
        const capped = digitsOnly.slice(0, 12);
        return '+' + capped;
      }
      const capped = digitsOnly.slice(0, 10);
      // Clean readable Algerian spacing: 0550 88 12 00 (10 digits) or 045 21 44 80 (9 digits landline)
      if (capped.startsWith('0') && /^0[234]/.test(capped)) {
        const p1 = capped.slice(0, 3);
        const p2 = capped.slice(3, 5);
        const p3 = capped.slice(5, 7);
        const p4 = capped.slice(7, 9);
        const p5 = capped.slice(9, 10);
        return [p1, p2, p3, p4 + p5].filter(Boolean).join(' ');
      }
      if (capped.length <= 4) return capped;
      const g1 = capped.slice(0, 4);
      const g2 = capped.slice(4, 6);
      const g3 = capped.slice(6, 8);
      const g4 = capped.slice(8, 10);
      return [g1, g2, g3, g4].filter(Boolean).join(' ');
    }
    case 'email':
      return value.replace(/\s+/g, '');
    case 'personName':
      return value.replace(PERSON_CHAR_FILTER, '').replace(/\s{2,}/g, ' ');
    case 'entityName':
    case 'requiredText':
      return value.replace(ENTITY_DISALLOWED, '').replace(/\s{2,}/g, ' ');
    case 'address':
      return value.replace(ADDRESS_DISALLOWED, '').replace(/\s{2,}/g, ' ');
    case 'integer':
    case 'otp':
      return value.replace(/\D/g, '');
    case 'amount': {
      const normalized = value.replace(',', '.').replace(/[^0-9.]/g, '');
      const parts = normalized.split('.');
      if (parts.length <= 1) return normalized;
      return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
    }
    case 'dateFr': {
      const digits = value.replace(/\D/g, '').slice(0, 8);
      if (digits.length <= 2) return digits;
      if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
      return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    }
    case 'accountCode':
    case 'supplierCode':
      return value.toUpperCase().replace(ACCOUNT_CODE_FILTER, '');
    case 'productRef':
    case 'orderCode':
      return value.toUpperCase().replace(PRODUCT_REF_FILTER, '');
    case 'dbIdentifier':
      return value.replace(/[^A-Za-z0-9_]/g, '');
    case 'dbUsername':
      return value.replace(/[^A-Za-z0-9_.-]/g, '');
    case 'url':
    case 'localBridgeUrl':
      return value.replace(/\s+/g, '');
    case 'passwordLogin':
    case 'passwordStrong':
    case 'confirmPassword':
    default:
      return value;
  }
}

export function getInputAttributes(rule: ValidationRuleType): {
  inputMode?: 'text' | 'tel' | 'email' | 'numeric' | 'decimal' | 'url';
  autoComplete?: string;
  dir?: 'auto' | 'ltr';
} {
  switch (rule) {
    case 'phone':
      return { inputMode: 'tel', autoComplete: 'tel', dir: 'ltr' };
    case 'email':
      return { inputMode: 'email', autoComplete: 'email', dir: 'ltr' };
    case 'integer':
    case 'otp':
      return { inputMode: 'numeric', dir: 'ltr' };
    case 'amount':
      return { inputMode: 'decimal', dir: 'ltr' };
    case 'dateFr':
      return { inputMode: 'numeric', dir: 'ltr' };
    case 'url':
    case 'localBridgeUrl':
      return { inputMode: 'url', dir: 'ltr' };
    case 'accountCode':
    case 'supplierCode':
    case 'productRef':
    case 'orderCode':
    case 'dbIdentifier':
    case 'dbUsername':
      return { inputMode: 'text', dir: 'ltr' };
    default:
      return { inputMode: 'text', dir: 'auto' };
  }
}

export function evaluatePasswordStrength(pwd: string, lang: Lang = getStoredLang()): PasswordStrength {
  const checks = {
    minLength: pwd.length >= 8,
    hasLetter: /[A-Za-z\u0600-\u06FF]/.test(pwd),
    hasDigit: /\d/.test(pwd),
    hasUpperOrSymbol: /[A-Z]/.test(pwd) || /[^A-Za-z0-9\s]/.test(pwd),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  const score = (pwd.length === 0 ? 0 : Math.min(4, passed)) as 0 | 1 | 2 | 3 | 4;
  const labelKeys = ['pwdEmpty', 'pwdWeak', 'pwdMedium', 'pwdGood', 'pwdStrong'] as const;
  return { score, label: translate(lang, labelKeys[score]), checks };
}

export function isValidCalendarDateFr(
  dateStr: string,
  lang: Lang = getStoredLang()
): { valid: boolean; reason?: string } {
  const m = DATE_FR_REGEX.exec(dateStr.trim());
  if (!m) return { valid: false, reason: translate(lang, 'valDateFormat') };
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (year < 2020 || year > 2035) {
    return { valid: false, reason: translate(lang, 'valDateRange', { minY: 2020, maxY: 2035 }) };
  }
  if (month < 1 || month > 12) {
    return { valid: false, reason: translate(lang, 'valDateCalendar', { day: m[1], month: m[2], year }) };
  }
  const maxDay = new Date(year, month, 0).getDate();
  if (day < 1 || day > maxDay) {
    return { valid: false, reason: translate(lang, 'valDateCalendar', { day: m[1], month: m[2], year }) };
  }
  return { valid: true };
}

export function validateField(
  rule: ValidationRuleType,
  rawValue: string,
  options: FieldValidationOptions = {}
): ValidationResult {
  const lang: Lang = options.lang ?? getStoredLang();
  const defaultFieldLabel = lang === 'ar' ? 'هذا الحقل' : 'Ce champ';
  const fieldLabel = options.label || defaultFieldLabel;
  const required = options.required ?? true;
  const normalized =
    rule === 'passwordLogin' || rule === 'passwordStrong' || rule === 'confirmPassword'
      ? rawValue
      : collapseSpaces(rawValue);

  if (!normalized) {
    if (!required) return { valid: true, error: null, normalized: '' };
    return {
      valid: false,
      error: translate(lang, 'valRequired', { label: fieldLabel }),
      normalized: '',
    };
  }

  switch (rule) {
    case 'phone': {
      const compact = normalized.replace(/\s+/g, '');
      if (compact.startsWith('+')) {
        if (compact.startsWith('+213')) {
          if (!/^\+213[2-7]\d{7,8}$/.test(compact)) {
            return {
              valid: false,
              error: translate(lang, 'valPhoneDz213'),
              normalized,
            };
          }
          return { valid: true, error: null, normalized };
        }
        if (!/^\+\d{8,15}$/.test(compact)) {
          return {
            valid: false,
            error: translate(lang, 'valPhoneIntl'),
            normalized,
          };
        }
        return { valid: true, error: null, normalized };
      }
      if (!/^\d+$/.test(compact)) {
        return {
          valid: false,
          error: translate(lang, 'valPhoneChars'),
          normalized,
        };
      }
      if (!compact.startsWith('0')) {
        return {
          valid: false,
          error: translate(lang, 'valPhoneFormat'),
          normalized,
        };
      }
      if (/^0[567]/.test(compact)) {
        if (compact.length !== 10) {
          return {
            valid: false,
            error: translate(lang, 'valPhoneMobile10'),
            normalized,
          };
        }
        return { valid: true, error: null, normalized };
      }
      if (/^0[234]/.test(compact)) {
        if (compact.length < 9 || compact.length > 10) {
          return {
            valid: false,
            error: translate(lang, 'valPhoneFixed'),
            normalized,
          };
        }
        return { valid: true, error: null, normalized };
      }
      return {
        valid: false,
        error: translate(lang, 'valPhoneFormat'),
        normalized,
      };
    }

    case 'email': {
      const clean = normalized.toLowerCase();
      if (/\s/.test(clean)) {
        return { valid: false, error: translate(lang, 'valEmailNoSpaces'), normalized: clean };
      }
      if (clean.length > (options.maxLength ?? 160)) {
        return { valid: false, error: translate(lang, 'valEmailTooLong'), normalized: clean };
      }
      if (!EMAIL_REGEX.test(clean)) {
        return {
          valid: false,
          error: translate(lang, 'valEmailInvalid'),
          normalized: clean,
        };
      }
      return { valid: true, error: null, normalized: clean };
    }

    case 'personName': {
      const minLen = options.minLength ?? 2;
      const maxLen = options.maxLength ?? 120;
      if (normalized.length < minLen) {
        return {
          valid: false,
          error: translate(lang, 'valPersonMin', { label: fieldLabel, min: minLen }),
          normalized,
        };
      }
      if (normalized.length > maxLen) {
        return {
          valid: false,
          error: translate(lang, 'valTextMax', { label: fieldLabel, max: maxLen }),
          normalized,
        };
      }
      if (/\d/.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valPersonNoDigits'),
          normalized,
        };
      }
      if (!PERSON_VALID_REGEX.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valPersonChars'),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'entityName':
    case 'requiredText': {
      const minLen = options.minLength ?? 2;
      const maxLen = options.maxLength ?? 200;
      if (normalized.length < minLen) {
        return {
          valid: false,
          error: translate(lang, 'valEntityMin', { label: fieldLabel, min: minLen }),
          normalized,
        };
      }
      if (normalized.length > maxLen) {
        return {
          valid: false,
          error: translate(lang, 'valTextMax', { label: fieldLabel, max: maxLen }),
          normalized,
        };
      }
      if (!/[A-Za-z0-9À-ÖØ-öø-ÿ\u0600-\u06FF]/.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valEntityValidChars', { label: fieldLabel }),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'address': {
      const minLen = options.minLength ?? 4;
      const maxLen = options.maxLength ?? 255;
      if (normalized.length < minLen) {
        return {
          valid: false,
          error: translate(lang, 'valTextMin', { label: fieldLabel, min: minLen }),
          normalized,
        };
      }
      if (normalized.length > maxLen) {
        return {
          valid: false,
          error: translate(lang, 'valTextMax', { label: fieldLabel, max: maxLen }),
          normalized,
        };
      }
      if (!/[A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF0-9]/.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valTextContent', { label: fieldLabel }),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'integer': {
      if (!/^\d+$/.test(normalized)) {
        return { valid: false, error: translate(lang, 'valIntRequired'), normalized };
      }
      const num = Number(normalized);
      const min = options.min ?? 1;
      const max = options.max ?? 1000000;
      if (!Number.isSafeInteger(num) || num < min || num > max) {
        if (num < min) return { valid: false, error: translate(lang, 'valMinValue', { min }), normalized };
        return { valid: false, error: translate(lang, 'valMaxValue', { max }), normalized };
      }
      return { valid: true, error: null, normalized: String(num) };
    }

    case 'amount': {
      const cleanAmt = normalized.replace(/,/g, '.');
      if (!/^\d+(?:\.\d{1,2})?$/.test(cleanAmt)) {
        return {
          valid: false,
          error: translate(lang, 'valAmountInvalid'),
          normalized: cleanAmt,
        };
      }
      const num = Number(cleanAmt);
      const min = options.min ?? 1;
      const max = options.max ?? 100000000;
      if (!Number.isFinite(num) || num < min || num > max) {
        if (num < min) return { valid: false, error: translate(lang, 'valMinValue', { min }), normalized: cleanAmt };
        return { valid: false, error: translate(lang, 'valMaxValue', { max }), normalized: cleanAmt };
      }
      return { valid: true, error: null, normalized: cleanAmt };
    }

    case 'dateFr': {
      const res = isValidCalendarDateFr(normalized, lang);
      if (!res.valid) {
        return { valid: false, error: res.reason ?? translate(lang, 'valDateFormat'), normalized };
      }
      return { valid: true, error: null, normalized };
    }

    case 'passwordLogin': {
      if (normalized.trim().length < 4) {
        return { valid: false, error: translate(lang, 'valPwdLoginMin'), normalized };
      }
      return { valid: true, error: null, normalized };
    }

    case 'passwordStrong': {
      if (normalized.length < 8) {
        return {
          valid: false,
          error: translate(lang, 'valPwdMin8'),
          normalized,
        };
      }
      if (normalized.length > 120) {
        return { valid: false, error: translate(lang, 'valPwdMax120'), normalized };
      }
      const strength = evaluatePasswordStrength(normalized, lang);
      if (!strength.checks.hasLetter || !strength.checks.hasDigit) {
        return {
          valid: false,
          error: translate(lang, 'valPwdLetterDigit'),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'confirmPassword': {
      if (options.matchValue !== undefined && normalized !== options.matchValue) {
        return {
          valid: false,
          error: translate(lang, 'valPwdMismatch'),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'accountCode': {
      const upper = normalized.toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(upper)) {
        return {
          valid: false,
          error: translate(lang, 'valCodeRange', { label: fieldLabel, min: 2, max: 24 }),
          normalized: upper,
        };
      }
      return { valid: true, error: null, normalized: upper };
    }

    case 'supplierCode': {
      const upper = normalized.toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9-]{2,23}$/.test(upper)) {
        return {
          valid: false,
          error: translate(lang, 'valCodeRange', { label: fieldLabel, min: 3, max: 24 }),
          normalized: upper,
        };
      }
      return { valid: true, error: null, normalized: upper };
    }

    case 'productRef':
    case 'orderCode': {
      const upper = normalized.toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9\-./]{1,39}$/.test(upper)) {
        return {
          valid: false,
          error: translate(lang, 'valCodeFormat', { label: fieldLabel }),
          normalized: upper,
        };
      }
      return { valid: true, error: null, normalized: upper };
    }

    case 'otp': {
      if (!/^\d{6}$/.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valOtp6'),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'url':
    case 'localBridgeUrl': {
      try {
        const parsed = new URL(normalized);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return { valid: false, error: translate(lang, 'valUrlInvalid'), normalized };
        }
        if (
          rule === 'localBridgeUrl' &&
          !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname.toLowerCase())
        ) {
          return {
            valid: false,
            error: translate(lang, 'valUrlInvalid'),
            normalized,
          };
        }
        return { valid: true, error: null, normalized };
      } catch {
        return { valid: false, error: translate(lang, 'valUrlInvalid'), normalized };
      }
    }

    case 'dbIdentifier': {
      if (!/^[A-Za-z0-9_]{1,64}$/.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valDbNameInvalid'),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }

    case 'dbUsername': {
      if (!/^[A-Za-z0-9_.-]{1,64}$/.test(normalized)) {
        return {
          valid: false,
          error: translate(lang, 'valDbUserInvalid'),
          normalized,
        };
      }
      return { valid: true, error: null, normalized };
    }
  }
}
