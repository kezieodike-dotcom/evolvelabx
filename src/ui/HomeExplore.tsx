import { TrainingCards } from './TrainingPage';
import { trustedBusinessCount } from '../../shared/site-pages.mjs';
import { trainingTracks } from '../../shared/training.mjs';
import { HomePrograms } from './HomePrograms';
import { HomeBlog } from './BlogPage';
import { HomeImpact } from './ImpactPage';
import { HomeResources } from './ResourcesPage';
import { publicBlogPosts, publicProjects, publicResources } from '../siteContent';
import { ArrowUpRight, Plus } from 'lucide-react';
import { ProjectShowcase } from './ProjectShowcase';
import type { EnquiryOptions } from './Enquiry';
import { ActivitySchedule, isPublishedActivity, type ActivityFeed } from './ActivitySchedule';
import { SiteLink as Link } from './SiteLink';

const questions = [
  {
    question: 'Can you fix or add features to my website?',
    answer: 'Yes. We can fix bugs, add features or help you choose tools that work with your site. Tell us what you need, and we’ll review what you have before we suggest a plan.',
  },
  {
    question: 'Can new software work with tools we already use?',
    answer: 'Often, yes. We check how your tools share data and what access they allow. Then we explain what can connect and where you may need a different approach.',
  },
  {
    question: 'Do you train teams online?',
    answer: 'Yes. We run live online workshops and can arrange on-site training. We plan the sessions around the tools your team uses and the work they need to do.',
  },
  {
    question: 'How do we get started?',
    answer: 'Tell us what you want to fix, build or teach your team. We’ll ask a few questions, then discuss what the work would include and how long it might take.',
  },
];

export function HomeExplore({ activity, open }: { activity: ActivityFeed; open: (options?: EnquiryOptions) => void }) {
  const projects = publicProjects(activity.content);
  return <>
    <section className="section home-activity" id="home-training" aria-labelledby="home-training-title">
      <div className="container">
        <div className="section-top">
          <h2 id="home-training-title">Training for your team</h2>
          <Link to="/solutions" className="text-link">Explore team training <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
        <TrainingCards />
        {activity.status === 'ready' && activity.content.some(item => isPublishedActivity(item, 'training')) &&
          <ActivitySchedule feed={activity} kind="training" preview />}
      </div>
    </section>
    <HomePrograms activity={activity} />

    <ProjectShowcase featuredIds={activity.content.find(entry => entry.slug === 'page-home')?.fields?.featured} open={open} projects={projects} />

    <section className="container home-about" id="home-about" aria-labelledby="home-about-title">
      <div className="home-about-copy">
        <h2 id="home-about-title">About Evolvelabx</h2>
        <p>We help businesses in Nigeria and beyond build better websites, fix everyday problems with software, and teach their teams to use new tools.</p>
        <Link to="/about" className="text-link">Get in touch <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </div>
      <ul className="home-about-stats" aria-label="Evolvelabx in numbers" role="list">
        <li><strong>{trustedBusinessCount}</strong> Businesses that trust us</li>
        <li><strong>{projects.length}</strong> Project types</li>
        <li><strong>{trainingTracks.length}</strong> Training tracks</li>
      </ul>
    </section>

    <HomeImpact />
    <HomeBlog posts={publicBlogPosts(activity.content)} />
    <HomeResources resources={publicResources(activity.content)} />

    <section className="section container home-faq" id="faq" aria-labelledby="home-faq-title">
      <h2 id="home-faq-title">Frequently asked questions</h2>
      <div className="faq-items">
        {questions.map(({ question, answer }) => <details name="home-faq" key={question}>
          <summary><span>{question}</span><Plus size={20} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>
  </>;
}
