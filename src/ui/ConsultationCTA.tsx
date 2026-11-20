import { ArrowUpRight } from 'lucide-react';
import type { EnquiryOptions } from './Enquiry';
export function ConsultationCTA({ open }: { open: (options?: EnquiryOptions) => void }) {
  return <section className="cta-section"><div className="container cta-inner">
    <div><span className="eyebrow">LET’S PLAN YOUR NEXT STEP</span><h2>Bring the challenge. Let’s work out the solution.</h2><p>Tell us what needs to improve. We’ll discuss the scope, dependencies and a practical way forward.</p></div>
    <button className="button primary" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18}/></button>
  </div></section>;
}
