import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { programs } from '../programs';
import { ActivitySchedule, isPublishedActivity, type ActivityFeed } from './ActivitySchedule';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';

type OpenEnquiry = (options: EnquiryOptions) => void;

export function ProgramCards({ prioritizeFirst = false }: { prioritizeFirst?: boolean }) {
  return <div className="programs-grid">
    {programs.map((program, index) => <article key={program.id} id={program.id} tabIndex={-1} className={`program-card program-tone-${program.tone}`}>
      <Link to={program.path} aria-labelledby={`title-${program.id}`}>
        <img src={program.image} alt="" width={960} height={540} loading={prioritizeFirst && index === 0 ? 'eager' : 'lazy'} decoding="async" />
        <div className="program-card-body">
          <span className="program-type">{program.type}</span>
          <h3 id={`title-${program.id}`}>{program.title}</h3>
          <p>{program.summary}</p>
          <span className="program-card-action">View program <ArrowUpRight size={17} aria-hidden="true" /></span>
        </div>
      </Link>
    </article>)}
  </div>;
}

export function ProgramsPage({ activity }: { activity: ActivityFeed }) {
  const hasUpdates = activity.content.some(item => isPublishedActivity(item, 'program'));
  return <>
    <header className="page-hero programs-hero">
      <div className="container">
        <h1>Programs &amp; projects</h1>
        <p>Explore founder cohorts, practical workshops and research projects. Find a program that fits the work you want to do.</p>
      </div>
    </header>
    <section className="container programs-section" id={hasUpdates ? 'program-directory' : 'program-updates'} tabIndex={-1} aria-labelledby="programs-lineup">
      <div className="programs-lineup"><h2 id="programs-lineup">Explore programs</h2></div>
      <ProgramCards prioritizeFirst />
    </section>
    {hasUpdates && <section id="program-updates" tabIndex={-1} className="section container activity-page" aria-labelledby="program-schedule-title">
      <h2 id="program-schedule-title">Program updates</h2>
      <ActivitySchedule feed={activity} kind="program" />
    </section>}
  </>;
}

export function ProgramDetail({ program, open }: { program: typeof programs[number]; open: OpenEnquiry }) {
  return <article className={`program-detail program-tone-${program.tone}`}>
    <header data-page-hero className="section program-detail-hero">
      <div className="container program-detail-layout">
        <div>
          <Link to="/services" className="text-link"><ArrowLeft size={16} /> All programs</Link>
          <p className="program-type">{program.type}</p>
          <h1>{program.title}</h1>
          <p className="program-lead">{program.detail}</p>
          <button className="button primary" onClick={() => open({ intent: 'question', project: program.title })}>Ask about this program <ArrowUpRight size={17} /></button>
        </div>
        <img src={program.image} alt="" width={960} height={540} />
      </div>
    </header>
    <div className="section container program-detail-layout program-guide">
      <section>
        <h2>What to expect</h2>
        <ol>{program.activities.map(step => <li key={step}>{step}</li>)}</ol>
        <h3>Expected outcome</h3><p>{program.outcome}</p>
      </section>
      <aside>
        <h2>Program brief</h2>
        <dl>
          <dt>Who it’s for</dt><dd>{program.audience}</dd>
          <dt>How to prepare</dt><dd>{program.prepare}</dd>
          <dt>Proposed frequency</dt><dd>{program.cadence}</dd>
        </dl>
      </aside>
    </div>
  </article>;
}
