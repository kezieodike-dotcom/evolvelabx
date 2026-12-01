import type { Content } from '../content';
import { pageDefinitions } from '../../shared/site-pages.mjs';
import { ArrowDown, ArrowUpRight, BriefcaseBusiness, Handshake, Mail, Plus } from 'lucide-react';
import { getImageAsset, images } from '../media';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink } from './SiteLink';
import './about-page.css';

const collaboration = getImageAsset(images.collaboration)!;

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
  { label: 'Contact the team', text: 'Send a message if you’re unsure where to start.', Icon: Mail, options: { intent: 'contact' } },
] as const;

const principles = [
  { title: 'Start with the work', text: 'We look at what people do each day and where they get stuck. That helps us decide what’s worth building first.' },
  { title: 'Build with the people who will use it', text: 'Your team can try early versions and tell us what’s missing while there’s still time to change it.' },
  { title: 'Plan for handover from the start', text: 'We agree on training, documentation, and support so your team knows how to use and maintain what we build.' },
];

export function AboutPage({ open, page = pageDefinitions.find(page => page.slug === 'page-about')! }: { page?: Pick<Content, 'title' | 'summary'>; open: (options?: EnquiryOptions) => void }) {
  return <div className="about-page">
    <section className="page-hero about-hero" aria-labelledby="about-title">
      <div className="container about-hero-inner">
        <div className="about-hero-copy">
          <span className="eyebrow">About Evolvelabx</span>
          <h1 id="about-title">{page.title}</h1>
          <p>{page.summary}</p>
          <div className="hero-actions">
            <button type="button" className="button about-hero-action" onClick={() => open({ intent: 'contact' })}>Contact the team <ArrowUpRight size={18} aria-hidden="true" /></button>
            <a href="#developers" className="text-link">View our developers <ArrowDown size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <figure className="about-hero-photo">
          <img src={collaboration.src} srcSet={`${collaboration.small} 640w, ${collaboration.src} ${collaboration.width}w`}
            sizes="(min-width: 1400px) 670px, (min-width: 900px) 50vw, calc(100vw - 40px)"
            width={collaboration.width} height={collaboration.height} alt={collaboration.alt} fetchPriority="high" decoding="async" />
          <figcaption>Illustrative image</figcaption>
        </figure>
      </div>
    </section>

    <section className="section container about-team-layout" aria-labelledby="about-team-title">
      <h2 id="about-team-title">The people behind Evolvelabx</h2>
      <section className="about-leadership" aria-labelledby="about-leadership-title">
        <h3 id="about-leadership-title">Meet the owners</h3>
        <ul className="about-owner-list" role="list">
          {owners.map(({ name, initials }) => <li key={name}>
            <span className="about-owner-mark" aria-hidden="true">{initials}</span>
            <div><h4>{name}</h4><p>Owner, Evolvelabx</p></div>
          </li>)}
        </ul>
      </section>

      <section className="about-developers" id="developers" tabIndex={-1} aria-labelledby="about-developers-title">
        <h3 id="about-developers-title">Our development team</h3>
        <p>Our developers build web apps and internal tools, fix existing websites, and connect systems so your team can share data and use AI in its daily work.</p>
        <button type="button" className="button primary" onClick={() => open({ intent: 'hire', interest: 'software' })}>Hire a developer <ArrowUpRight size={18} aria-hidden="true" /></button>
      </section>
    </section>

    <section className="section about-principles" aria-labelledby="about-principles-title">
      <div className="container about-section-grid">
        <div className="about-principles-copy">
          <h2 id="about-principles-title">How we work</h2>
          <p>We build software to make everyday work easier, from taking bookings to keeping records up to date and sharing them across teams.</p>
          <SiteLink to="/projects" className="text-link">See what we build <ArrowUpRight size={17} aria-hidden="true" /></SiteLink>
        </div>
        <ul className="about-principles-list" role="list">
          {principles.map(({ title, text }) => <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>)}
        </ul>
      </div>
    </section>

    <section className="container about-impact" aria-labelledby="about-impact-title">
      <div>
        <h2 id="about-impact-title">Our impact</h2>
        <p>Meet organizations we’ve worked with that help people find opportunities and grow as leaders.</p>
      </div>
      <SiteLink to="/impact" className="button subtle">Explore our impact <ArrowUpRight size={17} aria-hidden="true" /></SiteLink>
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
        </div>
      </div>
    </section>
  </div>;
}
