import type { TFunction } from 'i18next';

export interface ValidationIssue {
  key: string;
  values?: Record<string, string | number>;
}

export function resolveValidationIssue(
  t: TFunction,
  issue?: ValidationIssue | null,
): string | null {
  if (!issue) return null;
  if (issue.values) {
    if (typeof issue.values.field === 'string') {
      return t(issue.key, {
        ...issue.values,
        field: t(issue.values.field),
      });
    }
    return t(issue.key, issue.values);
  }
  return t(issue.key);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s()-]{7,20}$/;

export function validateEmail(email: string): ValidationIssue | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return { key: 'validation.emailRequired' };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { key: 'validation.emailInvalid' };
  }
  return null;
}

export function validatePassword(password: string, requireStrength = false): ValidationIssue | null {
  if (!password) {
    return { key: 'validation.passwordRequired' };
  }
  if (requireStrength && password.length < 8) {
    return { key: 'validation.passwordMinLength', values: { min: 8 } };
  }
  return null;
}

export function validateRequiredField(
  value: string,
  fieldKey: string,
  minLength = 2,
): ValidationIssue | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return { key: 'validation.fieldRequired', values: { field: fieldKey } };
  }
  if (trimmed.length < minLength) {
    return { key: 'validation.fieldMinLength', values: { field: fieldKey, min: minLength } };
  }
  return null;
}

export function validatePhone(phone: string): ValidationIssue | null {
  const trimmed = phone.trim();
  if (!trimmed) {
    return { key: 'validation.phoneRequired' };
  }
  if (!PHONE_PATTERN.test(trimmed)) {
    return { key: 'validation.phoneInvalid' };
  }
  return null;
}
