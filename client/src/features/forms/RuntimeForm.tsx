import { useContext, useRef, useState, type FormEvent, type ReactNode } from 'react';
import axios from 'axios';
import {
  definitionOf,
  validateSubmission,
  type FieldError,
  type FormDefinition,
} from '@cms/layout-core/forms';
import type { LayoutSection } from '@cms/layout-core/layout';
import { Button } from '../../components/ui/primitives';
import { Input } from '../../components/ui/fields';
import { useUIStore } from '../../store/uiStore';
import { FormDestination, FormErrors, formStyle, submitStyle } from './runtime';

function readFields(form: FormDefinition, data: FormData) {
  const input: Record<string, unknown> = {};
  for (const field of form.fields) {
    const raw = data.get(field.name);
    if (field.type === 'checkbox' || field.type === 'switch') input[field.name] = raw !== null;
    else if (raw !== null) input[field.name] = field.type === 'slider' ? Number(raw) : raw;
  }
  return validateSubmission(form.fields, input);
}

export function RuntimeForm({ section, children }: { section: LayoutSection; children: ReactNode }) {
  const destination = useContext(FormDestination);
  let form: FormDefinition;
  try {
    form = definitionOf(section);
  } catch (error) {
    return !destination && error instanceof Error ? <p role="alert">{error.message}</p> : null;
  }
  return (
    <SubmissionForm key={form.version} form={form}>
      {children}
    </SubmissionForm>
  );
}

function SubmissionForm({ form, children }: { form: FormDefinition; children: ReactNode }) {
  const destination = useContext(FormDestination);
  const vi = useUIStore((s) => s.language === 'vi');
  const [errors, setErrors] = useState<Record<string, FieldError>>({});
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const busy = useRef(false);
  const attempt = useRef<{ payload: string; id: string } | null>(null);
  const focusResult = (node: HTMLElement | null) => node?.focus();

  function clear(name: string) {
    setNotice('');
    if (errors[name])
      setErrors((previous) => {
        const next = { ...previous };
        delete next[name];
        return next;
      });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const element = event.currentTarget;
    const data = new FormData(element);
    const { values, errors: issues } = readFields(form, data);
    function invalid(fields: Record<string, FieldError>) {
      setErrors(fields);
      setNotice(vi ? 'Kiểm tra các trường được đánh dấu.' : 'Check the highlighted fields.');
      requestAnimationFrame(() => {
        const target = Element.prototype.querySelector.call(
          element,
          '[aria-invalid="true"]:not([role="radiogroup"]), [aria-invalid="true"] [role="radio"]',
        );
        if (target instanceof HTMLElement) target.focus();
      });
    }
    if (Object.keys(issues).length) return invalid(issues);
    if (!destination) {
      setNotice(
        vi
          ? 'Dữ liệu hợp lệ. Bản xem trước không gửi phản hồi.'
          : 'Valid input. Preview does not send responses.',
      );
      return;
    }
    busy.current = true;
    setSending(true);
    setNotice('');
    try {
      const payload = JSON.stringify(values);
      if (attempt.current?.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() };
      const { projectId, pageId } = destination;
      const response = await axios.post(
        `/public/projects/${projectId}/pages/${pageId}/forms/${form.id}/submissions`,
        {
          values,
          version: form.version,
          requestId: attempt.current.id,
          website: data.get('_website'),
        },
        { baseURL: import.meta.env.VITE_API_URL, timeout: 15000 },
      );
      if (response.status !== 201 || response.data?.ok !== true) throw new Error('Submission not confirmed');
      attempt.current = null;
      setSent(true);
    } catch (error) {
      const response = axios.isAxiosError(error) ? error.response : undefined;
      if (response?.status === 400 && response.data?.fieldErrors) invalid(response.data.fieldErrors);
      else if (response?.status === 409 || response?.status === 404)
        setNotice(vi ? 'Biểu mẫu đã thay đổi. Hãy tải lại trang.' : 'This form changed. Reload the page.');
      else if (response?.status === 429)
        setNotice(
          vi
            ? 'Bạn đã gửi quá nhiều lần. Hãy thử lại sau một phút.'
            : 'Too many attempts. Try again in a minute.',
        );
      else setNotice(form.errorMessage);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  if (sent)
    return (
      <div className={formStyle}>
        <p tabIndex={-1} ref={focusResult} role="status">
          {form.successMessage}
        </p>
        <Button
          className="min-h-11 w-fit text-sm underline underline-offset-4"
          onClick={() => setSent(false)}
        >
          {vi ? 'Gửi thêm phản hồi' : 'Send another response'}
        </Button>
      </div>
    );
  return (
    <form noValidate aria-label={form.name} aria-busy={sending} onSubmit={submit} className={formStyle}>
      <Input bare aria-hidden tabIndex={-1} autoComplete="off" name="_website" className="sr-only" />
      <FormErrors.Provider value={{ errors, clear }}>
        <div inert={sending} className="grid min-w-0 gap-4">
          {children}
        </div>
      </FormErrors.Provider>
      <Button type="submit" disabled={sending} className={submitStyle}>
        {sending ? (vi ? 'Đang gửi…' : 'Sending…') : form.submitLabel}
      </Button>
      {!destination && !notice && (
        <p className="text-sm text-[var(--color-text-muted)]">
          {vi ? 'Bản xem trước không gửi phản hồi.' : 'Preview does not send responses.'}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm wrap-anywhere">
          {notice}
        </p>
      )}
    </form>
  );
}
