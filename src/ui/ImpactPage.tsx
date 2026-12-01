import type { Content } from '../content';
import { pageDefinitions } from '../../shared/site-pages.mjs';
import { ArrowUpRight } from 'lucide-react';
import edutu from '../assets/images/clients/edutu.webp';
import top100 from '../assets/images/clients/top100-africa-future-leaders.webp';
import { EditorialImage } from './EditorialImage';
import { images } from '../media';
import { SiteLink } from './SiteLink';
import './editorial.css';

const organizations = [
  {
    name: 'Edutu', image: edutu, width: 120, height: 120,
    description: 'Edutu helps people find scholarships, internships, grants, and fellowships in one place.',
    href: 'https://www.edutu.org/opportunities/', action: 'Explore Edutu opportunities',
  },
  {
    name: 'Top100 Africa Future Leaders', image: top100, width: 384, height: 89,
    description: 'The initiative recognizes student leaders and connects them with programs for leadership and community work.',
    href: 'https://www.top100afl.com/', action: 'Explore Top100 Africa Future Leaders',
  },
];

export function HomeImpact() {
  return <section className="section home-impact" aria-labelledby="home-impact-title">
    <div className="container impact-split">
      <div>
        <h2 id="home-impact-title">Our impact</h2>
        <p>Meet organizations we’ve worked with that help people find opportunities and grow as leaders.</p>
        <SiteLink to="/impact" className="text-link">View more <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>
      </div>
      <EditorialImage src={images.collaboration} sizes="(min-width: 800px) 40vw, calc(100vw - 40px)" />
    </div>
  </section>;
}

export function ImpactPage({ page = pageDefinitions.find(page => page.slug === 'page-impact')! }: { page?: Pick<Content, 'title' | 'summary'> } = {}) {
  return <>
    <section className="page-hero impact-hero"><div className="container impact-split">
      <div>
        <h1>{page.title}</h1>
          <p>{page.summary}</p>
      </div>
      <EditorialImage src={images.collaboration} sizes="(min-width: 800px) 40vw, calc(100vw - 40px)" />
    </div></section>
    <section className="section container" aria-labelledby="impact-organizations">
      <div className="section-top"><h2 id="impact-organizations">Organizations we’ve worked with</h2></div>
      <div className="impact-organizations">
        {organizations.map(({ name, image, width, height, description, href, action }) => <article key={name}>
          <img src={image} alt="" width={width} height={height} loading="lazy" />
          <h3>{name}</h3>
          <p>{description}</p>
          <a className="text-link" href={href}>{action} <ArrowUpRight size={16} aria-hidden="true" /></a>
        </article>)}
      </div>
    </section>
    <section className="section impact-hero"><div className="container">
      <div className="section-title">
        <h2>How we track progress</h2>
        <p>What we can measure depends on the project and the team’s goals.</p>
      </div>
      <dl className="impact-measures">
        <div><dt>Access</dt><dd>Can people find the information, opportunity, or service they need?</dd></div>
        <div><dt>Time</dt><dd>How long does a task take before and after a change?</dd></div>
        <div><dt>Skills</dt><dd>Can people complete a task on their own after training?</dd></div>
      </dl>
      <SiteLink to="/services" className="text-link">Explore our programs <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>
    </div></section>
  </>;
}
