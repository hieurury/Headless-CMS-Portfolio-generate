export type FormField = {
  name: string;
  label: string;
  type: string;
  inputType?: string;
  required: boolean;
  options?: string[];
  min?: number | string;
  max?: number | string;
  step?: number;
};
export type FormValue = string | number | boolean;
export type FieldError =
  | 'required'
  | 'type'
  | 'length'
  | 'email'
  | 'url'
  | 'date'
  | 'option'
  | 'range'
  | 'step'
  | 'unknown';

const TEXT_TYPES = new Set(['text', 'tel', 'email', 'url', 'search']);
const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== 'object' || v === null) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};
const isEmail = (v: string): boolean => {
  if (/\s/.test(v)) return false;
  const at = v.indexOf('@');
  if (at < 1 || at !== v.lastIndexOf('@')) return false;
  const domain = v.slice(at + 1);
  return (
    !v.startsWith('.') &&
    !v.includes('..') &&
    v[at - 1] !== '.' &&
    /^[^<>(),:;@"\\[\]]+$/.test(v.slice(0, at)) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain)
  );
};
const isHttpUrl = (v: string): boolean => {
  try {
    if (!/^https?:\/\/[^\s]+$/i.test(v)) return false;
    const { URL } = globalThis as typeof globalThis & {
      URL: new (value: string) => { protocol: string; hostname: string };
    };
    const u = new URL(v);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.length > 0;
  } catch {
    return false;
  }
};
const isIsoDate = (v: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const y = Number(v.slice(0, 4)),
    m = Number(v.slice(5, 7)),
    d = Number(v.slice(8, 10));
  if (!y) return false;
  const dt = new Date(0);
  dt.setUTCFullYear(y, m - 1, d);
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
const toFinite = (v?: number | string): number | undefined => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
};
const isStepAligned = (v: number, base: number, step: number): boolean => {
  const ratio = (v - base) / step;
  if (!Number.isFinite(ratio)) return false;
  const nearest = Math.round(ratio);
  return (
    Math.abs(v - (base + nearest * step)) <= Math.max(Math.abs(v), Math.abs(base), step) * Number.EPSILON * 32
  );
};

export function validateSubmission(
  fields: FormField[],
  input: unknown,
): { errors: Record<string, FieldError>; values: Record<string, FormValue> } {
  const errors: Record<string, FieldError> = Object.create(null);
  const values: Record<string, FormValue> = Object.create(null);
  if (!isPlainObject(input)) {
    errors['_form'] = 'unknown';
    return { errors, values };
  }
  const allowed = new Set(fields.map((f) => f.name));
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) {
      errors['_form'] = 'unknown';
      return { errors, values };
    }
  }
  for (const field of fields) {
    const { name, type, required } = field;
    const raw = Object.hasOwn(input, name) ? input[name] : undefined;
    if (type === 'checkbox' || type === 'switch') {
      if (raw === undefined) {
        if (required) errors[name] = 'required';
        else values[name] = false;
      } else if (typeof raw !== 'boolean') errors[name] = 'type';
      else if (required && !raw) errors[name] = 'required';
      else values[name] = raw;
    } else if (type === 'text-input' || type === 'textarea') {
      const it = type === 'text-input' ? (field.inputType ?? 'text') : 'text';
      if (type === 'text-input' && !TEXT_TYPES.has(it)) {
        errors[name] = 'unknown';
        continue;
      }
      if (raw === undefined) {
        if (required) errors[name] = 'required';
        continue;
      }
      if (typeof raw !== 'string') {
        errors[name] = 'type';
        continue;
      }
      const v = raw.trim();
      if (v === '') {
        if (required) errors[name] = 'required';
        continue;
      }
      if (v.length > (type === 'textarea' ? 5000 : 500)) errors[name] = 'length';
      else if (type === 'text-input' && it === 'email' && !isEmail(v)) errors[name] = 'email';
      else if (type === 'text-input' && it === 'url' && !isHttpUrl(v)) errors[name] = 'url';
      else values[name] = v;
    } else if (type === 'date-picker') {
      if (raw === undefined) {
        if (required) errors[name] = 'required';
        continue;
      }
      if (typeof raw !== 'string') {
        errors[name] = 'type';
        continue;
      }
      const v = raw.trim();
      if (v === '') {
        if (required) errors[name] = 'required';
        continue;
      }
      if (!isIsoDate(v)) errors[name] = 'date';
      else if (
        (typeof field.min === 'string' && isIsoDate(field.min) && v < field.min) ||
        (typeof field.max === 'string' && isIsoDate(field.max) && v > field.max)
      )
        errors[name] = 'range';
      else values[name] = v;
    } else if (type === 'slider') {
      if (raw === undefined) {
        if (required) errors[name] = 'required';
        continue;
      }
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        errors[name] = 'type';
        continue;
      }
      const min = toFinite(field.min),
        max = toFinite(field.max);
      if ((min !== undefined && raw < min) || (max !== undefined && raw > max)) errors[name] = 'range';
      else if (
        typeof field.step === 'number' &&
        Number.isFinite(field.step) &&
        field.step > 0 &&
        !isStepAligned(raw, min ?? 0, field.step)
      )
        errors[name] = 'step';
      else values[name] = raw === 0 ? 0 : raw;
    } else if (type === 'radio-group' || type === 'select') {
      if (raw === undefined) {
        if (required) errors[name] = 'required';
        continue;
      }
      if (typeof raw !== 'string') {
        errors[name] = 'type';
        continue;
      }
      if (raw === '') {
        if (required) errors[name] = 'required';
        continue;
      }
      if (raw.length > 500) errors[name] = 'length';
      else if (!Array.isArray(field.options) || !field.options.includes(raw)) errors[name] = 'option';
      else values[name] = raw;
    } else errors[name] = 'unknown';
  }
  return { errors, values };
}
