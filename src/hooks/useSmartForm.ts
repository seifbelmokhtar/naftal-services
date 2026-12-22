import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  collapseSpaces,
  FieldValidationOptions,
  sanitizeByRule,
  validateField,
  ValidationRuleType,
} from '../utils/validation';

export interface FieldSchema {
  rule: ValidationRuleType;
  options?: FieldValidationOptions | ((values: Record<string, string>) => FieldValidationOptions);
}

export function useSmartForm<T extends Record<string, string>>(
  initialValues: T,
  schema: Record<keyof T, FieldSchema>
) {
  const { lang } = useLanguage();
  const [values, setValues] = useState<T>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<keyof T, string | null>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fieldRefs = useRef<Partial<Record<keyof T, HTMLElement | null>>>({});

  const resolveOptions = useCallback(
    (field: keyof T, currentValues: T): FieldValidationOptions => {
      const def = schema[field].options;
      const base = typeof def === 'function' ? def(currentValues) : def ?? {};
      return { lang, ...base };
    },
    [lang, schema]
  );

  const runFieldValidation = useCallback(
    (field: keyof T, val: string, currentValues: T): string | null => {
      const opts = resolveOptions(field, currentValues);
      return validateField(schema[field].rule, val, opts).error;
    },
    [resolveOptions, schema]
  );

  useEffect(() => {
    setErrors((prevErr) => {
      const hasAny = Object.values(prevErr).some(Boolean);
      if (!hasAny) return prevErr;
      const nextErr: Partial<Record<keyof T, string | null>> = {};
      (Object.keys(schema) as Array<keyof T>).forEach((field) => {
        if (touched[field] || prevErr[field]) {
          nextErr[field] = runFieldValidation(field, values[field] ?? '', values);
        }
      });
      return nextErr;
    });
  }, [lang, runFieldValidation, schema, touched, values]);

  const setFieldValue = useCallback(
    (field: keyof T, rawVal: string) => {
      const sanitized = sanitizeByRule(schema[field].rule, rawVal);
      setValues((prev) => {
        const next = { ...prev, [field]: sanitized };
        const err = runFieldValidation(field, sanitized, next);
        setErrors((prevErr) => {
          const updated: Partial<Record<keyof T, string | null>> = {
            ...prevErr,
            [field]: err,
          };
          // Re-validate dependent password confirmation fields automatically
          (Object.keys(schema) as Array<keyof T>).forEach((k) => {
            if (k !== field && schema[k].rule === 'confirmPassword' && (touched[k] || Boolean(next[k]))) {
              updated[k] = runFieldValidation(k, next[k], next);
            }
          });
          return updated;
        });
        return next;
      });
    },
    [runFieldValidation, schema, touched]
  );

  const handleBlur = useCallback(
    (field: keyof T) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      setValues((prev) => {
        const rule = schema[field].rule;
        const trimmed =
          rule === 'passwordLogin' || rule === 'passwordStrong' || rule === 'confirmPassword'
            ? prev[field]
            : collapseSpaces(prev[field]);
        const next = trimmed === prev[field] ? prev : { ...prev, [field]: trimmed };
        const err = runFieldValidation(field, next[field], next);
        setErrors((prevErr) => ({ ...prevErr, [field]: err }));
        return next;
      });
    },
    [runFieldValidation, schema]
  );

  const validateAll = useCallback(
    (overrideValues?: T): boolean => {
      const src = overrideValues ?? values;
      const allTouched: Partial<Record<keyof T, boolean>> = {};
      const nextErrors: Partial<Record<keyof T, string | null>> = {};
      const normalizedValues = { ...src };
      let firstInvalidField: keyof T | null = null;

      (Object.keys(schema) as Array<keyof T>).forEach((field) => {
        allTouched[field] = true;
        const rule = schema[field].rule;
        const opts = resolveOptions(field, normalizedValues);
        const res = validateField(rule, normalizedValues[field] ?? '', opts);
        if (
          rule !== 'passwordLogin' &&
          rule !== 'passwordStrong' &&
          rule !== 'confirmPassword'
        ) {
          normalizedValues[field] = res.normalized as T[keyof T];
        }
        nextErrors[field] = res.error;
        if (!res.valid && firstInvalidField === null) {
          firstInvalidField = field;
        }
      });

      setValues(normalizedValues);
      setTouched(allTouched);
      setErrors(nextErrors);

      if (firstInvalidField !== null) {
        const el = fieldRefs.current[firstInvalidField];
        if (el && typeof el.focus === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
        }
        return false;
      }
      return true;
    },
    [resolveOptions, schema, values]
  );

  const resetForm = useCallback(
    (nextValues?: T) => {
      setValues(nextValues ?? initialValues);
      setTouched({});
      setErrors({});
      setIsSubmitting(false);
    },
    [initialValues]
  );

  const registerRef = useCallback(
    (field: keyof T) => (el: HTMLElement | null) => {
      fieldRefs.current[field] = el;
    },
    []
  );

  const getFieldProps = useCallback(
    (field: keyof T) => ({
      rule: schema[field].rule,
      value: values[field] ?? '',
      onValueChange: (v: string) => setFieldValue(field, v),
      onFieldBlur: () => handleBlur(field),
      error: errors[field] ?? null,
      touched: Boolean(touched[field]),
      ref: registerRef(field) as React.Ref<HTMLInputElement>,
    }),
    [errors, handleBlur, registerRef, schema, setFieldValue, touched, values]
  );

  return {
    values,
    setValues,
    touched,
    setTouched,
    errors,
    setErrors,
    isSubmitting,
    setIsSubmitting,
    setFieldValue,
    handleBlur,
    validateAll,
    resetForm,
    registerRef,
    getFieldProps,
  };
}
