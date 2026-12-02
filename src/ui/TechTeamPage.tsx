import { ArrowRight, ArrowUpRight, Cable, ChevronDown, Cloud, DatabaseBackup, LifeBuoy, PanelsTopLeft, ShieldCheck } from 'lucide-react';
import { resourcesPath } from '../../shared/resources.mjs';
import portalPreview from '../assets/images/tech-team-portal.webp';
import studioPhoto from '../assets/images/tech-team-studio.webp';
import workflowIllustration from '../assets/images/tech-team-workflow.svg';
import type { Content } from '../content';
import type { EnquiryOptions } from './Enquiry';
import { ResourceCards } from './ResourcesPage';
import { SiteLink } from './SiteLink';
import { useSoftwareOnboardingAvailable } from './SoftwareProjectEntry';
import './tech-team-page.css';

const capabilities = [
  {
    icon: PanelsTopLeft,
    tone: 'mint',
    title: 'Websites and apps',
    description: 'Give customers a place to book, buy or get help.',
  },
  {
    icon: Cable,
    tone: 'blue',
    title: 'Connected business tools',
    description: 'Connect payments, stock and customer records.',
  },
  {
    icon: Cloud,
    tone: 'lavender',
    title: 'Hosting and domains',
    description: 'Set up your domain and keep your site online.',
  },
  {
    icon: ShieldCheck,
    tone: 'peach',
    title: 'Staff access',
    description: 'Give each team member access to the tools they need.',
  },
  {
    icon: DatabaseBackup,
    tone: 'teal',
    title: 'Backups and recovery',
    description: 'Back up important data and plan how to restore it.',
  },
  {
    icon: LifeBuoy,
    tone: 'yellow',
    title: 'Maintenance and support',
    description: 'Monitor systems, apply updates and fix issues.',
  },
];

const stages = [
  {
    title: 'Plan what comes first',
    description: 'Review your tools and choose what to launch, fix or connect.',
  },
  {
    title: 'Build and test',
    description: 'Try a working version with your team before launch.',
  },
  {
    title: 'Support and improve',
    description: 'Agree what we’ll maintain and how to get help.',
  },
];

const workflowSteps = ['Customer pays', 'Stock count updates', 'Your team gets an alert'];

const questions = [
  {
    question: 'Can you work with the tools we already use?',
    answer: 'Yes. We review how your tools share data and what access they allow, then explain what we can connect and what may need to change.',
  },
  {
    question: 'What happens after launch?',
    answer: 'We agree who handles updates, backups and support. If we’re looking after a system, your team can use the client portal to send requests and follow replies.',
  },
  {
    question: 'Do I need a full project brief?',
    answer: 'A short note is enough to start. Tell us who will use the software and what they need to be able to do.',
  },
];

const featuredResourceSlugs = ['software-project-brief', 'website-launch-checklist', 'founder-startup-checklist'];

export function TechTeamPage({ open, resources }: { open: (options?: EnquiryOptions) => void; resources: Content[] }) {
  const canCreateAccount = useSoftwareOnboardingAvailable('softwarePublicEntry');
  const startPath = canCreateAccount ? '/portal/start' : '/portal';
  const discuss = () => open({ intent: 'proposal', interest: 'software', context: 'tech-team' });
  const featuredResources = featuredResourceSlugs.flatMap(slug => {
    const resource = resources.find(item => item.slug === slug);
    return resource ? [resource] : [];
  });

  return <>
    <section className="page-hero tech-team-hero" aria-labelledby="tech-team-title">
      <div className="container tech-team-hero-grid">
        <div className="tech-team-hero-copy">
          <h1 id="tech-team-title">Your tech team, <span>from first build to daily support.</span></h1>
          <p>We build your website or app and keep the systems behind it running.</p>
          <div className="tech-team-actions">
            <SiteLink to={startPath} className="button primary">
              Get started <ArrowUpRight size={18} aria-hidden="true" />
            </SiteLink>
            <button type="button" className="button subtle" aria-haspopup="dialog" onClick={discuss}>
              Talk to our tech team <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <figure className="tech-team-portal-preview">
          <img src={portalPreview} width={1000} height={610} alt="Sample Evolve workspace with project progress and support requests." />
          <figcaption>Client portal preview</figcaption>
        </figure>
      </div>
    </section>

    <section className="section tech-team-process" aria-labelledby="tech-team-process-title">
      <div className="container tech-team-process-grid">
        <div className="tech-team-process-copy">
          <h2 id="tech-team-process-title">How we work with you</h2>
          <ol className="tech-team-stages" role="list">
            {stages.map(({ title, description }, index) => <li key={title}>
              <span className="tech-team-stage-number" aria-hidden="true">{index + 1}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </li>)}
          </ol>
        </div>
        <figure className="tech-team-process-media">
          <img className="tech-team-process-photo" src={studioPhoto} width={1152} height={768} loading="lazy" decoding="async"
            alt="Three colleagues working at a laptop, with the Evolve logo printed on their shirts." />
          <figcaption>Illustrative team image</figcaption>
        </figure>
      </div>
    </section>

    <section className="section container tech-team-services" aria-labelledby="tech-team-capabilities-title">
      <h2 id="tech-team-capabilities-title">What we build and manage</h2>
      <ul className="tech-team-capabilities" role="list">
        {capabilities.map(({ icon: Icon, tone, title, description }) => <li key={title} data-tone={tone}>
          <span className="tech-team-icon" aria-hidden="true"><Icon size={22} /></span>
          <div><h3>{title}</h3><p>{description}</p></div>
        </li>)}
      </ul>
    </section>

    <section className="container tech-team-connections" aria-labelledby="tech-team-connections-title">
      <div>
        <h2 id="tech-team-connections-title">Connect the tools you already use</h2>
        <p>Link payments, inventory and alerts so your team enters each update once.</p>
        <SiteLink to="/services/automation" className="text-link">
          Explore workflow automation <ArrowRight size={17} aria-hidden="true" />
        </SiteLink>
      </div>
      <div className="tech-team-workflow">
        <h3>Example workflow</h3>
        <img src={workflowIllustration} alt="" width={360} height={112} />
        <ol role="list">
          {workflowSteps.map(step => <li key={step}>{step}</li>)}
        </ol>
      </div>
    </section>

    <section className="section container tech-team-faq" aria-labelledby="tech-team-faq-title">
      <h2 id="tech-team-faq-title">Common questions</h2>
      <div className="tech-team-questions">
        {questions.map(({ question, answer }) => <details key={question} name="tech-team-faq">
          <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>

    {featuredResources.length > 0 && <section className="section tech-team-resources" aria-labelledby="tech-team-resources-title">
      <div className="container">
        <div className="resource-section-top">
          <h2 id="tech-team-resources-title">Plan your project</h2>
          <SiteLink to={resourcesPath} className="text-link">View all resources <ArrowRight size={17} aria-hidden="true" /></SiteLink>
        </div>
        <ResourceCards resources={featuredResources} rail />
      </div>
    </section>}

    <section className="container tech-team-cta" aria-labelledby="tech-team-cta-title">
      <h2 id="tech-team-cta-title">Ready to plan your project?</h2>
      <div className="tech-team-actions">
        <SiteLink to={startPath} className="button primary">
          Get started <ArrowUpRight size={18} aria-hidden="true" />
        </SiteLink>
        <button type="button" className="button subtle" aria-haspopup="dialog" onClick={discuss}>
          Talk to our tech team <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  </>;
}
