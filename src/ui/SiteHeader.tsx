import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, GraduationCap, House, Info, LayoutGrid, Menu, X } from 'lucide-react';
import { SiteLink as Link } from './SiteLink';
import { Brand } from './Brand';

export const siteNavigation = [['Home','/'],['Programs & Projects','/services'],['Training','/solutions'],['About','/about']] as const;
const destinationIcons = { '/': House, '/services': LayoutGrid, '/solutions': GraduationCap, '/about': Info };
export function SiteHeader({ path, onConsultation }: { path: string; onConsultation: () => void }) {
  const [open,setOpen]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const navigation=useRef<HTMLElement>(null);
  const restore=useRef(true);
  function close(restoreFocus=true) { restore.current=restoreFocus;setOpen(false); }
  useEffect(()=>{restore.current=false;setOpen(false);},[path]);
  useEffect(()=>{
    if(!open)return;
    const previousOverflow=document.body.style.overflow;
    const backgrounds=[...document.querySelectorAll<HTMLElement>('main,.site-footer,.cookie-notice')].map(el=>({el,inert:el.inert}));
    backgrounds.forEach(({el})=>{el.inert=true;});
    document.body.style.overflow='hidden';
    navigation.current?.querySelector<HTMLAnchorElement>('.nav-destination')?.focus();
    function keydown(event:KeyboardEvent) {
      if(event.key==='Escape'){event.preventDefault();close();return;}
      if(event.key!=='Tab')return;
      const elements = [...(navigation.current?.querySelectorAll<HTMLElement>('a,button:not(:disabled)') || [])];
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
      if(restore.current)toggle.current?.focus();
    };
  },[open]);
  const links = path === '/' ? siteNavigation.slice(1) : siteNavigation;
  return <header className="site-header"><div className="container header-inner">
    <div className="header-brand" inert={open}><Link to="/" aria-label="Evolvelabx home"><Brand/></Link></div>
    {open&&<button type="button" className="nav-backdrop" aria-label="Close navigation" tabIndex={-1} onClick={()=>close()}/>}
    <nav ref={navigation} id="main-navigation" className={`main-nav${open?' is-open':''}`} aria-label="Main navigation">
      <div className="drawer-header">
        <Link to="/" aria-label="Evolvelabx home" onClick={()=>close(path==='/')}><Brand/></Link>
        <button type="button" className="icon-button drawer-close" onClick={()=>close()} aria-label="Close menu"><X aria-hidden="true"/></button>
      </div>
      {links.map(([label,to]) => {
        const Icon = destinationIcons[to];
        return <Link key={to} to={to} onClick={()=>close(path===to)} className={`nav-destination${path===to?' active':''}`} aria-current={path===to?'page':undefined}>
          <Icon className="drawer-icon" size={20} aria-hidden="true"/>{label}
        </Link>;
      })}
      <button type="button" className="button primary mobile-consult" onClick={()=>{close(false);toggle.current?.focus();onConsultation();}}>Book a Consultation <ArrowUpRight size={18} aria-hidden="true"/></button>
    </nav>
    <button className="button primary header-consult" aria-label="Book a Consultation" onClick={onConsultation}><span className="header-short">Let’s talk</span><span className="header-long">Book a Consultation</span><ArrowUpRight size={18}/></button>
    <button ref={toggle} type="button" className="menu-toggle icon-button" tabIndex={open?-1:undefined} aria-expanded={open} aria-controls="main-navigation" aria-label="Open menu" onClick={()=>{restore.current=true;setOpen(true);}}><Menu aria-hidden="true"/></button>
  </div></header>;
}
