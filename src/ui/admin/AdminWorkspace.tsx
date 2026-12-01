import { AdminEmail } from './AdminEmail';
import { useEffect, useRef, useState } from 'react';
import { Bell, BookOpen, ChartNoAxesCombined, ChevronRight, Settings, Globe2, Headset, Mail, Inbox, LayoutDashboard, LogOut, PanelLeft, X } from 'lucide-react';
import { Brand } from '../Brand';
import { AdminContent } from './AdminContent';
import type { ContentTarget } from './AdminContent';
import { AdminEnquiries } from './AdminEnquiries';
import { AdminAnalytics } from './AdminAnalytics';
import { AdminNotifications } from './AdminNotifications';
import { AdminOverview } from './AdminOverview';
import { AdminSettings } from './AdminSettings';
import { AdminPortal, type ClientTarget } from './AdminPortal';
import { initials } from './adminData';
import type { StaffContent, StaffLead } from './adminData';
import type { Staff, StaffAccess, StaffRequest } from './staffApi';
import { useStaffCollection } from './useStaffCollection';
import { useStaffNotifications } from './useStaffNotifications';

const destinations = [
  { value: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { value: 'content', label: 'Website', icon: Globe2 },
  { value:'blog',label:'Blog',icon:BookOpen },
  { value: 'enquiries', label: 'Enquiries', icon: Inbox, admin: true },
  { value: 'email', label: 'Email', icon: Mail, admin: true },
  { value: 'portal', label: 'Clients', icon: Headset, admin: true },
  { value: 'analytics', label: 'Analytics', icon: ChartNoAxesCombined, admin: true },
] as const;
type Section = typeof destinations[number]['value'] | 'notifications' | 'settings';
const desktopNavigation = '(min-width: 48rem)';

export function AdminWorkspace({ staff, request, access, onSignOut }: {
  staff: Staff;
  request: StaffRequest;
  access: StaffAccess | null;
  onSignOut: () => void;
}) {
  const [section, setSection] = useState<Section>('overview');
  const [contentTarget, setContentTarget] = useState<ContentTarget | null>(null);
  const [enquiryTarget, setEnquiryTarget] = useState<{ id: string } | null>(null);
  const [analyticsPeriod,setAnalyticsPeriod] = useState('30');
  const [enquiryStage,setEnquiryStage] = useState('');
  const [emailLead,setEmailLead] = useState<StaffLead | null>(null);
  const [emailDirty,setEmailDirty] = useState(false);
  const [clientTarget,setClientTarget] = useState<ClientTarget | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(() => matchMedia(desktopNavigation).matches);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const isAdmin = staff.role === 'admin';
  const canOpenPortal = isAdmin || staff.portalAccess;
  const content = useStaffCollection<StaffContent>(request, 'content');
  const enquiries = useStaffCollection<StaffLead>(request, 'leads', isAdmin);
  const notifications = useStaffNotifications(request, isAdmin);
  const account = staff.email || (isAdmin ? 'Local administrator' : 'Local editor');
  const publicOrigin = access?.mode === 'cloudflare' ? access.publicUrl.replace(/\/$/, '') : location.port === '3003' ? `${location.protocol}//${location.hostname}:3002` : location.origin;
  const role = isAdmin ? 'Administrator' : 'Editor';
  const title = destinations.find(item => item.value === section)?.label || (section === 'settings' ? 'Settings' : 'Notifications');

  useEffect(() => {
    const breakpoint = matchMedia(desktopNavigation);
    function closeDrawer(event: MediaQueryListEvent) {
      setDesktop(event.matches);
      if (event.matches) drawer.current?.close();
    }
    breakpoint.addEventListener('change', closeDrawer);
    return () => breakpoint.removeEventListener('change', closeDrawer);
  }, []);

  function navigate(next: Section, enquiry?: string) {
    if (section === 'email' && next !== 'email' && emailDirty && !window.confirm('Leave this email before saving your changes?')) return;
    drawer.current?.close();
    setSection(next);
    if (next !== 'email') setEmailLead(null);
    setEnquiryTarget(enquiry ? { id: enquiry } : null);
    if (isAdmin && (next === 'enquiries' || next === 'overview' || next === 'analytics')) enquiries.reload();
    if (next === 'overview' || next === 'analytics') content.reload();
    if (next === 'notifications') void notifications.refresh();
    requestAnimationFrame(() => {
      document.getElementById(`staff-${next === 'blog' ? 'content' : next}-heading`)?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  function openContent(target: ContentTarget) {
    setContentTarget(target);
    const article = target.kind === 'blog' || target.slug && content.items.some(item => item.slug === target.slug && item.kind === 'blog');
    navigate(article ? 'blog' : 'content');
  }

  function openClient(target: ClientTarget) {
    setClientTarget(target);
    navigate('portal');
  }

  function openNotice(next: 'content' | 'enquiries' | 'portal', entity: string, action?: string) {
    if (next === 'portal') {
      const [orgId,id,milestoneId,deliverableId] = entity.split('/');
      const section = action === 'portal.critical_ticket' ? 'support' : action === 'portal.feature_requested' ? 'features' : 'projects';
      openClient({ orgId,id,milestoneId,deliverableId,section });
      return;
    }
    if (next === 'content') {
      content.reload();
      openContent({ slug: entity });
    } else {
      navigate('enquiries', entity);
    }
  }

  function toggleNavigation() {
    if (desktop) {
      setCollapsed(previous => !previous);
    } else {
      drawer.current?.showModal();
      setDrawerOpen(true);
    }
  }

  function sidebar(mobile = false) {
    return <>
      <div className="staff-sidebar-brand">
        <Brand surface="dark" />
        {!mobile && <img className="staff-sidebar-mark" src="/brand/evolve-icon.png" alt="Evolvelabx" width={30} height={30} />}
        {mobile && <button type="button" className="staff-icon-button" aria-label="Close navigation" onClick={() => drawer.current?.close()} autoFocus>
          <X size={19} aria-hidden="true" />
        </button>}
      </div>
      <nav className="staff-navigation" aria-label="Staff workspace">
        {destinations.filter(item => item.value === 'portal' ? canOpenPortal : !('admin' in item) || isAdmin).map(({ value, label, icon: Icon }) => (
          <button key={value} type="button" aria-current={section === value ? 'page' : undefined} aria-label={label}
            title={label} onClick={() => { if (value === 'analytics') setAnalyticsPeriod('30'); if (value === 'enquiries') setEnquiryStage(''); if (value === 'content' || value === 'blog') setContentTarget({}); if (value === 'portal') setClientTarget(null); navigate(value); }}>
            <Icon size={19} aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="staff-sidebar-bottom">
        {isAdmin && <button className="staff-sign-out" aria-current={section === 'settings' ? 'page' : undefined} title="Settings" aria-label="Settings" onClick={() => navigate('settings')}><Settings size={18}/><span>Settings</span></button>}
        {access?.mode === 'cloudflare'
          ? <a className="staff-sign-out" href={access.signOutUrl} aria-label="Sign out" title="Sign out"><LogOut size={18} aria-hidden="true" /><span>Sign out</span></a>
          : <button className="staff-sign-out" type="button" onClick={() => { drawer.current?.close(); onSignOut(); }} aria-label="Sign out" title="Sign out">
            <LogOut size={18} aria-hidden="true" /><span>Sign out</span>
          </button>}
      </div>
    </>;
  }

  return <div className="staff-workspace" data-sidebar-collapsed={collapsed}>
    <aside className="staff-sidebar" id="staff-sidebar">{sidebar()}</aside>
    <dialog className="staff-sidebar-drawer" id="staff-sidebar-drawer" ref={drawer} aria-label="Staff navigation"
      onCancel={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)}>
      <div className="staff-sidebar-drawer-inner">{sidebar(true)}</div>
    </dialog>
    <div className="staff-workspace-main">
      <header className="staff-header">
        <button type="button" className="staff-icon-button" aria-label="Toggle navigation" onClick={toggleNavigation}
          aria-controls={desktop ? 'staff-sidebar' : 'staff-sidebar-drawer'} aria-expanded={desktop ? !collapsed : drawerOpen}>
          <PanelLeft size={19} aria-hidden="true" />
        </button>
        <div className="staff-mobile-brand"><Brand /></div>
        <div className="staff-breadcrumb"><span>Workspace</span><ChevronRight size={14} aria-hidden="true" /><strong>{title}</strong></div>
        <div className="staff-account">
          {isAdmin && <button type="button" className="staff-icon-button staff-bell" onClick={() => navigate('notifications')}
            aria-label={notifications.unread ? `Notifications, ${notifications.unread} unread` : 'Open notifications'}>
            <Bell size={19} aria-hidden="true" />
            {notifications.unread > 0 && <span aria-hidden="true">{notifications.unread > 99 ? '99+' : notifications.unread}</span>}
          </button>}
          <span className="staff-account-copy"><strong>{account}</strong><small>{role}</small></span>
          <span className="staff-avatar" aria-label={account} title={account}>{initials(account)}</span>
        </div>
      </header>
      <div className="staff-body">
        {section === 'overview' && <AdminOverview onAnalytics={() => { setAnalyticsPeriod('7'); navigate('analytics'); }} onOpenEnquiries={() => { setEnquiryStage('open'); navigate('enquiries'); }} onDrafts={() => openContent({status:'draft'})} onWebsite={() => openContent({})} onInbox={() => { setEnquiryStage(''); navigate('enquiries'); }} content={content} enquiries={isAdmin ? enquiries : null} request={request} onContent={slug => openContent({slug})} onEnquiry={id => navigate('enquiries',id)} onClient={openClient} />}
        <div hidden={section !== 'content' && section !== 'blog'}><AdminContent blogOnly={section === 'blog'} role={staff.role} request={request} collection={content}
          target={contentTarget} publicOrigin={publicOrigin} onSaved={notifications.refresh} /></div>
        {section === 'enquiries' && isAdmin && <AdminEnquiries initialStage={enquiryStage} collection={enquiries} request={request} target={enquiryTarget} onClient={openClient} onCompose={lead => { setEmailLead(lead); navigate('email'); }} />}
        {section === 'email' && isAdmin && <AdminEmail lead={emailLead} request={request} onDirty={setEmailDirty} onEnquiry={id => navigate('enquiries',id)}/>}
        {section === 'portal' && canOpenPortal && <AdminPortal key={clientTarget?.id} target={clientTarget} request={request} publicOrigin={publicOrigin} />}
        {section === 'settings' && isAdmin && <AdminSettings staff={staff} access={access} request={request}/>}
        {section === 'notifications' && isAdmin && <AdminNotifications notifications={notifications} onOpen={openNotice} />}
        {section === 'analytics' && isAdmin && <AdminAnalytics initialPeriod={analyticsPeriod} content={content} request={request} enquiries={enquiries} />}
      </div>
    </div>
  </div>;
}
