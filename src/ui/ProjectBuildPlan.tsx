import { ArrowUpRight, Check } from 'lucide-react';
import { projectPlans } from '../../shared/project-plans.mjs';

import type { SchoolModuleId } from './SchoolProjectPreviews';

const schoolFeatures: Record<string, { photo: string; module: SchoolModuleId; action: string }> = {
  'Admissions, registers, and results': { photo: 'admissions', module: 'admissions', action: 'Explore admissions' },
  'Parent accounts and bursary': { photo: 'bursary', module: 'bursary', action: 'Explore the bursary' },
  'School stores and staff access': { photo: 'stores', module: 'school-inventory', action: 'Explore school inventory' },
};

export function ProjectBuildPlan({ projectId, photoCredit, onSchoolPreview }: {
  projectId: string;
  photoCredit?: { by: string; url: string };
  onSchoolPreview?: (id: SchoolModuleId) => void;
}) {
  const plan = projectPlans[projectId];
  const screenshot = `/media/project-previews/${projectId}/workflow.webp`;

  return <section className="section container project-build-plan" aria-labelledby="project-build-plan">
    <div className="section-title project-plan-intro">
      <h2 id="project-build-plan">{plan.heading}</h2>
      <p>{plan.pain}</p>
    </div>
    <ul className="project-plan-systems" role="list" aria-label="What we can build">
      {plan.systems.map(([name, description]) => {
        const feature = onSchoolPreview && schoolFeatures[name];
        return <li key={name} className={feature ? 'school-feature-card' : undefined}>
          {feature && <img className="school-feature-photo" src={`/media/school-features/${feature.photo}.webp`}
            alt="" width={720} height={400} loading="lazy" decoding="async" />}
          <Check size={18} aria-hidden="true" />
          <h3>{name}</h3>
          <p>{description}</p>
          {feature && <a className="school-feature-action" href="#school-module-preview" onClick={() => onSchoolPreview(feature.module)}>
            {feature.action} <ArrowUpRight size={16} aria-hidden="true" />
          </a>}
        </li>;
      })}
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
