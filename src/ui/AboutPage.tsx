import { ArrowDown, ArrowUpRight, BriefcaseBusiness, Code, Handshake, Mail, Plus } from 'lucide-react';
import { images } from '../media';
import { EditorialImage } from './EditorialImage';
import type { EnquiryOptions } from './Enquiry';

const owners = [
  { name: 'Paul Light', initials: 'PL' },
  { name: 'Chikezie Emmanuel', initials: 'CE' },
];

const questions = [
  { question: 'Can you work on a website or app we already have?', answer: 'Yes. We can fix bugs, add features, or connect new tools to what you already use. We’ll review the setup with you before agreeing on the work.' },
  { question: 'How do we hire a developer?', answer: 'Tell us what you’re building, what help you need, and when you want to start. We’ll discuss the skills the work calls for and the time it will take.' },
  { question: 'Can you train our team?', answer: 'Yes. We run online and on-site workshops on AI, spreadsheets, and new software. We use tasks your team already does at work.' },
  { question: 'What should we include in a proposal request?', answer: 'Share the problem you want to solve, who is affected, and any deadline or budget you have in mind. You can send a short brief and work through the details with us.' },
];

const opportunities = [
  { label: 'Request a Proposal', text: 'Share what you want to build or improve.', Icon: BriefcaseBusiness, options: { intent: 'proposal' } },
  { label: 'Discuss a Partnership', text: 'Tell us what we could work on together.', Icon: Handshake, options: { intent: 'partnership', interest: 'partnership' } },
] as const;

export function AboutPage({ open }: { open: (options?: EnquiryOptions) => void }) {
  return <div className="about-page">
    <section className="page-hero about-hero">
      <div className="container about-hero-inner">
        <div className="about-hero-copy">
          <span className="eyebrow">ABOUT EVOLVELABX</span>
          <h1>We build software and help teams use it.</h1>
          <p>We help organizations in Nigeria and beyond improve their websites, build custom software, and bring AI into everyday work. We also train the people who use those tools.</p>
          <div className="hero-actions">
            <button type="button" className="button primary" onClick={() => open({ intent: 'contact' })}>Contact the team <ArrowUpRight size={18} aria-hidden="true" /></button>
            <a href="#developers" className="text-link">View our developers <ArrowDown size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <EditorialImage src={images.software} sizes="(min-width: 900px) 40vw, calc(100vw - 40px)" />
      </div>
    </section>

    <section className="section container about-leadership" aria-labelledby="about-leadership-title">
      <h2 id="about-leadership-title">Meet the owners</h2>
      <ul className="about-owner-list">
        {owners.map(({ name, initials }) => <li key={name}>
          <span className="about-owner-mark" aria-hidden="true">{initials}</span>
          <div><h3>{name}</h3><p>Owner, Evolvelabx</p></div>
        </li>)}
      </ul>
    </section>

    <section className="section about-developers" id="developers" tabIndex={-1} aria-labelledby="about-developers-title">
      <div className="container about-section-grid">
        <div>
          <span className="capability-icon"><Code size={24} aria-hidden="true" /></span>
          <h2 id="about-developers-title">Our development team</h2>
        </div>
        <div>
          <p>Our developers build web apps and internal tools, fix existing websites, and connect systems so your team can share data and use AI in its daily work.</p>
          <button type="button" className="button primary" onClick={() => open({ intent: 'hire', interest: 'software' })}>Hire a developer <ArrowUpRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
    </section>

    <section className="section container about-section-grid about-faq" aria-labelledby="about-faq-title">
      <div>
        <h2 id="about-faq-title">Frequently asked questions</h2>
        <button type="button" className="text-link" onClick={() => open({ intent: 'question' })}>Ask a question <ArrowUpRight size={17} aria-hidden="true" /></button>
      </div>
      <div className="faq-items">
        {questions.map(({ question, answer }) => <details name="about-faq" key={question}>
          <summary><span>{question}</span><Plus size={20} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>

    <section className="about-work" aria-labelledby="about-work-title">
      <div className="container">
        <h2 id="about-work-title">Work with us</h2>
        <div className="about-work-grid">
          {opportunities.map(({ label, text, Icon, options }) => <article key={label}>
            <Icon size={24} aria-hidden="true" />
            <h3><button type="button" className="text-link" onClick={() => open(options)}>{label} <ArrowUpRight size={17} aria-hidden="true" /></button></h3>
            <p>{text}</p>
          </article>)}
          <article>
            <Mail size={24} aria-hidden="true" />
            <h3><button type="button" className="text-link" onClick={() => open({ intent: 'contact' })}>Contact the team <ArrowUpRight size={17} aria-hidden="true" /></button></h3>
            <p>Send a message if you’re unsure where to start.</p>
          </article>
        </div>
      </div>
    </section>
  </div>;
}
