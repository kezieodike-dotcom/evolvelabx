import { ArrowRight, Compass } from 'lucide-react';
import type { Content } from '../content';
import { Enquiry, type EnquiryOptions } from './Enquiry';

export function AboutPage({ open, serviceOptions }: {
  open: (options?: EnquiryOptions) => void;
  serviceOptions: Content[];
}) {
  return <section className="container contact-layout section">
    <div>
      <span className="eyebrow">ABOUT EVOLVELABX</span>
      <h1>What’s your next move?</h1>
      <p>Tell us what’s getting in the way, what you want to build, or where your team needs support.</p>
      <div className="contact-note">
        <Compass size={26} aria-hidden="true" />
        <h2 className="contact-note-title">Start with the challenge.</h2>
        <p>You don’t need a complete specification. A clear description of the problem is a good place to begin.</p>
      </div>
      <button className="text-link" onClick={() => open({ intent: 'proposal' })}>Request a Proposal <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="text-link" onClick={() => open({ interest: 'partnership' })}>Discuss a Partnership <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
    <Enquiry serviceOptions={serviceOptions} />
  </section>;
}
