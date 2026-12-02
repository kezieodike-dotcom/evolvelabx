import { ArrowUpRight, Check } from 'lucide-react';
import { projectPlans } from '../../shared/project-plans.mjs';

export function ProjectBuildPlan({ projectId, photoCredit }: { projectId: string; photoCredit?: { by: string; url: string } }) {
  const plan = projectPlans[projectId];
  const screenshot = `/media/project-previews/${projectId}/workflow.webp`;

  return <section className="section container project-build-plan" aria-labelledby="project-build-plan">
    <div className="section-title project-plan-intro">
      <h2 id="project-build-plan">{plan.heading}</h2>
      <p>{plan.pain}</p>
    </div>
    <ul className="project-plan-systems" role="list" aria-label="What we can build">
      {plan.systems.map(([name, description]) => <li key={name}>
        <Check size={18} aria-hidden="true" />
        <h3>{name}</h3>
        <p>{description}</p>
      </li>)}
    </ul>
    <div className="project-plan-workflow">
      <figure className="project-preview project-plan-screen">
        <a href={screenshot} target="_blank" rel="noreferrer" aria-label={`Open ${plan.screen.title.toLowerCase()} preview in a new tab`}>
          <img src={screenshot} width={960} height={560} alt={`Concept screen showing ${plan.screen.title.toLowerCase()} with sample data`} loading="lazy" decoding="async" />
          <span className="project-preview-expand"><ArrowUpRight size={18} aria-hidden="true" /></span>
        </a>
        <figcaption><h3>{plan.screen.title}</h3><p>Design concept with sample data</p></figcaption>
      </figure>
      <div className="project-plan-pilot">
        <h3>What we’d test with your team</h3>
        <p>{plan.pilot}</p>
        <h3>What we’d measure</h3>
        <p>{plan.measure}</p>
      </div>
    </div>
    {photoCredit && <p className="project-photo-credit">
      <a href={photoCredit.url} target="_blank" rel="noreferrer">
        {photoCredit.by === 'Unsplash' ? 'Hero photo from Unsplash' : `Hero photo by ${photoCredit.by} on Unsplash`}
      </a>
    </p>}
  </section>;
}
