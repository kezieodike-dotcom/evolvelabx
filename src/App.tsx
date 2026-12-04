import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Content, routeKind, services } from './content';
import { ActivityDetail, type ActivityFeed } from './ui/ActivitySchedule';
import { publicApps, publicBlogPosts, publicProjects, publicResources, siteContent } from './siteContent';
import { ProjectShowcase } from './ui/ProjectShowcase';
import { ProjectPage } from './ui/ProjectPage';
import { HomePage } from './ui/HomePage';
import { appsPath } from '../shared/apps.mjs';
import { sitemapPath } from '../shared/sitemap.mjs';
import { AppDetail, AppsPage } from './ui/AppsPage';
import { BlogArticle, BlogPage } from './ui/BlogPage';
import { ResourceDetail, ResourcesPage } from './ui/ResourcesPage';
import { resourcesPath } from '../shared/resources.mjs';
import { ImpactPage } from './ui/ImpactPage';
import { AboutPage } from './ui/AboutPage';
import { programs } from './programs';
import { ProgramsPage, ProgramDetail } from './ui/ProgramsPage';
import { trainingPath, trainingTracks } from '../shared/training.mjs';
import { TrainingPage, TrainingDetail } from './ui/TrainingPage';
import { SoftwareSolutions, softwareSolutionsPath } from './ui/SoftwareSolutions';
import { TechTeamPage } from './ui/TechTeamPage';
import { SiteLink as Link } from './ui/SiteLink';
import { Enquiry, EnquiryOptions, track } from './ui/Enquiry';
const Admin = lazy(()=>import('./ui/Admin'));
const ClientPortal = lazy(()=>import('./ui/portal/ClientPortal'));
import { ChristmasOfferPage } from './ui/ChristmasOffer';
import { SiteHeader } from './ui/SiteHeader';
import { SiteFooter } from './ui/SiteFooter';
import { SitemapPage } from './ui/SitemapPage';
import { ContentDetail as Detail } from './ui/ContentDetail';
import { PageMetadata } from './ui/PageMetadata';
import { christmasOfferPath, isPortalPath, isReferralPath, referralCodeForPath, techTeamPath } from '../shared/metadata.mjs';
const legal:Record<string,{title:string;paragraphs:string[]}>={privacy:{title:'Privacy notice',paragraphs:['Draft notice · pending company and legal review before public launch.','The enquiry form collects your name, business email, company, country, service interest, project summary, optional budget and meeting preference, consent acknowledgement and source campaign. This information is used to evaluate and respond to your request.','Enquiries are stored in the website’s private database and are accessible to authorized administrators. If an organization configures a CRM integration, enquiry details are also delivered to that provider.','Do not include passwords or sensitive personal or financial records in your enquiry. The production operator must confirm its identity, privacy contact, retention period, processors, international transfer arrangements and the process for access, correction and deletion requests before launch.','Optional aggregate analytics are disabled unless you accept them. Analytics events contain page paths, campaign labels and event types; they do not include enquiry form contents. Your choice can be changed in the footer.']},terms:{title:'Terms of use',paragraphs:['Draft terms · pending company and legal review before public launch.','This website introduces Evolvelabx’s proposed services and provides a way to submit an enquiry. A request does not create a service contract or confirm a meeting.','Project scope, fees, delivery milestones, responsibilities, ownership and support arrangements must be agreed in a separate written engagement. Illustrative demonstrations are not evidence of deployed client systems.','The production operator must confirm its legal entity, governing terms and contact details before publishing these terms.']},cookies:{title:'Cookies & analytics',paragraphs:['The site stores your analytics preference locally in your browser. Enquiry form contents and staff access tokens are not stored in browser storage.','Optional analytics are collected only after you choose to accept them. You can decline without affecting navigation or enquiry submission. No advertising tracker is included.']},accessibility:{title:'Accessibility',paragraphs:['We aim to make the website usable with a keyboard, clear labels, visible focus indicators and layouts that adapt to screen size.','Motion respects your device’s reduced-motion preference. Forms provide validation and submission feedback. Meeting preferences include time zones.','WCAG 2.2 AA is a target requiring a completed accessibility audit before launch. If you encounter a barrier, describe it in the contact form so the team can investigate.']}};
export default function App(){
  const [path,setPath]=useState(location.pathname.replace(/\/$/,'')||'/');const [enquiry,setEnquiry]=useState<EnquiryOptions|null>(null);const [feed,setFeed]=useState<ActivityFeed>({content:siteContent,status:'loading'});
  const isAdmin = path === '/admin';
  const isPortal = isPortalPath(path);
  const isReferral = isReferralPath(path);
  const { content } = feed;
  const [analytics,setAnalytics]=useState<string|null>(()=>{try{return localStorage.getItem('evx-analytics');}catch{return null;}});
  const close=useCallback(()=>setEnquiry(null),[]);const open=useCallback((options:EnquiryOptions={})=>{setEnquiry(options);track('consultation_open');},[]);
  useEffect(() => {
    let frame: number | undefined;

    function scrollToHash() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      if (location.hash) {
        frame = requestAnimationFrame(() => {
          const target = document.getElementById(location.hash.slice(1));
          target?.scrollIntoView();
          if (target?.hasAttribute('tabindex')) target.focus({ preventScroll: true });
        });
      }
    }

    function onNavigate() {
      setPath(location.pathname.replace(/\/$/, '') || '/');
      window.scrollTo({ top: 0, behavior: 'instant' });
      scrollToHash();
    }

    scrollToHash();
    window.addEventListener('popstate', onNavigate);
    return () => {
      window.removeEventListener('popstate', onNavigate);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (isAdmin || isPortal) return;
    let request: AbortController | undefined;
    let alive = true;

    async function refresh() {
      if (request || document.hidden) return;
      request = new AbortController();
      try {
        const response = await fetch('/api/content', { signal: request.signal });
        if (!response.ok) throw new Error('Content unavailable');
        const items: Content[] = await response.json();
        const overrides = new Map(items.map(item => [`${item.kind}/${item.slug}`, item]));
        const content = siteContent.flatMap(item => {
          const override = overrides.get(`${item.kind}/${item.slug}`);
          return override?.status === 'archived' ? [] : [{ ...item, ...override }];
        });
        content.push(...items.filter(item => item.status === 'published' && !siteContent.some(base => base.kind === item.kind && base.slug === item.slug)));
        if (alive) setFeed({ content, status: 'ready' });
      } catch {
        if (alive) setFeed(previous => previous.status === 'loading' ? { ...previous, status: 'unavailable' } : previous);
      } finally {
        request = undefined;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      alive = false;
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [isAdmin, isPortal]);
  const serviceOptions=content.filter(item=>item.kind==='service'&&services.some(service=>service.slug===item.slug));
  const [,section,slug,...extra]=path.split('/');const kind=(extra.length===0?Object.entries(routeKind).find(([,route])=>route===section)?.[0]:undefined) as keyof typeof routeKind|undefined;const item=content.find(c=>c.kind===kind&&c.slug===slug);
  useEffect(()=>{if (!isAdmin && !isPortal) track('page_view');document.getElementById('main-content')?.focus({preventScroll:true});},[path, isAdmin, isPortal]);
  function consent(value:string){try{localStorage.setItem('evx-analytics',value);}catch{}setAnalytics(value);if(value==='accepted')track('page_view');}
  if (isAdmin) return <>
    <PageMetadata path={path} found />
    <a className="skip-link" href="#main-content">Skip to content</a>
    <main id="main-content" tabIndex={-1}>
      <Suspense fallback={<p className="container section" role="status">Loading workspace…</p>}><Admin /></Suspense>
    </main>
  </>;
  if (isPortal) return <>
    <PageMetadata path={path} found />
    <a className="skip-link" href="#main-content">Skip to content</a>
    <main id="main-content" tabIndex={-1}>
      <Suspense fallback={<p className="container section" role="status">Loading client portal…</p>}><ClientPortal path={path} /></Suspense>
    </main>
  </>;
  if (isReferral) return <>
    <PageMetadata path={path} found />
    <a className="skip-link" href="#main-content">Skip to content</a>
    <SiteHeader path={path} apps={publicApps(content)} onConsultation={intent => open({ intent, referralCode: referralCodeForPath(path) })} />
    <main id="main-content" tabIndex={-1}>
      <section className="container section legal-page">
        <h1>Tell us what your business needs.</h1>
        <p>Evolvelabx builds software for businesses and provides managed IT support. Tell us about your project or the systems your team needs help with.</p>
        <button type="button" className="button primary" onClick={() => open({ referralCode: referralCodeForPath(path) })}>
          Send an enquiry <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>
    </main>
    {enquiry && <Enquiry options={enquiry} onClose={close} serviceOptions={serviceOptions} />}
  </>;
  const projects = publicProjects(content);
  const apps = publicApps(content);
  const appDetail = apps.find(app => app.path === path);
  const appMetadata = appDetail && content.find(entry => entry.kind === 'app' && entry.slug === `app-${appDetail.id}`);
  const project = projects.find(entry => entry.path === path);
  const projectMetadata = project && content.find(entry => entry.kind === 'project' && entry.slug === `project-${project.id}`);
  const posts = publicBlogPosts(content);
  const program = programs.find(entry => entry.path === path);
  const trainingTrack = trainingTracks.find(entry => trainingPath(entry.id) === path);
  const activityKind = { 'program-updates': 'program', 'training-sessions': 'training' }[section];
  const isActivityDetail = !!activityKind && !!slug && !extra.length;
  const update = isActivityDetail ? content.find(entry => entry.kind === activityKind && entry.slug === slug && entry.status === 'published') : undefined;
  const isArticlePath = section === 'blog' && !!slug && extra.length === 0;
  const blogPost = isArticlePath ? posts.find(entry => entry.slug === slug) : undefined;
  const resources = publicResources(content);
  const isResourceDetail = section === 'resources' && !!slug && extra.length === 0;
  const resource = isResourceDetail ? resources.find(entry => entry.slug === slug) : undefined;
  const loadingPublication = ((isActivityDetail && !update) || (isArticlePath && !blogPost) || (isResourceDetail && !resource)) && feed.status === 'loading';
  return <>{!loadingPublication && <PageMetadata path={path} item={update || blogPost || resource || appMetadata || projectMetadata || item} found={path===christmasOfferPath||!!trainingTrack||!!program||!!update||!!blogPost||!!resource||!!appDetail||path===resourcesPath||path==='/impact'||!!project||path==='/projects'||path===appsPath||path==='/blog'||path===softwareSolutionsPath||path===techTeamPath||path===sitemapPath||path==='/'||path==='/about'||!!(kind&&(!slug||item))||!!(legal[section]&&!slug&&extra.length===0)}/>}<a className="skip-link" href="#main-content">Skip to content</a><SiteHeader path={path} apps={apps} onConsultation={intent=>open({ intent })}/>
    <main id="main-content" tabIndex={-1}>{path==='/'?<HomePage open={open} activity={feed}/>:path===christmasOfferPath?<ChristmasOfferPage apps={apps} onEnquiry={()=>open({ intent: 'proposal' })}/>:path===sitemapPath?<SitemapPage content={content}/>:path==='/projects'?<ProjectShowcase open={open} projects={projects} catalog/>:project?<ProjectPage project={project} relatedProjects={projects} posts={posts} open={open}/>:path===appsPath?<AppsPage open={open} apps={apps}/>:appDetail?<AppDetail open={open} app={appDetail}/>:path==='/blog'?<BlogPage posts={posts}/>:blogPost?<BlogArticle post={blogPost} posts={posts}/>:path===resourcesPath?<ResourcesPage resources={resources}/>:resource?<ResourceDetail resource={resource}/>:loadingPublication?<p className="section container" role="status">{isActivityDetail ? 'Loading details…' : isResourceDetail ? 'Loading resource…' : 'Loading article…'}</p>:path==='/impact'?<ImpactPage page={content.find(entry=>entry.slug==='page-impact')}/>:path===softwareSolutionsPath?<SoftwareSolutions open={open} projects={projects}/>:path===techTeamPath?<TechTeamPage open={open} resources={resources}/>:program?<ProgramDetail program={program} open={open}/>:trainingTrack?<TrainingDetail track={trainingTrack} open={open}/>:update?<ActivityDetail item={update}/>:path==='/services'?<ProgramsPage activity={feed}/>:path==='/solutions'?<TrainingPage open={open} activity={feed}/>:kind&&slug&&item?<Detail item={item} content={content} open={open}/>:path==='/about'?<AboutPage page={content.find(entry=>entry.slug==='page-about')} open={open}/>:legal[section]&&!slug?<article className="container legal-page"><span className="eyebrow">EVOLVELABX / POLICIES</span><h1>{legal[section].title}</h1>{legal[section].paragraphs.map(p=><p key={p}>{p}</p>)}<Link to="/about" className="text-link">Contact the team <ArrowRight size={16}/></Link></article>:<section className="container empty-state section"><span className="eyebrow">404 / A DIFFERENT DIRECTION</span><h1>Let’s get you back on track.</h1><p>This page couldn’t be found.</p><Link to="/" className="button primary">Back to home <ArrowRight size={18}/></Link></section>}</main>
    <SiteFooter content={content} policies={Object.entries(legal)}
      onConsultation={() => open()} onCookieSettings={() => setAnalytics(null)} />
    {enquiry && <Enquiry options={enquiry} onClose={close} serviceOptions={serviceOptions}/>}{analytics===null && <div className="cookie-notice" role="region" aria-label="Analytics preference"><div><strong>A little insight, with your permission.</strong><p>Allow optional aggregate analytics to help us improve the site. <Link to="/cookies">Learn more</Link></p></div><div><button className="button subtle" onClick={()=>consent('declined')}>Decline</button><button className="button primary" onClick={()=>consent('accepted')}>Accept analytics</button></div></div>}
  </>;
}


