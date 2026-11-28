import { ArrowUpRight, MonitorCog, Sparkles, Waypoints } from 'lucide-react';
import { ActivitySchedule, type ActivityFeed } from './ActivitySchedule';
import workshop from '../assets/images/programs/training.webp';
import type { EnquiryOptions } from './Enquiry';

const tracks = [
  {
    title: 'AI for everyday work',
    text: 'Practice using AI for writing, research and routine tasks. Learn when to verify outputs and how to protect sensitive information.',
    Icon: Sparkles,
    tone: 'lavender',
  },
  {
    title: 'Digital productivity',
    text: 'Help staff work more confidently with spreadsheets, shared documents and collaboration tools using exercises based on their roles.',
    Icon: MonitorCog,
    tone: 'mint',
  },
  {
    title: 'Systems onboarding',
    text: 'Give staff guided practice with a new CRM, internal platform or workflow before they start using it in their day-to-day work.',
    Icon: Waypoints,
    tone: 'blue',
  },
];

export function TrainingPage({ open, activity }: { open: (options?: EnquiryOptions) => void; activity: ActivityFeed }) {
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
    <section className="section container activity-page" aria-labelledby="training-schedule-title">
      <h2 id="training-schedule-title">Training schedule</h2>
      <ActivitySchedule feed={activity} kind="training" />
    </section>
    <section className="section container training-topics" aria-labelledby="training-topics-title">
      <div className="section-title">
        <h2 id="training-topics-title">What your team can learn</h2>
      </div>
      <div className="training-topics-grid">
        {tracks.map(({ title, text, Icon, tone }) => <article key={title} className={`training-topic program-tone-${tone}`}>
          <span className="training-topic-icon"><Icon size={23} strokeWidth={1.7} aria-hidden="true" /></span>
          <h3>{title}</h3>
          <p>{text}</p>
        </article>)}
      </div>
    </section>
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
