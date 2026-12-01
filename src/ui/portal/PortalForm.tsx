type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  area?: boolean;
  type?: string;
  minLength?: number;
  maxLength?: number;
  inputMode?: 'text' | 'numeric' | 'email' | 'url';
  autoComplete?: string;
};

export function PortalField({
  label, value, onChange, placeholder, optional, area, type = 'text', minLength, maxLength, inputMode, autoComplete,
}: FieldProps) {
  const shared = { value, placeholder, maxLength, required: !optional };
  return <label className="portal-field">
    <span>{label}{optional && <small>Optional</small>}</span>
    {area
      ? <textarea {...shared} rows={4} onChange={event => onChange(event.target.value)} />
      : <input {...shared} type={type} inputMode={inputMode} autoComplete={autoComplete} minLength={minLength} onChange={event => onChange(event.target.value)} />}
  </label>;
}

export function createPortalRequestId() {
  return globalThis.crypto?.randomUUID?.() || [Date.now(), Math.random().toString(16).slice(2)].join('-');
}
