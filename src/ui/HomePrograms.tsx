import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { programs } from '../programs';
import teamPhoto from '../assets/images/tech-team-studio.webp';
import { ActivitySchedule, isPublishedActivity, type ActivityFeed } from './ActivitySchedule';
import { SiteLink } from './SiteLink';
import './home-programs.css';

export function HomePrograms({ activity }: { activity: ActivityFeed }) {
  const hasDates = activity.status === 'ready' && activity.content.some(item => isPublishedActivity(item, 'program'));
  return <section className="home-activity home-programs" id="home-programs" aria-labelledby="home-programs-title">
    <div className="home-programs-backdrop">
      <img src={teamPhoto} width={1200} height={800} alt="" loading="lazy" />
    </div>
    <div className="container">
      <header className="home-programs-intro">
        <h2 id="home-programs-title">Programs &amp; projects</h2>
        <SiteLink to="/services" className="button"><ArrowRight size={18} aria-hidden="true" /> Explore our programs</SiteLink>
      </header>
      <div className="home-programs-mosaic">
        <img className="home-programs-scene" src={programs[0].image} alt="" width={960} height={540} loading="lazy" />
        {programs.map(program => {
          const photo = program.id === 'applied-ai-lab' || program.id === 'hotel-impact-report';
          return <article className={`home-program-tile${photo ? ' photographic' : ''}`} key={program.id} data-program={program.id}>
            <SiteLink to={program.path} aria-labelledby={`home-title-${program.id}`}>
              {photo && <img src={program.image} alt="" width={960} height={540} loading="lazy" />}
              <div className="home-program-type">{program.type}<ArrowUpRight size={20} aria-hidden="true" /></div>
              <div className="home-program-caption">
                <h3 id={`home-title-${program.id}`}>{program.title}</h3>
                {!photo && <p>{program.summary}</p>}
              </div>
            </SiteLink>
          </article>;
        })}
      </div>
      {hasDates && <div className="home-program-dates"><ActivitySchedule feed={activity} kind="program" preview /></div>}
    </div>
  </section>;
}
