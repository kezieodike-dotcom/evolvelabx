import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronDown, Files, GraduationCap, House, Info, LayoutGrid, HeartHandshake, LogIn, Menu, PanelsTopLeft, X } from 'lucide-react';
import { SiteLink as Link } from './SiteLink';
import { ChristmasAnnouncement } from './ChristmasOffer';
import { Brand } from './Brand';
import { appsPath } from '../../shared/apps.mjs';
import { programs } from '../programs';

export const siteNavigation = [['Home','/'],['Programs','/services'],['Training','/solutions'],['Blog','/blog'],['Resources','/resources'],['Impact','/impact'],['About','/about']] as const;
const destinationIcons = { '/': House, '/services': LayoutGrid, '/solutions': GraduationCap, '/blog': BookOpen, '/resources': Files, '/impact': HeartHandshake, '/about': Info, '/portal': LogIn };
const programLinks = [
  ['All programs', '/services'],
  ['Program updates', '/services#program-updates'],
  ...programs.map(({ path, title }) => [title, path] as const),
] as const;

export function SiteHeader({ path, onConsultation, apps }: { path: string; onConsultation: (intent?: 'contact') => void; apps: { path: string; label: string }[] }) {
  const header = useRef<HTMLElement>(null);
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const main = document.getElementById('main-content');
    const bar = header.current;
    if (!main || !bar) return;

    let hero: Element | null = null;
    let height = -1;
    let observer: IntersectionObserver | undefined;
    const observeHero = () => {
      const target = main.querySelector('#home-hero, .page-hero, [data-page-hero]') ?? main.querySelector('h1');
      const nextHeight = bar.offsetHeight;
      if (target === hero && nextHeight === height) return;
      observer?.disconnect();
      hero = target;
      height = nextHeight;
      main.style.setProperty('--header-height', `${height}px`);
      setPastHero(!!target && target.getBoundingClientRect().bottom <= height);
      if (!target) return;
      observer = new IntersectionObserver(([entry]) => {
        if (entry.target === hero) {
          setPastHero(!entry.isIntersecting && entry.boundingClientRect.bottom <= height);
        }
      }, { rootMargin: `-${height}px 0px 0px` });
      observer.observe(target);
    };
    observeHero();
    const resize = new ResizeObserver(observeHero);
    resize.observe(bar);
    // Published detail pages can replace a loading message after navigation.
    const content = new MutationObserver(observeHero);
    content.observe(main, { childList: true, subtree: true });
    return () => {
      hero = null;
      content.disconnect();
      resize.disconnect();
      observer?.disconnect();
      main.style.removeProperty('--header-height');
    };
  }, [path]);
  const [open,setOpen]=useState(false);
  const [expanded, setExpanded] = useState<'apps' | 'programs' | null>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  const navigation=useRef<HTMLElement>(null);
  const restore=useRef(true);
  function close(restoreFocus=true) { restore.current=restoreFocus;setOpen(false);setExpanded(null); }
  useEffect(()=>{restore.current=false;setOpen(false);setExpanded(null);},[path]);
  useEffect(()=>{
    if(!open)return;
    const previousOverflow=document.body.style.overflow;
    const backgrounds=[...document.querySelectorAll<HTMLElement>('main,.site-footer,.cookie-notice')].map(el=>({el,inert:el.inert}));
    backgrounds.forEach(({el})=>{el.inert=true;});
    document.body.style.overflow='hidden';
    navigation.current?.querySelector<HTMLElement>('.drawer-destination')?.focus({ preventScroll: true });
    function keydown(event:KeyboardEvent) {
      if(event.key==='Escape'){event.preventDefault();close();return;}
      if(event.key!=='Tab')return;
      const elements = [...(navigation.current?.querySelectorAll<HTMLElement>('a,button:not(:disabled)') || [])]
        .filter(element => element.getClientRects().length > 0);
      const index=elements.indexOf(document.activeElement as HTMLElement);
      if(event.shiftKey&&index<=0){event.preventDefault();elements.at(-1)?.focus();}
      else if(!event.shiftKey&&(index===elements.length-1||index<0)){event.preventDefault();elements[0]?.focus();}
    }
    const desktop=window.matchMedia('(min-width:960px)');
    const resize=()=>{if(desktop.matches)close(false);};
    document.addEventListener('keydown',keydown);desktop.addEventListener('change',resize);
    return()=>{
      document.removeEventListener('keydown',keydown);desktop.removeEventListener('change',resize);
      backgrounds.forEach(({el,inert})=>{el.inert=inert;});
      document.body.style.overflow=previousOverflow;
      if(restore.current)toggle.current?.focus({ preventScroll: true });
    };
  },[open]);
  const appLinks = [['All apps', appsPath], ...apps.map(({ path, label }) => [label, path] as const)] as const;
  const links = path === '/' ? siteNavigation.slice(1) : siteNavigation;
  const programsActive = path === '/services' || path.startsWith('/programs/') || path.startsWith('/program-updates/');
  const trainingActive = path === '/solutions' || path.startsWith('/training/') || path.startsWith('/training-sessions/');
  function currentDestination(to: string) {
    if (to === '/solutions') return trainingActive;
    if (to === '/services') return programsActive;
    return path === to;
  }
  function renderGroup(id: 'apps' | 'programs') {
    const isApps = id === 'apps';
    const Icon = isApps ? PanelsTopLeft : LayoutGrid;
    const isExpanded = expanded === id;
    const isActive = isApps ? path === appsPath || path.startsWith(`${appsPath}/`) : programsActive;

    return <>
      <button type="button" className={`nav-destination drawer-destination drawer-disclosure${isActive ? ' active' : ''}`}
        aria-expanded={isExpanded} aria-controls={`drawer-${id}`} onClick={() => setExpanded(isExpanded ? null : id)}>
        <Icon size={20} aria-hidden="true" />
        <span>{isApps ? 'Apps' : 'Programs'}</span>
        <ChevronDown className="drawer-chevron" size={17} aria-hidden="true" />
      </button>
      <ul className="drawer-submenu" id={`drawer-${id}`} hidden={!isExpanded}>
        {(isApps ? appLinks : programLinks).map(([label, to]) =>
          <li key={to}><Link to={to} onClick={() => close(path === to)} aria-current={path === to ? 'page' : undefined}>{label}</Link></li>
        )}
      </ul>
    </>;
  }

  function renderDrawerLink(label: string, to: keyof typeof destinationIcons) {
    const Icon = destinationIcons[to];
    return <Link to={to} className={`nav-destination drawer-destination${path === to ? ' active' : ''}`}
      onClick={() => close(path === to)} aria-current={path === to ? 'page' : undefined}>
      <Icon size={20} aria-hidden="true" />{label}
    </Link>;
  }

  return <header ref={header} className="site-header">
    <ChristmasAnnouncement inert={open} />
    <div className="container header-inner">
      <div className="header-brand" inert={open}><Link to="/" aria-label="Evolvelabx home"><Brand/></Link></div>
      {open&&<button type="button" className="nav-backdrop" aria-label="Close navigation" tabIndex={-1} onClick={()=>close()}/>}
      <nav ref={navigation} id="main-navigation" className={`main-nav${open?' is-open':''}`} aria-label="Main navigation">
        <div className="drawer-header">
          <Link to="/" aria-label="Evolvelabx home" onClick={()=>close(path==='/')}><Brand/></Link>
          <button type="button" className="icon-button drawer-close" onClick={()=>close()} aria-label="Close menu"><X aria-hidden="true"/></button>
        </div>
        {path !== '/' && renderDrawerLink('Home', '/')}
        {renderGroup('apps')}
        {renderGroup('programs')}
        {renderDrawerLink('Training', '/solutions')}
        {renderDrawerLink('Blog', '/blog')}
        {renderDrawerLink('Resources', '/resources')}
        {renderDrawerLink('Impact', '/impact')}
        {renderDrawerLink('About', '/about')}
        {renderDrawerLink('Client portal', '/portal')}
        {links.map(([label, to]) => <Link key={to} to={to}
          className={`nav-destination desktop-destination${currentDestination(to) ? ' active' : ''}`} aria-current={path === to ? 'page' : undefined}>
          {label}
        </Link>)}
        <Link to="/portal" className="nav-destination desktop-destination desktop-portal-link">Client portal</Link>
        <button type="button" className="button primary mobile-consult" onClick={()=>{close(false);toggle.current?.focus({ preventScroll: true });onConsultation();}}>Book a Consultation <ArrowUpRight size={18} aria-hidden="true"/></button>
      </nav>
      {pastHero ? <button type="button" className="button primary header-contact" aria-haspopup="dialog" inert={open} onClick={() => onConsultation('contact')}>
        Contact us <ArrowUpRight size={16} aria-hidden="true" />
      </button> : <button className="button primary header-consult" aria-label="Book a Consultation" onClick={() => onConsultation()}><span className="header-short">Let’s talk</span><span className="header-long">Book a Consultation</span><ArrowUpRight size={18}/></button>}

      <button ref={toggle} type="button" className="menu-toggle icon-button" tabIndex={open?-1:undefined} aria-expanded={open} aria-controls="main-navigation" aria-label="Open menu" onClick={()=>{restore.current=true;setOpen(true);}}><Menu aria-hidden="true"/></button>
    </div>
  </header>;
}
