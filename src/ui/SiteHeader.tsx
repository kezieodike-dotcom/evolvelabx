import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { SiteLink as Link } from './SiteLink';

export const siteNavigation = [['Home','/'],['Services','/services'],['Solutions','/solutions'],['Our Work','/work'],['Insights','/insights'],['About','/about'],['Contact','/contact']];
export function Brand() {
  return <span className="brand"><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span><span>EVOLVE<span className="brand-light">LAB</span><span className="brand-accent">X</span></span></span>;
}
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
    navigation.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    function keydown(event:KeyboardEvent) {
      if(event.key==='Escape'){event.preventDefault();close();return;}
      if(event.key!=='Tab')return;
      const elements=[...(navigation.current?.querySelectorAll<HTMLElement>('a,button:not(:disabled)')||[]),toggle.current].filter((el):el is HTMLElement=>!!el);
      const index=elements.indexOf(document.activeElement as HTMLElement);
      if(event.shiftKey&&index<=0){event.preventDefault();elements.at(-1)?.focus();}
      else if(!event.shiftKey&&(index===elements.length-1||index<0)){event.preventDefault();elements[0]?.focus();}
    }
    const desktop=window.matchMedia('(min-width:900px)');
    const resize=()=>{if(desktop.matches)close(false);};
    document.addEventListener('keydown',keydown);desktop.addEventListener('change',resize);
    return()=>{
      document.removeEventListener('keydown',keydown);desktop.removeEventListener('change',resize);
      backgrounds.forEach(({el,inert})=>{el.inert=inert;});
      document.body.style.overflow=previousOverflow;
      if(restore.current)toggle.current?.focus();
    };
  },[open]);
  return <header className="site-header"><div className="container header-inner">
    <Link to="/" aria-label="Evolvelabx home" onClick={()=>close(false)}><Brand/></Link>
    {open&&<button type="button" className="nav-backdrop" aria-label="Close navigation" tabIndex={-1} onClick={()=>close()}/>}
    <nav ref={navigation} id="main-navigation" className={`main-nav${open?' is-open':''}`} aria-label="Main navigation">
      {siteNavigation.map(([label,to])=><Link key={to} to={to} onClick={()=>close(false)} className={(to==='/'?path==='/':path.startsWith(to))?'active':''} aria-current={path===to?'page':undefined}>{label}</Link>)}
      <button className="button primary mobile-consult" onClick={()=>{close(false);toggle.current?.focus();onConsultation();}}>Book a Consultation <ArrowUpRight size={18}/></button>
    </nav>
    <button className="button primary header-consult" aria-label="Book a Consultation" onClick={onConsultation}><span className="header-short">Let’s talk</span><span className="header-long">Book a Consultation</span><ArrowUpRight size={18}/></button>
    <button ref={toggle} className="menu-toggle icon-button" aria-expanded={open} aria-controls="main-navigation" aria-label={open?'Close menu':'Open menu'} onClick={()=>{restore.current=true;setOpen(!open);}}>{open?<X/>:<Menu/>}</button>
  </div></header>;
}
