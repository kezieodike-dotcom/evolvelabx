import { useState } from 'react';
import { ArrowUpRight, Download, Plus, Quote } from 'lucide-react';
import { projectContact, projectPlans } from '../../shared/project-plans.mjs';
import { hotelDepartmentPreviews, projects } from '../../shared/projects.mjs';
import type { Content } from '../content';
import { projectClientReview, projectQuestions, projectResources } from '../projectPageContent';
import { projectHeroClips, projectHeroScenes, projectPhotos } from '../projectVisuals';
import { BlogCards } from './BlogPage';
import { HeroVideoBackground } from './HeroVideoBackground';
import type { EnquiryOptions } from './Enquiry';
import { OrganizationProjectGrowth } from './OrganizationProjectGrowth';
import { ProjectBuildPlan } from './ProjectBuildPlan';
import { SchoolProjectPreviews, type SchoolModuleId } from './SchoolProjectPreviews';
import { SiteLink } from './SiteLink';
import './projects.css';

type Project = typeof projects[number] & { fields?: { screenshots?: string[]; caseStudy?: string } };
function projectPreview(project: Project, kind: string, index: number) {
  return project.fields?.screenshots?.[index] || `/media/project-previews/${project.id}/${kind}.webp`;
}

export function ProjectPage({ project, open, relatedProjects, posts }: { project: Project; relatedProjects: Project[]; posts: Content[]; open: (options?: EnquiryOptions) => void }) {
  const photo = projectPhotos[project.id];
  const scene = projectHeroScenes[project.id] ?? 'business';
  const plan = projectPlans[project.id];
  const catalogProject = projects.find(item => item.id === project.id);
  const pitch = project.summary === catalogProject?.summary ? plan.pitch : project.summary;
  const proposal = `/proposals/${project.id}-proposal.pdf`;
  const [schoolModule, setSchoolModule] = useState<SchoolModuleId>('parent-portal');
  const isSchool = project.id === 'school';
  const isOrganization = project.id === 'organization';
  const showBuiltInGallery = project.id === 'hotel';
  const showImageGallery = showBuiltInGallery || project.fields?.screenshots?.some(Boolean);
  const previews = [
    { id: 'website', title: 'Customer website', description: project.website },
    { id: 'workspace', title: 'Staff workspace', description: project.workspace },
    { id: 'connections', title: 'Connected tools', description: project.connections },
    ...(project.id === 'hotel' ? hotelDepartmentPreviews : []),
  ];
  const related = relatedProjects.filter(item => item.group === project.group && item.id !== project.id);
  const review = projectClientReview(project.id);
  const resources = projectResources(project.path, project.group, posts);
  const questions = projectQuestions(project.id, project.workspace);
  const requestBuild = () => open({ intent: 'proposal', interest: 'software', project: project.title });

  return <div className="project-page">
    <section className="page-hero software-hero project-hero" data-hero-scene={scene} aria-labelledby="project-title">
      <HeroVideoBackground key={project.id} src={projectHeroClips[scene]} poster={photo.src} posterClassName="project-hero-photo" />
      <div className="container">
        <div className="project-hero-copy">
          <h1 id="project-title">{project.title}</h1>
          <p>{pitch}</p>
          <div className="hero-actions project-hero-actions">
            <button type="button" className="button primary" onClick={requestBuild}>
              {isOrganization ? 'Plan your growth project' : 'Discuss this project'} <ArrowUpRight size={18} aria-hidden="true" />
            </button>
            <a href={proposal} download className="button subtle">Download PDF proposal <Download size={17} aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </section>

    <ProjectBuildPlan projectId={project.id} photoCredit={photo.credit} onSchoolPreview={isSchool ? setSchoolModule : undefined} />

    {(isSchool || isOrganization || showImageGallery) && <section className="section container project-preview-section project-extra-previews" aria-labelledby="project-previews">
      <div className="section-top">
        <div className="section-title">
          <h2 id="project-previews">{isOrganization ? 'What we can build for your business' : isSchool ? 'How your school could run' : 'See what it could look like'}</h2>
          {!isOrganization && <p>{isSchool ? 'Explore sample screens for parents, teachers, and the school office.' : 'Sample screens for your customers and staff.'}</p>}
        </div>
      </div>
      {isSchool && <SchoolProjectPreviews selectedId={schoolModule} onSelect={setSchoolModule} />}
      {isOrganization && <OrganizationProjectGrowth />}
      {showImageGallery && <div className="project-preview-grid" key={project.id}>
        {previews.map(({ id, title, description }, index) => {
          if (!showBuiltInGallery && !project.fields?.screenshots?.[index]) return null;
          const src = projectPreview(project, id, index);
          return <figure className="project-preview" key={id}>
            <a href={src} target="_blank" rel="noreferrer" aria-label={`Open ${title.toLowerCase()} preview in a new tab`}>
              <img src={src} width={960} height={560} alt={`${title} concept for ${project.title}`} loading="lazy" decoding="async" />
              <span className="project-preview-expand"><ArrowUpRight size={18} aria-hidden="true" /></span>
            </a>
            <figcaption><h3>{title}</h3><p>{description}</p></figcaption>
          </figure>;
        })}
      </div>}
    </section>}

    {project.fields?.caseStudy && <section className="container section"><h2>Case study</h2>{project.fields.caseStudy.split(/\n+/).map((line,index) => <p key={index}>{line}</p>)}</section>}
    <section className="container" aria-labelledby="project-client-review">
      <figure className="project-review">
        <div className="project-review-heading">
          <Quote size={28} aria-hidden="true" />
          <div>
            <h2 className="eyebrow" id="project-client-review">Client review</h2>
            <p className="project-review-note">Fictional review and portrait</p>
          </div>
        </div>
        <blockquote>“{review.text}”</blockquote>
        <figcaption className="project-review-author">
          <img src={review.portrait} alt="" width={144} height={144} loading="lazy" decoding="async" />
          <div><strong>{review.name}</strong><p>{review.role}</p></div>
        </figcaption>
      </figure>
    </section>

    {resources.length > 0 && <section className="section container project-resources" aria-labelledby="project-resources">
      <div className="section-top">
        <h2 id="project-resources">Guides to plan your build</h2>
        <SiteLink to="/blog" className="text-link">View all articles <ArrowUpRight size={17} aria-hidden="true" /></SiteLink>
      </div>
      <BlogCards key={project.id} posts={resources} scroll />
    </section>}

    <section className="section container project-faq" aria-labelledby="project-faq">
      <div className="project-faq-panel">
        <div>
          <h2 id="project-faq">Frequently asked questions</h2>
          <button type="button" className="text-link" onClick={() => open({ intent: 'question', interest: 'software', project: project.title })}>
            Ask us a question <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="faq-items" key={project.id}>
          {questions.map(({ question, answer }) => <details name="project-faq" key={question}>
            <summary><span>{question}</span><Plus size={19} aria-hidden="true" /></summary>
            <p>{answer}</p>
          </details>)}
        </div>
      </div>
    </section>

    <section className="project-launch" aria-labelledby="project-launch">
      <div className="container project-launch-inner">
        <div>
          <h2 id="project-launch">From the first brief to launch</h2>
          <p>{plan.prepare} We’ll use the consultation to agree what to build first, what needs to connect, and how your team will take it over.</p>
          {!isSchool && <div className="project-launch-contact">
            <a href={`mailto:${projectContact.email}`}>{projectContact.email}</a>
            <a href={`tel:${projectContact.phone}`}>{projectContact.phone}</a>
          </div>}
        </div>
        <button type="button" className="button primary" onClick={requestBuild}>
          Request a consultation <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>

    {related.length > 0 && <section className="section container" aria-labelledby="related-projects">
      <h2 id="related-projects">Related project types</h2>
      <ul className="project-related" role="list" key={project.id}>
        {related.map(item => <li key={item.id}>
          <SiteLink to={item.path} className="project-related-card" aria-labelledby={`related-${item.id}`}>
            <img src={projectPreview(item, 'website', 0)} alt="" width={960} height={560} loading="lazy" decoding="async" />
            <div className="project-related-copy">
              <h3 id={`related-${item.id}`}>{item.title}</h3>
              <p>{item.summary}</p>
              <span className="project-related-arrow"><ArrowUpRight size={17} aria-hidden="true" /></span>
            </div>
          </SiteLink>
        </li>)}
      </ul>
    </section>}
  </div>;
}
