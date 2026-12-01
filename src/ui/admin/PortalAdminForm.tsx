import type { FormEvent, ReactNode } from 'react';

type Option = { value: string; label: string };
type FieldDefinition = {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'email' | 'number' | 'date' | 'time' | 'datetime-local' | 'url';
  value?: string | number;
  options?: readonly (Option | string)[];
  optional?: boolean;
};

export function PortalAdminForm({ title, fields, label, busy, onSubmit, children }: {
  title?: string;
  fields: FieldDefinition[];
  label: string;
  busy: boolean;
  onSubmit: (values: Record<string, string>) => Promise<boolean>;
  children?: ReactNode;
}) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, String(value)]));
    if (await onSubmit(values)) form.reset();
  }

  return <form className="staff-portal-form" onSubmit={submit} aria-busy={busy}>
    {title && <h3>{title}</h3>}
    <fieldset disabled={busy} className="staff-portal-fields">
      {fields.map(({ name, label: fieldLabel, type = 'text', options, value, optional }) =>
        <label className="field" key={name}>{fieldLabel}
          {options ? <select name={name} defaultValue={value ?? ''} required={!optional}>
            <option value="" disabled={!optional}>{optional ? 'None' : 'Choose an option'}</option>
            {options.map(option => {
              const entry = typeof option === 'string' ? { value: option, label: option } : option;
              return <option key={entry.value} value={entry.value}>{entry.label}</option>;
            })}
          </select> : type === 'textarea' ? <textarea name={name} rows={3} defaultValue={value} required={!optional} />
            : <input name={name} type={type} defaultValue={value} required={!optional} min={type === 'number' ? 0 : undefined} />}
        </label>)}
    </fieldset>
    {children}
    <button className="button primary" type="submit" disabled={busy}>{label}</button>
  </form>;
}
