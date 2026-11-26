import { Minus, Plus } from 'lucide-react';
import { programs } from '../programs';

export function ProgramsPage() {
  return <>
    <section className="page-hero programs-hero">
      <div className="container">
        <h1>Programs &amp; projects</h1>
        <p>Founder cohorts, hands-on AI sessions and industry research.</p>
      </div>
    </section>
    <section className="container programs-section" aria-labelledby="programs-lineup">
      <div className="programs-lineup">
        <h2 id="programs-lineup">Sample lineup</h2>
        <p>Illustrative formats and schedules</p>
      </div>
      <div className="programs-grid">
        {programs.map(program => <article key={program.id} className={`program-card program-tone-${program.tone}`}>
          <img src={program.image} alt="" width={960} height={540} loading="lazy" decoding="async" />
          <div className="program-card-body">
            <div className="program-meta"><span>{program.type}</span><span>{program.cadence}</span></div>
            <h3>{program.title}</h3>
            <p>{program.summary}</p>
            <details>
              <summary>
                <span className="program-more">View more</span><span className="program-less">View less</span>
                <Plus className="program-more" size={16} aria-hidden="true" />
                <Minus className="program-less" size={16} aria-hidden="true" />
              </summary>
              <p>{program.detail}</p>
            </details>
          </div>
        </article>)}
      </div>
    </section>
  </>;
}
