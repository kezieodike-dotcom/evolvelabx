import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Globe2 } from 'lucide-react';
import { allContent, Content, routeKind, services } from './content';
import { HomePage } from './ui/HomePage';
import { AboutPage } from './ui/AboutPage';
import { ProgramsPage } from './ui/ProgramsPage';
import { TrainingPage } from './ui/TrainingPage';
import { SoftwareSolutions, softwareSolutionsPath } from './ui/SoftwareSolutions';
import { SiteLink as Link } from './ui/SiteLink';
import { Enquiry, EnquiryOptions, track } from './ui/Enquiry';
const Admin = lazy(()=>import('./ui/Admin'));
import { Brand, SiteHeader, siteNavigation as nav } from './ui/SiteHeader';
import { ContentDetail as Detail } from './ui/ContentDetail';
import { PageMetadata } from './ui/PageMetadata';
const legal:Record<string,{title:string;paragraphs:string[]}>={privacy:{title:'Privacy notice',paragraphs:['Draft notice · pending company and legal review before public launch.','The enquiry form collects your name, business email, company, country, service interest, project summary, optional budget and meeting preference, consent acknowledgement and source campaign. This information is used to evaluate and respond to your request.','Enquiries are stored in the website’s private database and are accessible to authorized administrators. If an organization configures a CRM integration, enquiry details are also delivered to that provider.','Do not include passwords or sensitive personal or financial records in your enquiry. The production operator must confirm its identity, privacy contact, retention period, processors, international transfer arrangements and the process for access, correction and deletion requests before launch.','Optional aggregate analytics are disabled unless you accept them. Analytics events contain page paths, campaign labels and event types; they do not include enquiry form contents. Your choice can be changed in the footer.']},terms:{title:'Terms of use',paragraphs:['Draft terms · pending company and legal review before public launch.','This website introduces Evolvelabx’s proposed services and provides a way to submit an enquiry. A request does not create a service contract or confirm a meeting.','Project scope, fees, delivery milestones, responsibilities, ownership and support arrangements must be agreed in a separate written engagement. Illustrative demonstrations are not evidence of deployed client systems.','The production operator must confirm its legal entity, governing terms and contact details before publishing these terms.']},cookies:{title:'Cookies & analytics',paragraphs:['The site stores your analytics preference locally in your browser. Enquiry form contents and staff access tokens are not stored in browser storage.','Optional analytics are collected only after you choose to accept them. You can decline without affecting navigation or enquiry submission. No advertising tracker is included.']},accessibility:{title:'Accessibility',paragraphs:['We aim to make the website usable with a keyboard, clear labels, visible focus indicators and layouts that adapt to screen size.','Motion respects your device’s reduced-motion preference. Forms provide validation and submission feedback. Meeting preferences include time zones.','WCAG 2.2 AA is a target requiring a completed accessibility audit before launch. If you encounter a barrier, describe it in the contact form so the team can investigate.']}};
export default function App(){
  const [path,setPath]=useState(location.pathname.replace(/\/$/,'')||'/');const [enquiry,setEnquiry]=useState<EnquiryOptions|null>(null);const [content,setContent]=useState(allContent);
  const [analytics,setAnalytics]=useState<string|null>(()=>{try{return localStorage.getItem('evx-analytics');}catch{return null;}});
  const close=useCallback(()=>setEnquiry(null),[]);const open=useCallback((options:EnquiryOptions={})=>{setEnquiry(options);track('consultation_open');},[]);
  useEffect(()=>{const listener=()=>{setPath(location.pathname.replace(/\/$/,'')||'/');window.scrollTo({top:0,behavior:'instant'});if(location.hash)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());};window.addEventListener('popstate',listener);return()=>window.removeEventListener('popstate',listener);},[]);
  useEffect(()=>{let alive=true;fetch('/api/content').then(r=>{if(!r.ok)throw new Error();return r.json();}).then((items:Content[])=>{if(alive)setContent([...allContent.filter(c=>!items.some(i=>i.kind===c.kind&&i.slug===c.slug)),...items.filter(i=>i.status==='published').map(i=>({...allContent.find(c=>c.kind===i.kind&&c.slug===i.slug),...i}))]);}).catch(()=>{});return()=>{alive=false;};},[]);
  const serviceOptions=content.filter(item=>item.kind==='service'&&services.some(service=>service.slug===item.slug));
  const [,section,slug,...extra]=path.split('/');const kind=(extra.length===0?Object.entries(routeKind).find(([,route])=>route===section)?.[0]:undefined) as keyof typeof routeKind|undefined;const item=content.find(c=>c.kind===kind&&c.slug===slug);
  useEffect(()=>{track('page_view');document.getElementById('main-content')?.focus({preventScroll:true});},[path]);
  function consent(value:string){try{localStorage.setItem('evx-analytics',value);}catch{}setAnalytics(value);if(value==='accepted')track('page_view');}
  return <><PageMetadata path={path} item={item} found={path===softwareSolutionsPath||path==='/'||path==='/admin'||path==='/about'||!!(kind&&(!slug||item))||!!(legal[section]&&!slug&&extra.length===0)}/><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader path={path} onConsultation={()=>open()}/>
    <main id="main-content" tabIndex={-1}>{path==='/'?<HomePage open={open} content={content}/>:path===softwareSolutionsPath?<SoftwareSolutions open={open}/>:path==='/services'?<ProgramsPage/>:path==='/solutions'?<TrainingPage open={open}/>:path==='/admin'?<Suspense fallback={<p className="container section">Loading workspace…</p>}><Admin/></Suspense>:kind&&slug&&item?<Detail item={item} content={content} open={open}/>:path==='/about'?<AboutPage open={open} serviceOptions={serviceOptions}/>:legal[section]&&!slug?<article className="container legal-page"><span className="eyebrow">EVOLVELABX / POLICIES</span><h1>{legal[section].title}</h1>{legal[section].paragraphs.map(p=><p key={p}>{p}</p>)}<Link to="/about" className="text-link">Contact the team <ArrowRight size={16}/></Link></article>:<section className="container empty-state section"><span className="eyebrow">404 / A DIFFERENT DIRECTION</span><h1>Let’s get you back on track.</h1><p>This page couldn’t be found.</p><Link to="/" className="button primary">Back to home <ArrowRight size={18}/></Link></section>}</main>
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-identity">
            <Link to="/"><Brand/></Link>
            <span className="footer-region"><Globe2 size={15} aria-hidden="true"/>Nigeria &amp; international</span>
          </div>
          <div className="footer-actions">
            <a href="/company-profile.html" download="Evolvelabx-capabilities.html" className="text-link">Download capabilities <ArrowUpRight size={14} aria-hidden="true"/></a>
            <button type="button" onClick={()=>open()} className="text-link footer-contact">Let’s talk <ArrowUpRight size={14} aria-hidden="true"/></button>
          </div>
        </div>
        <div className="footer-links">
          <h2 className="footer-heading">Explore</h2>
          {nav.slice(1).map(([label,to])=><Link key={to} to={to}>{label}</Link>)}
        </div>
        <div className="footer-links">
          <h2 className="footer-heading">What we do</h2>
          {content.filter(item=>item.kind==='service').map(service=><Link key={service.slug} to={`/services/${service.slug}`}>{service.title}</Link>)}
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} EVOLVELABX</span>
        <div>{Object.entries(legal).map(([key,v])=><Link key={key} to={`/${key}`}>{key==='cookies'?'Cookies':v.title}</Link>)}<button type="button" onClick={()=>setAnalytics(null)}>Cookie settings</button></div>
      </div>
    </footer>
    {enquiry && <Enquiry options={enquiry} onClose={close} serviceOptions={serviceOptions}/>}{analytics===null && <div className="cookie-notice" role="region" aria-label="Analytics preference"><div><strong>A little insight, with your permission.</strong><p>Allow optional aggregate analytics to help us improve the site. <Link to="/cookies">Learn more</Link></p></div><div><button className="button subtle" onClick={()=>consent('declined')}>Decline</button><button className="button primary" onClick={()=>consent('accepted')}>Accept analytics</button></div></div>}
  </>;
}


