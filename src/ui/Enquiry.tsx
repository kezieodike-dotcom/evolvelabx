import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { privacyEmail } from '../../shared/legal.mjs';
import { services, type Content } from '../content';
import { isReferralPath } from '../../shared/metadata.mjs';
const enquiryTopics = {
  privacy: { title: 'Make a privacy request', intro: 'Tell Evolve Limited which record your request concerns and what you would like us to do. Please leave out passwords and identity documents.', messageLabel: 'Your privacy request' },
  contact: { title: 'Contact the team', intro: 'Send us a message and we’ll follow up by email.', messageLabel: 'Your message' },
  question: { title: 'Ask a question', intro: 'Tell us what you’d like to know and we’ll reply by email.', messageLabel: 'Your question' },
  hire: { title: 'Hire a developer', intro: 'Tell us what you’re building, what kind of help you need, and when you’d like to start.', messageLabel: 'What do you need a developer to work on?' },
  proposal: { title: 'Tell us about your project.', intro: 'Share what you want to build or improve, along with any deadlines you have in mind.', messageLabel: 'What would you like to improve?' },
  partnership: { title: 'Discuss a partnership', intro: 'Tell us about your organization and what you’d like to work on together.', messageLabel: 'What kind of partnership do you have in mind?' },
};
const techTeamTopic = {
  title: 'Tell us about your tech needs',
  intro: 'Describe what you want to launch or the systems you already use and need help managing.',
  messageLabel: 'What would you like help with?',
};
export type EnquiryOptions = { interest?: string; intent?: keyof typeof enquiryTopics; project?: string; composePrivacyEmail?: boolean; referralCode?: string; context?: 'tech-team' };
const attributionPath = () => isReferralPath(location.pathname.replace(/\/$/, '')) ? '/refer' : location.pathname;
export function track(name: string) {
  try { if (localStorage.getItem('evx-analytics') !== 'accepted') return; } catch { return; }
  void fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, path: attributionPath(), campaign: new URLSearchParams(location.search).get('utm_campaign') || '', consent: true }) }).catch(() => {});
}
export function Enquiry({ options = {}, onClose, serviceOptions = services }: { options?: EnquiryOptions; onClose: () => void; serviceOptions?: Content[] }) {
  const titleId = useId();
  const quickMessage = options.intent === 'privacy' || options.intent === 'contact' || options.intent === 'question';
  const isTechTeam = options.intent === 'proposal' && options.context === 'tech-team';
  const topic = isTechTeam ? techTeamTopic : options.intent ? enquiryTopics[options.intent] : {
    title: options.interest === 'training' ? 'Build your team’s confidence.' : 'A conversation is a good start.',
    intro: 'Tell us what you want to improve. We’ll review your brief and follow up to discuss the scope and next steps.',
    messageLabel: 'What would you like to improve?',
  };
  const form = useRef<HTMLFormElement>(null);
  const requestId = useRef(crypto.randomUUID());
  const dialog = useRef<HTMLDialogElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<{ id: string; bookingStatus: string } | null>(null);
  const [booking, setBooking] = useState(false);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    dialog.current?.showModal();
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; previous?.focus({ preventScroll: true }); };
  }, [onClose]);
  useEffect(() => {
    if (Object.keys(fields).length) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [fields]);
  useEffect(() => { if (receipt) confirmation.current?.focus(); }, [receipt]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (options.intent === 'privacy' && options.composePrivacyEmail) {
      const body = [data.message, '', data.name, data.email].join('\n');
      window.location.href = `mailto:${privacyEmail}?subject=Evolvelabx%20privacy%20request&body=${encodeURIComponent(body)}`;
      return;
    }
    setBusy(true); setError(''); setFields({});
    const payload = { ...data, consent: data.consent === 'on', requestId: requestId.current, source: attributionPath(), campaign: new URLSearchParams(location.search).get('utm_campaign') || '', intent: options.intent || 'consultation', project: options.project || '', ...(options.referralCode && { referralCode: options.referralCode }) };
    try {
      const response = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
      const result = await response.json().catch(() => ({ error: 'The service is temporarily unavailable. Your request has not been confirmed. Please try again.' }));
      if (!response.ok) { setFields(result.fields || {}); throw new Error(result.error || 'Unable to submit. Please try again.'); }
      if (typeof result.id !== 'string' || !result.id.startsWith('EVX-')) throw new Error('Your request could not be verified. Please try again.');
      setReceipt(result); if (options.intent !== 'privacy') track('lead_submitted');
    } catch (cause) {
      setError(cause instanceof Error && cause.name === 'Error' ? cause.message : 'Connection failed or timed out. Your request has not been confirmed. Please try again.');
    } finally { setBusy(false); }
  }
  const id = (name: string) => `${titleId}-${name}`;
  const validation = (name: string) => ({ 'aria-invalid': !!fields[name], 'aria-describedby': fields[name] ? `${id(name)}-error` : undefined });
  const message = (name: string) => fields[name] ? <span className="field-error" id={`${id(name)}-error`}>{fields[name]}</span> : null;
  const input = (name: string, label: string, type = 'text') => <div className="field">
    <label htmlFor={id(name)}>{label}</label>
    <input id={id(name)} name={name} type={type} required maxLength={200} autoComplete={({ name: 'name', email: 'email', company: 'organization', country: 'country-name' })[name] || 'off'} {...validation(name)}/>
    {message(name)}
  </div>;
  const contents = <>
    <div className="enquiry-heading"><div><h2 id={titleId}>{options.project && options.intent === 'proposal' ? `Request a build for ${options.project.toLowerCase()}` : topic.title}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label={options.intent ? "Close form" : "Close consultation"}><X aria-hidden="true"/></button></div>
    {receipt ? <div className="receipt" role="status" tabIndex={-1} ref={confirmation}>
      <CheckCircle2 size={42} aria-hidden="true"/><h3>Your request is recorded.</h3><p>Reference <strong>{receipt.id}</strong></p>
      <p>{receipt.bookingStatus === 'requested' ? 'Your preferred meeting time has been requested. An appointment is only confirmed after the team agrees availability with you.' : 'The team can follow up using the email you provided.'}</p><p>Please keep your reference for follow-up.</p>
      <button type="button" className="button primary" onClick={onClose}>Done <ArrowRight size={16}/></button>
    </div> : <form ref={form} onSubmit={submit} className="enquiry-form" aria-busy={busy} aria-labelledby={titleId}>
      <p>{topic.intro}</p>
      {options.composePrivacyEmail && <p>Your email app will open a draft for you to review and send. You can also call <a href="tel:+2348169400427">+234 816 940 0427</a>.</p>}
      <div className="form-grid">
        {input('name', 'Full name')}{input('email', quickMessage || isTechTeam ? 'Email' : 'Business email', 'email')}
        {quickMessage ? <input type="hidden" name="interest" value="other" /> : <>
          {input('company', isTechTeam ? 'Business or idea name' : 'Company name')}{input('country', 'Country')}
          <div className="field"><label htmlFor={id('interest')}>Service of interest</label><select id={id('interest')} name="interest" defaultValue={options.interest || ''} required {...validation('interest')}><option value="" disabled>Select a service</option>{serviceOptions.map(service => <option key={service.slug} value={service.slug}>{service.title}</option>)}<option value="hospitality">Hospitality technology</option><option value="partnership">Partnership enquiry</option><option value="other">Help me find the right fit</option></select>{message('interest')}</div>
          <div className="field"><label htmlFor={id('budget')} className="field-label">Budget range <span className="optional">Optional</span></label><select id={id('budget')} name="budget" defaultValue=""><option value="">Prefer to discuss</option><option>Under $5,000</option><option>$5,000–$15,000</option><option>$15,000–$50,000</option><option>$50,000+</option></select></div>
        </>}
      </div>
      <div className="field"><label htmlFor={id('message')}>{topic.messageLabel}</label><textarea id={id('message')} name="message" rows={4} minLength={quickMessage ? 8 : 20} maxLength={5000} required placeholder={options.intent ? undefined : "Your goals, current challenges and any timelines."} {...validation('message')}/>{message('message')}</div>
      {!quickMessage && <><label className="check"><input type="checkbox" checked={booking} onChange={event => setBooking(event.target.checked)} aria-controls={booking ? id('booking') : undefined}/>Suggest a time for a consultation</label>
      {booking && <div className="booking-fields" id={id('booking')}><p>Choose a preferred time. The team will confirm availability with you.</p><div className="form-grid">
        <div className="field"><label htmlFor={id('date')}>Preferred date</label><input id={id('date')} name="date" type="date" min={new Date().toISOString().slice(0,10)} required {...validation('date')}/>{message('date')}</div>
        <div className="field"><label htmlFor={id('time')}>Preferred time</label><input id={id('time')} type="time" name="time" required {...validation('time')}/>{message('time')}</div>
        <div className="field full"><label htmlFor={id('timezone')}>Your time zone</label><select id={id('timezone')} name="timezone" defaultValue={Intl.DateTimeFormat().resolvedOptions().timeZone} {...validation('timezone')}>{Array.from(new Set([Intl.DateTimeFormat().resolvedOptions().timeZone, 'Africa/Lagos', 'Africa/Accra', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Dubai', 'Asia/Kolkata', 'Australia/Sydney'])).map(zone => <option key={zone}>{zone}</option>)}</select>{message('timezone')}</div>
      </div></div>}</>}
      <div className="honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <label className="check"><input type="checkbox" name="consent" required {...validation('consent')}/><span>{options.intent === 'privacy' ? 'I have read the' : 'I agree that Evolve Limited may use these details to respond to my enquiry as described in the'} <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a>.</span></label>{message('consent')}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" type="submit" disabled={busy}>{busy ? 'Sending your request…' : options.composePrivacyEmail ? 'Open email draft' : 'Send your request'}<ArrowRight size={17}/></button><small>Please avoid sharing passwords, financial records or other sensitive information.</small>
    </form>}
  </>;
  return <dialog ref={dialog} className="enquiry-dialog" aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
    if(event.target !== dialog.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if(event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
  }}>{contents}</dialog>;
}
