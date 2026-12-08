import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { ActivitySchedule, isPublishedActivity, type ActivityFeed } from './ActivitySchedule';
import workshop from '../assets/images/programs/training.webp';
import type { EnquiryOptions } from './Enquiry';

import { kidsCodingPath, trainingPath, trainingTracks } from '../../shared/training.mjs';
import { SiteLink as Link } from './SiteLink';

export function TrainingCards() {
  return <div className="training-topics-grid">
    {trainingTracks.map(track => <article key={track.id} className={`program-card program-tone-${track.tone}`}>
      <Link to={trainingPath(track.id)} aria-labelledby={`track-${track.id}`}>
        <img src={track.image} alt="" width={1200} height={630} loading="lazy" />
        <div className="program-card-body">
          <h3 id={`track-${track.id}`}>{track.title}</h3>
          <p>{track.summary}</p>
          <span className="program-card-action">View training <ArrowUpRight size={17} aria-hidden="true" /></span>
        </div>
      </Link>
    </article>)}
  </div>;
}

export function TrainingPage({ open, activity }: { open: (options?: EnquiryOptions) => void; activity: ActivityFeed }) {
  const hasSessions = activity.content.some(item => isPublishedActivity(item, 'training'));
  return <>
    <section className="page-hero training-hero">
      <div className="container training-hero-inner">
        <div className="training-hero-copy">
          <h1>Training for organizations</h1>
          <p>Evolvelabx designs and delivers practical technology training for teams. Your staff learn with the tools and tasks they use at work.</p>
          <button className="button primary" type="button" onClick={() => open({ interest: 'training' })}>
            Plan your team training <ArrowUpRight aria-hidden="true" />
          </button>
        </div>
        <img src={workshop} width={1200} height={675} alt="A facilitator leading a team workshop beside a whiteboard" fetchPriority="high" />
      </div>
    </section>
    <section className="section container training-topics" aria-labelledby="training-topics-title" id={hasSessions ? undefined : 'training-schedule-title'}>
      <div className="section-title"><h2 id="training-topics-title">Explore team training</h2></div>
      <TrainingCards />
      <p className="kids-training-link"><Link to={kidsCodingPath} className="text-link">
        Explore coding classes for children <ArrowUpRight size={17} aria-hidden="true" />
      </Link></p>
    </section>
    {hasSessions && <section className="section container activity-page" aria-labelledby="training-schedule-title">
      <h2 id="training-schedule-title">Training schedule</h2>
      <ActivitySchedule feed={activity} kind="training" />
    </section>}
    <section className="container training-delivery" aria-labelledby="training-delivery-title">
      <h2 id="training-delivery-title">How we deliver training</h2>
      <dl>
        <div><dt>Scope</dt><dd>We agree learning goals, team roles and the tools to cover with your HR, operations or technology lead.</dd></div>
        <div><dt>Sessions</dt><dd>Choose facilitated workshops or a series of sessions, delivered on-site or live online.</dd></div>
        <div><dt>Takeaways</dt><dd>Staff leave with practice exercises and reference guides they can use back at work.</dd></div>
      </dl>
    </section>
  </>;
}

export function TrainingDetail({ track, open }: { track: typeof trainingTracks[number]; open: (options: EnquiryOptions) => void }) {
  return <article className={`program-tone-${track.tone}`}>
    <header data-page-hero className="section program-detail-hero">
      <div className="container program-detail-layout">
        <div>
          <Link to="/solutions" className="text-link"><ArrowLeft size={16} aria-hidden="true" /> All training</Link>
          <h1 className="training-detail-title">{track.title}</h1>
          <p className="program-lead">{track.summary}</p>
          <button className="button primary" onClick={() => open({ interest: 'training', project: track.title })}>
            Plan this training <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
        <img src={track.image} alt="" width={1200} height={630} />
      </div>
    </header>
    <div className="section container program-detail-layout program-guide">
      <section>
        <h2>What you’ll practise</h2>
        <ol>{track.exercises.map(exercise => <li key={exercise}>{exercise}</li>)}</ol>
        <h3>What you’ll take away</h3><p>{track.takeaway}</p>
      </section>
      <aside>
        <h2>Workshop brief</h2>
        <dl>
          <dt>Who it’s for</dt><dd>{track.audience}</dd>
          <dt>What to bring</dt><dd>{track.prepare}</dd>
          <dt>Delivery</dt><dd>On-site or live online. We agree the session length and tools with your team.</dd>
        </dl>
      </aside>
    </div>
  </article>;
}
