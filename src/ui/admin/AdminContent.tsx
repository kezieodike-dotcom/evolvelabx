import { BlogEditor, BlogPreview } from './BlogEditor';
import { BlogSeo } from './BlogSeo';
import { StaffPageStats } from './StaffPageStats';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Archive, ArrowLeft, ArrowRight, BookOpen, ChevronRight, ExternalLink, FileText, Globe2, Heading2, Heading3, PenLine, Plus, Save, Search, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Content } from '../../content';
import { contentLink, siteContent } from '../../siteContent';
import { pageDefinitions, logoNames, defaultFeatured } from '../../../shared/site-pages.mjs';
import { projects } from '../../../shared/projects.mjs';
import { ArticleBody } from '../ArticleBody';
import { ResourceBody } from '../ResourcesPage';
import { errorMessage, StaffApiError } from './staffApi';
import type { Staff, StaffRequest } from './staffApi';
import { shortDate, statusLabels } from './adminData';
import type { StaffContent } from './adminData';
import type { StaffCollection } from './useStaffCollection';

type Draft = Pick<Content, 'slug' | 'kind' | 'title' | 'summary' | 'body' | 'fields'> & { status: string; activity_date: string };
type Revision = { id: number; actor: string; created_at: string; payload: string };
type EditorTab = 'write' | 'preview' | 'history' | 'seo';
export type ContentTarget = { kind?: Content['kind']; slug?: string; status?: string };

const blank: Draft = { slug: '', kind: 'service', title: '', summary: '', body: '', status: 'draft', activity_date: '' };
const kindLabels: Record<Content['kind'], string> = {
  page: 'Main pages', service: 'Services', solution: 'Industry solutions', program: 'Program updates', training: 'Training schedule',
  blog: 'Blog', resource: 'Free resources', project: 'Public project catalog', app: 'White-label apps', insight: 'Retired insights', work: 'Retired work',
};
const editorLabels: Record<Content['kind'], { name: string; title: string; body: string; location?: string }> = {
  page: { name: 'Website page', title: 'Headline', body: '' },
  service: { name: 'Service page', title: 'Page title', body: 'Page content' },
  solution: { name: 'Industry solution', title: 'Page title', body: 'Page content' },
  program: { name: 'Program update', title: 'Update title', body: 'Update text', location: 'Program updates' },
  training: { name: 'Training session', title: 'Session title', body: 'Session details', location: 'Training schedule' },
  blog: { name: 'Blog article', title: 'Article title', body: 'Article text' },
  resource: { name: 'Free resource', title: 'Resource title', body: 'Resource content' },
  project: { name: 'Public project page', title: 'Project title', body: 'Project details' },
  app: { name: 'App listing', title: 'Listing title', body: 'Additional details (optional)', location: 'White-label apps' },
  insight: { name: 'Legacy insight', title: 'Title', body: 'Content' },
  work: { name: 'Legacy work entry', title: 'Title', body: 'Content' },
};
const selectableKinds = ['service', 'solution', 'program', 'training', 'blog', 'resource'] as const;
const projectFields = ['Customer website', 'Staff workspace', 'Connected tools'];
const pageSize = 12;
const bundledBySlug = new Map(siteContent.map(item => [item.slug, item]));
const editorTabs = [{ id: 'write', label: 'Write' }, { id: 'preview', label: 'Preview' }, { id: 'history', label: 'History' }] as const;
const blogMetrics = [
  { status: '', label: 'All articles', tone: 'blue', icon: BookOpen },
  { status: 'published', label: 'Published', tone: 'mint', icon: Globe2 },
  { status: 'draft', label: 'Drafts', tone: 'butter', icon: PenLine, detail: 'Includes saved revisions' },
  { status: 'archived', label: 'Archived', tone: 'lavender', icon: Archive },
] as const;

function matchesStatus(item: StaffContent, filter: string) {
  return !filter || (item.status || 'published') === filter || (filter === 'draft' && Boolean(item.workingDraft));
}

function toDraft(item: Content): Draft {
  const { slug, kind, title, summary, body, activity_date } = item;
  return { slug, kind, title, summary, body, fields: item.fields || {}, activity_date: activity_date || '', status: kind === 'blog' && item.status !== 'draft' ? 'draft' : item.status || 'draft' };
}

function slugFromTitle(title: string) {
  return title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '');
}

function describeSave(status: string, savedStatus: string | undefined, hasBuiltInPage: boolean) {
  if (status === 'published') return 'Publishing updates the public website.';
  if (status === 'archived') return 'Archiving removes this entry from the public website.';
  if (savedStatus === 'published' && !hasBuiltInPage) return 'Moving this entry to draft takes it off the public website.';
  if (hasBuiltInPage && (savedStatus === 'published' || savedStatus === 'archived')) {
    return 'Saving as draft restores the original website version.';
  }
  return hasBuiltInPage ? 'Saving a draft keeps the original website version live.' : 'A draft stays private until an administrator publishes it.';
}

export function AdminContent({ role, request, collection, target, publicOrigin, onSaved, blogOnly = false }: {
  role: Staff['role']; request: StaffRequest; collection: StaffCollection<StaffContent>;
  target: ContentTarget | null; publicOrigin: string; blogOnly?: boolean; onSaved: () => void;
}) {
  const { items, setItems, loading, error: libraryError, reload } = collection;
  const [view, setView] = useState<'library' | 'editor'>('library');
  const [tab, setTab] = useState<EditorTab>('write');
  const [draft, setDraft] = useState(blank);
  const [initialDraft, setInitialDraft] = useState(blank);
  const [revisionPreview, setRevisionPreview] = useState<Draft | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const [expectedVersion, setExpectedVersion] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<Content['kind'] | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [revisionsLoading, setRevisionsLoading] = useState(false);
  const [revisionError, setRevisionError] = useState('');
  const [revisionAttempt, setRevisionAttempt] = useState(0);
  const [uploading,setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean; conflict?: boolean } | null>(null);
  const appliedTarget = useRef<ContentTarget | null>(null);
  const bodyField = useRef<HTMLTextAreaElement>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initialDraft);
  const savedItems = new Map(items.map(item => [item.slug, item]));
  const selectedItem: StaffContent | undefined = selection ? savedItems.get(selection) || bundledBySlug.get(selection) : undefined;
  const hasBuiltInPage = Boolean(selection && bundledBySlug.get(selection)?.kind === draft.kind);
  const editorLocked = role === 'editor' && Boolean(selectedItem?.status && selectedItem.status !== 'draft');
  const editorLabel = editorLabels[draft.kind];
  const referenceOnly = draft.kind === 'insight' || draft.kind === 'work';
  const publicLink = selectedItem && (selectedItem.status === 'published' || (selectedItem.status !== 'archived' && hasBuiltInPage))
    ? contentLink(selectedItem) : null;
  const destination = publicLink || (draft.slug ? contentLink(draft) : null);
  const siteStatus = selectedItem?.workingDraft ? (selectedItem.status === 'archived' ? 'Archived · draft saved' : 'Live · draft saved') : selectedItem?.status === 'archived' ? 'Archived' : referenceOnly ? 'Reference'
    : publicLink ? (selectedItem?.status === 'draft' ? 'Original live' : 'Live') : 'Draft';
  const canCreate = !kindFilter || selectableKinds.some(kind => kind === kindFilter);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (tab !== 'history' || !selection) return;
    const controller = new AbortController();
    const { signal } = controller;
    setRevisionsLoading(true);
    setRevisionError('');
    request<Revision[]>(`revisions/${encodeURIComponent(selection)}`, { signal }).then(
      result => { if (!signal.aborted) { setRevisions(result); setRevisionsLoading(false); } },
      error => { if (!signal.aborted) { setRevisionError(errorMessage(error)); setRevisionsLoading(false); } },
    );
    return () => controller.abort();
  }, [request, selection, tab, revisionAttempt]);

  useEffect(() => {
    if (!target || (target.slug && loading) || appliedTarget.current === target || saving || uploading) return;
    appliedTarget.current = target;
    if (target.slug) {
      const item = items.find(entry => entry.slug === target.slug) || bundledBySlug.get(target.slug);
      if (item) openEditor(item);
      return;
    }
    setKindFilter(target.kind || '');
    setQuery('');
    setStatusFilter(target.status || '');
    setPage(1);
    setView('library');
  }, [target, loading, items, saving, uploading]);

  function focusHeading() {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('staff-content-heading')?.focus({ preventScroll: true });
    });
  }

  function changePage(next: number) {
    setPage(next);
    focusHeading();
  }

  function openEditor(item?: StaffContent, replace = false) {
    if (!replace && item?.slug && item.slug === selection) {
      setView('editor');
      focusHeading();
      return;
    }
    if (!replace && dirty && !window.confirm('Discard your unsaved changes?')) return;
    const next = item ? toDraft(item.workingDraft || item) : { ...blank, kind: blogOnly ? 'blog' : kindFilter && canCreate ? kindFilter : blank.kind };
    setDraft(next);
    setInitialDraft(next);
    setExpectedVersion(item?.workingDraft?.updated_at || item?.updated_at || null);
    setSelection(item?.slug || null);
    setSlugEdited(false);
    setFeedback(null);
    setRevisionPreview(null);
    setRevisions([]);
    setRevisionsLoading(false);
    setRevisionError('');
    setTab('write');
    setView('editor');
    focusHeading();
  }

  function update<Key extends keyof Draft>(key: Key, value: Draft[Key]) {
    setDraft(previous => ({ ...previous, [key]: value }));
  }

  function updateFields(value: Content['fields']) {
    setDraft(previous => ({ ...previous, fields: { ...previous.fields, ...value } }));
  }

  function updateTitle(title: string) {
    setDraft(previous => ({ ...previous, title, slug: !selection && !slugEdited ? slugFromTitle(title) : previous.slug }));
  }

  function formatLine(prefix: string) {
    const textarea = bodyField.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const from = start === 0 ? 0 : draft.body.lastIndexOf('\n', start - 1) + 1;
    const lineEnd = draft.body.indexOf('\n', end > start ? end - 1 : end);
    const to = lineEnd === -1 ? draft.body.length : lineEnd;
    const block = draft.body.slice(from, to).split('\n').map(line => prefix + line.replace(/^#{2,3} /, '')).join('\n');
    const formatted = draft.body.slice(0, from) + block + draft.body.slice(to);
    if (formatted.length > 20000) return;
    update('body', formatted);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(from + block.length, from + block.length);
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploading || editorLocked || loading || libraryError) return;
    if (!selection && (bundledBySlug.has(draft.slug) || savedItems.has(draft.slug))) {
      setFeedback({ text: 'This URL slug already exists. Open its entry in the library or choose another slug.', error: true });
      return;
    }
    if (draft.status === 'archived' && selectedItem?.status !== 'archived' &&
      !window.confirm('Archive this content? It will be removed from the public website.')) return;
    if (draft.kind !== 'blog' && draft.status === 'draft' && selectedItem?.status === 'published' &&
      !window.confirm(hasBuiltInPage ? 'Move this entry to draft? The original page content will appear on the website.' : 'Move this entry to draft? It will be removed from the public website.')) return;
    if (draft.kind !== 'blog' && draft.status === 'draft' && selectedItem?.status === 'archived' && hasBuiltInPage &&
      !window.confirm('Save as draft and restore the original website entry?')) return;
    setFeedback(null);
    setSaving(true);
    try {
      const item = await request<StaffContent>('content', { body: { ...draft, expected_updated_at: expectedVersion } });
      setItems(previous => [item, ...previous.filter(entry => entry.slug !== item.slug)]);
      const snapshot = toDraft(item.workingDraft || item);
      setDraft(snapshot);
      setInitialDraft(snapshot);
      setExpectedVersion(item.workingDraft?.updated_at || item.updated_at || null);
      setSelection(item.slug);
      setRevisionAttempt(previous => previous + 1);
      setFeedback({ text: item.workingDraft ? (item.status === 'published' ? 'Draft saved. The published article is still live.' : 'Draft saved. The article is archived.') : item.status === 'published' ? 'Content published.' : item.status === 'archived' ? 'Content archived.' : 'Draft saved.' });
      onSaved();
    } catch (error) {
      setFeedback({ text: errorMessage(error), error: true, conflict: error instanceof StaffApiError && error.code === 'content_conflict' });
    } finally {
      setSaving(false);
    }
  }

  function loadRevision(revision: Revision) {
    if (!editorLocked && dirty && !window.confirm('Replace your unsaved changes with this revision?')) return;
    try {
      const item: Content = JSON.parse(revision.payload);
      if (editorLocked) {
        setRevisionPreview(toDraft(item));
        setTab('preview');
      } else {
        setDraft(toDraft({ ...item, status: draft.status }));
        setTab('write');
        setFeedback({ text: 'Revision loaded. Save to apply it.' });
      }
    } catch {
      setFeedback({ text: 'This revision could not be loaded.', error: true });
    }
  }

  async function reloadSavedEntry() {
    if (!window.confirm('Discard your unsaved changes and load the latest saved version?')) return;
    setSaving(true);
    try {
      const current = await request<StaffContent[]>('content');
      const item = current.find(entry => entry.slug === draft.slug);
      if (!item) throw new Error('The saved entry could not be found.');
      setItems(current);
      openEditor(item, true);
    } catch (error) {
      setFeedback({ text: errorMessage(error), error: true, conflict: true });
    } finally {
      setSaving(false);
    }
  }

  const term = query.trim().toLowerCase();
  const entries: StaffContent[] = [...items, ...siteContent.filter(item => !savedItems.has(item.slug))];
  const articles = blogOnly ? entries.filter(item => item.kind === 'blog') : [];
  const libraryEntries = blogOnly ? articles : entries;
  const rows = libraryEntries.filter(item =>
    (blogOnly || !kindFilter || item.kind === kindFilter) && matchesStatus(item, statusFilter) &&
    `${item.title} ${item.slug} ${pageDefinitions.find(p => p.slug === item.slug)?.label || ''} ${kindLabels[item.kind]}`.toLowerCase().includes(term));
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * pageSize;
  const screenshotNames = ['website','workspace','connections'];
  const saveLabel = draft.status === 'published' ? 'Publish changes' : draft.status === 'archived' ? 'Archive content' : 'Save draft';
  const saveDisabled = saving || uploading || editorLocked || loading || Boolean(libraryError) || !dirty;
  const preview = revisionPreview || draft;

  const statusControl = <label className="field">Status
              <select aria-label="Status" disabled={saving || uploading || editorLocked} value={draft.status} onChange={event => update('status', event.target.value)}>
                <option value="draft">Draft</option>
                {(role === 'admin' || editorLocked) && <><option value="published">Published</option>{draft.kind !== 'page' && <option value="archived">Archived</option>}</>}
              </select>
            </label>;

  if (view === 'library') return <section className="staff-content-workbench" aria-labelledby="staff-content-heading">
    <div className="staff-page-heading">
      <h1 id="staff-content-heading" tabIndex={-1}>{blogOnly ? 'Blog' : 'Website'}</h1>
      <div className="staff-editor-actions">
        {dirty && (!blogOnly || draft.kind === 'blog') && <Button type="button" variant="outline" onClick={() => { setView('editor'); focusHeading(); }}>Resume editing</Button>}
        {canCreate && <Button type="button" disabled={loading || Boolean(libraryError) || saving} onClick={() => openEditor()}>
          <Plus size={17} aria-hidden="true" /> {blogOnly ? 'New article' : 'New content'}
        </Button>}
      </div>
    </div>
    <StaffPageStats label={blogOnly ? 'Article stats and filters' : 'Website stats and filters'} busy={loading}
      stats={blogMetrics.map(metric => ({
        label: !blogOnly && !metric.status ? 'All entries' : metric.label,
        icon: metric.icon, tone: metric.tone, detail: 'detail' in metric ? metric.detail : undefined,
        value: loading || libraryError ? null : libraryEntries.filter(item => matchesStatus(item, metric.status)).length,
        selected: statusFilter === metric.status && !kindFilter, controls: 'staff-content-list', disabled: loading || Boolean(libraryError),
        onClick: () => { setStatusFilter(metric.status); setKindFilter(''); setPage(1); },
      }))}
    />
    {!blogOnly && !statusFilter && !kindFilter && !term && <section className="staff-main-pages" aria-label="Main website pages">
      {pageDefinitions.map(page => <button type="button" className="staff-page-tile" key={page.slug} disabled={loading || Boolean(libraryError)}
        onClick={() => openEditor(savedItems.get(page.slug) || bundledBySlug.get(page.slug))}>
        <span><strong>{page.label}</strong><small>{page.path}</small></span><ChevronRight size={17}/></button>)}
      <button type="button" className="staff-page-tile" disabled={loading || Boolean(libraryError)}
        onClick={() => { setKindFilter('resource'); setPage(1); }}>
        <span><strong>Free resources</strong><small>/resources</small></span><ChevronRight size={17} aria-hidden="true" />
      </button>
    </section>}
    <div className="staff-card staff-library" id="staff-content-list"><h2>{blogOnly ? 'Articles' : 'Content collections'}</h2>
      <div className={blogOnly ? 'staff-library-tools staff-blog-library-tools' : 'staff-library-tools'}>
        <label className="staff-search"><Search size={17} aria-hidden="true" />
          <input type="search" aria-label={blogOnly ? 'Search articles' : 'Search content'} placeholder="Search title or slug" value={query}
            onChange={event => { setQuery(event.target.value); setPage(1); }} />
        </label>
        {!blogOnly && <select aria-label="Content collection" value={kindFilter} onChange={event => { setKindFilter(event.target.value as Content['kind'] | ''); setPage(1); }}>
          <option value="">All collections</option>
          {Object.entries(kindLabels).filter(([kind]) => !['insight', 'work'].includes(kind) || items.some(item => item.kind === kind))
            .map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
        </select>}
      </div>
      {libraryError ? <div className="staff-library-message">
        <p role="alert" className="staff-feedback staff-feedback-error">{libraryError}</p>
        <Button type="button" variant="outline" onClick={reload}>Reload library</Button>
      </div> : loading ? <p className="staff-library-message staff-muted" role="status">Loading content…</p> : rows.length === 0
        ? <div className="staff-library-message"><p role="status">{blogOnly ? 'No matching articles.' : 'No matching content.'}</p>
          {(query || kindFilter || statusFilter) && <button className="staff-card-link" type="button" onClick={() => {
            setQuery(''); setKindFilter(''); setStatusFilter(''); setPage(1);
          }}>Clear filters</button>}
        </div> : <>
          <table className="staff-content-table">
            <thead><tr><th scope="col">Title</th>{!blogOnly && <th scope="col" className="staff-content-collection">Collection</th>}
              <th scope="col" className="staff-content-status">Status</th><th scope="col" className="staff-content-date">Updated</th></tr></thead>
            <tbody>{rows.slice(offset, offset + pageSize).map(item => {
              const status = item.status || 'published';
              return <tr key={item.slug}>
                <th scope="row"><button className="staff-content-row" type="button" disabled={saving} onClick={() => openEditor(item)}>
                  <span className="staff-row-icon"><FileText size={15} aria-hidden="true" /></span>
                  <span><strong>{pageDefinitions.find(page => page.slug === item.slug)?.label || item.title}</strong>{!blogOnly && <small>{kindLabels[item.kind]}</small>}</span>
                </button></th>
                {!blogOnly && <td className="staff-content-collection">{kindLabels[item.kind]}</td>}
                <td className="staff-content-status"><span className="staff-status" data-status={status}>{item.workingDraft ? (status === 'archived' ? 'Archived · draft saved' : 'Live · draft saved') : status === 'published' ? 'Live' : statusLabels[status] || status}</span></td>
                <td className="staff-content-date">{item.updated_at ? shortDate.format(new Date(item.updated_at)) : '—'}</td>
              </tr>;
            })}</tbody>
          </table>
          <div className="staff-library-pagination">
            <p role="status">{offset + 1}–{Math.min(offset + pageSize, rows.length)} of {rows.length}</p>
            {pages > 1 && <div aria-label="Content pages" role="group">
              <button className="staff-icon-button" type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}><ArrowLeft size={16} aria-hidden="true" /></button>
              <button className="staff-icon-button" type="button" aria-label="Next page" disabled={currentPage === pages} onClick={() => changePage(currentPage + 1)}><ArrowRight size={16} aria-hidden="true" /></button>
            </div>}
          </div>
        </>}
    </div>
    {!blogOnly && <details className="staff-public-links"><summary>Other public pages</summary><div>
      {Object.entries({'/software-solutions':'Custom software','/privacy':'Privacy','/terms':'Terms','/cookies':'Cookies','/accessibility':'Accessibility'}).map(([path,name]) =>
        <a key={path} href={publicOrigin+path} target="_blank" rel="noreferrer">{name} ↗</a>)}</div></details>}
  </section>;

  return <section className="staff-content-workbench" aria-labelledby="staff-content-heading">
    <button type="button" className="staff-card-link staff-back-link" disabled={saving || uploading} onClick={() => { setView('library'); focusHeading(); }}>
      <ArrowLeft size={17} aria-hidden="true" /> Back to {blogOnly ? 'Blog' : 'Website'}
    </button>
    <header className="staff-content-identity">
      <div className="staff-content-meta">
        <span>{editorLabel.name}</span>
        <span className="staff-status" data-status={publicLink ? 'published' : siteStatus.toLowerCase()}>{siteStatus}</span>
        <span className="staff-content-unsaved" role="status">{dirty ? 'Unsaved changes' : ''}</span>
      </div>
      <h1 id="staff-content-heading" tabIndex={-1}>{pageDefinitions.find(page => page.slug === draft.slug)?.label || selectedItem?.workingDraft?.title || selectedItem?.title || `New ${editorLabel.name.toLowerCase()}`}</h1>
      {(destination || editorLabel.location) && <div className="staff-content-destination">
        <div>
          <span>{editorLabel.location || (publicLink ? 'Public page' : 'Public destination')}</span>
          {destination && <code>{destination}</code>}
        </div>
        {publicLink && <a className="staff-card-link" href={publicOrigin + publicLink} target="_blank" rel="noreferrer">
          View on site <ExternalLink size={15} aria-hidden="true" />
        </a>}
      </div>}
    </header>
    <div className="staff-editor-toolbar">
      <div className="staff-editor-tabs" role="group" aria-label="Editor view">
        {[...editorTabs, ...(draft.kind === 'blog' ? [{ id:'seo', label:'SEO' } as const] : [])].map(({ id, label }) => <button key={id} type="button" aria-pressed={tab === id}
          disabled={saving || uploading || (id === 'history' && !selection)} onClick={() => { setRevisionPreview(null); setTab(id); }}>{label}</button>)}
      </div>
      {(tab === 'write' || tab === 'seo') && !editorLocked && <div className="staff-editor-actions">
        {draft.kind === 'blog' && role === 'admin' && <div className="staff-blog-status">{statusControl}</div>}
        <Button type="submit" form="staff-content-write" disabled={saveDisabled}>
          <Save size={17} aria-hidden="true" /> {saving ? 'Saving…' : saveLabel}
        </Button>
      </div>}
    </div>
    {tab === 'write' && <p className="staff-save-effect">{editorLocked
      ? `An administrator can change this ${selectedItem?.status} entry.`
      : referenceOnly ? 'This entry is kept in the Content Library for reference.'
      : draft.kind === 'blog' && draft.status === 'draft' && selectedItem?.status === 'published' ? 'Saving a draft keeps the published article live.'
      : draft.kind === 'blog' && draft.status === 'draft' && selectedItem?.status === 'archived' ? 'Saving a draft keeps the article archived.'
      : describeSave(draft.status, selectedItem?.status, hasBuiltInPage)}</p>}
    {feedback && <div className={`staff-feedback${feedback.error ? ' staff-feedback-error' : ''}`}>
      <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>
      {feedback.conflict && <Button type="button" variant="outline" onClick={() => void reloadSavedEntry()} disabled={saving}>Reload saved version</Button>}
    </div>}
    {tab === 'preview' && <section className="staff-card staff-editor-preview" aria-label="Content preview">
      <h2>{preview.title || 'Untitled draft'}</h2>
      {preview.summary && <p className="staff-preview-summary">{preview.summary}</p>}
      {preview.kind === 'training' && <p>{preview.activity_date}{/^https:\/\//i.test(preview.fields?.registration || '') && <> · <a className="staff-card-link" href={preview.fields?.registration} target="_blank" rel="noreferrer">Registration page</a></>}</p>}
      {preview.slug === 'page-home' && <><h3>Client logos</h3><p>{(preview.fields?.logos || logoNames).join(' · ') || 'Hidden'}</p>
        <h3>Featured projects</h3><p>{(preview.fields?.featured || defaultFeatured).map(id => projects.find(p => p.id === id)?.title).join(' · ') || 'Catalog order'}</p></>}
      {preview.kind === 'project' && preview.fields?.caseStudy && <><h3>Case study</h3><p>{preview.fields.caseStudy}</p></>}
      {preview.kind === 'project' ? projectFields.map((label, index) => <div className="staff-preview-project" key={label}><h3>{label}</h3><img loading="lazy" src={preview.fields?.screenshots?.[index] || '/media/project-previews/' + preview.slug.slice(8) + '/' + screenshotNames[index] + '.webp'} alt={label + ' screenshot'}/><p>{preview.body.split('\n')[index]}</p></div>)
        : preview.kind === 'blog' ? <BlogPreview body={preview.body} fields={preview.fields} slug={preview.slug} request={request}/> : <div className="staff-preview-body">{preview.kind === 'resource' ? <div className="resource-detail-body"><ResourceBody body={preview.body} /></div> : <ArticleBody body={preview.body} />}</div>}
    </section>}
    {tab === 'seo' && <BlogSeo item={draft} published={Boolean(publicLink)} publicOrigin={publicOrigin} request={request} locked={editorLocked} onChange={updateFields}/> }
    {tab === 'history' && <section className="staff-card staff-history" aria-labelledby="staff-revisions-heading">
      <h2 id="staff-revisions-heading">Revision history</h2>
      {revisionError && <><p role="alert" className="staff-feedback staff-feedback-error">{revisionError}</p>
        <Button type="button" variant="outline" onClick={() => setRevisionAttempt(previous => previous + 1)}>Retry history</Button></>}
      {revisionsLoading && <p className="staff-muted" role="status">Loading revisions…</p>}
      {!revisionsLoading && !revisionError && revisions.length === 0 && <p className="staff-muted">No saved revisions.</p>}
      {!revisionsLoading && !revisionError && revisions.length > 0 && <ul className="staff-history-list">
        {revisions.map(revision => <li key={revision.id}>
          <span><time dateTime={revision.created_at}>{new Date(revision.created_at).toLocaleString()}</time><small>{revision.actor}</small></span>
          <button type="button" className="staff-card-link" onClick={() => loadRevision(revision)}>
            {editorLocked ? 'View revision' : 'Load revision'} <ChevronRight size={15} aria-hidden="true" />
          </button>
        </li>)}
      </ul>}
    </section>}
    <form id="staff-content-write" className="staff-write-form" hidden={tab !== 'write'} onInvalidCapture={() => {if (tab === 'seo') setTab('write');}} onSubmit={save} onKeyDown={event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!saveDisabled) event.currentTarget.requestSubmit();
      }
    }}>
      <fieldset disabled={saving || editorLocked}>
        <div className="staff-write-grid">
          <div className="staff-card staff-writing-pane">
            <label className="field staff-title-field">{editorLabel.title}
              <input required maxLength={200} value={draft.title} onChange={event => updateTitle(event.target.value)} placeholder="Untitled draft" />
            </label>
            <label className={draft.kind === 'blog' ? 'field staff-blog-summary' : 'field'}>Short description<textarea required={draft.kind !== 'blog' || draft.status === 'published'} rows={2} maxLength={500} value={draft.summary} onChange={event => update('summary', event.target.value)} /></label>
            {draft.slug === 'page-home' && <>
              <fieldset className="staff-choices"><legend>Client logos on Home</legend>{logoNames.map(name => {
                const selected = draft.fields?.logos || logoNames;
                return <label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={event => updateFields({
                  logos: event.target.checked ? [...selected,name] : selected.filter(value => value !== name),
                })}/>{name}</label>;
              })}</fieldset>
              <fieldset className="staff-choices"><legend>Show first in Projects we build</legend>{projects.map(project => {
                const selected = draft.fields?.featured || defaultFeatured;
                return <label key={project.id}><input type="checkbox" checked={selected.includes(project.id)} onChange={event => updateFields({
                  featured: event.target.checked ? [...selected, project.id] : selected.filter(value => value !== project.id),
                })}/>{project.title}</label>;
              })}</fieldset>
            </>}
            {draft.kind === 'training' && <label className="field">Registration link<input type="url" pattern="https://.+" placeholder="https://" value={draft.fields?.registration || ''} onChange={e => updateFields({ registration: e.target.value })}/></label>}
            {draft.kind === 'project' && <>
              <label className="field">Case study<textarea rows={4} maxLength={5000} value={draft.fields?.caseStudy || ''} onChange={e => updateFields({ caseStudy: e.target.value })}/></label>
              {projectFields.map((name,index) => <label className="field" key={name}>{name} screenshot
                <select value={draft.fields?.screenshots?.[index] || ''} onChange={e => {
                  const screenshots = [...(draft.fields?.screenshots || ['','',''])];
                  screenshots[index] = e.target.value; updateFields({ screenshots });
                }}>
                  <option value="">Original screenshot</option>
                  {projects.map(project => <optgroup key={project.id} label={project.title}>{screenshotNames.map((screen,position) => {
                    const path = '/media/project-previews/' + project.id + '/' + screen + '.webp';
                    return <option value={path} key={path}>{project.title} · {projectFields[position]}</option>;
                  })}</optgroup>)}
                  {draft.fields?.screenshots?.[index] && !projects.some(project => screenshotNames.some(screen => draft.fields?.screenshots?.[index] === '/media/project-previews/' + project.id + '/' + screen + '.webp')) &&
                    <option value={draft.fields.screenshots[index]}>{draft.fields.screenshots[index]}</option>}
                </select>
              </label>)}
            </>}
            {draft.kind === 'page' ? null : draft.kind === 'blog' ? <BlogEditor body={draft.body} fields={draft.fields} request={request} onBody={body=>update('body',body)} onFields={updateFields} onUploading={setUploading}/> : draft.kind === 'project' ? projectFields.map((label, index) => <label key={label} className="field">{label}
              <textarea required rows={2} value={draft.body.split('\n')[index] || ''} onChange={event => {
                const fields = projectFields.map((_, position) => draft.body.split('\n')[position] || '');
                fields[index] = event.target.value.replace(/\r?\n/g, ' ');
                update('body', fields.join('\n'));
              }} />
            </label>) : <div className="field staff-written-body">
              <label htmlFor="staff-written-body">{editorLabel.body}</label>
              {draft.kind === 'resource' && <small id="resource-format-help">Use the heading buttons to divide your resource into sections. Start a line with “- ” to make a list item.</small>}
              {draft.kind !== 'app' && <div className="staff-format-controls" role="group" aria-label="Text formatting">
                <button type="button" aria-label="Format as paragraph" title="Paragraph" onClick={() => formatLine('')}><Type size={17} aria-hidden="true" /></button>
                <button type="button" aria-label="Format as heading" title="Heading" onClick={() => formatLine('## ')}><Heading2 size={18} aria-hidden="true" /></button>
                <button type="button" aria-label="Format as subheading" title="Subheading" onClick={() => formatLine('### ')}><Heading3 size={18} aria-hidden="true" /></button>
              </div>}
              <textarea id="staff-written-body" ref={bodyField} required={draft.kind !== 'app'} rows={draft.kind === 'app' ? 4 : 10}
                aria-describedby={draft.kind === 'resource' ? 'resource-format-help' : undefined}
                maxLength={20000} value={draft.body} onChange={event => update('body', event.target.value)} />
            </div>}
          </div>
          <aside className="staff-card staff-publish-pane" aria-labelledby="staff-publication-heading">
            <h2 id="staff-publication-heading">Publishing</h2>
            {draft.kind !== 'blog' && statusControl}
            {draft.kind === 'page' ? <div className="staff-field-value"><span>Page address</span><strong>{destination}</strong></div> : <label className="field">URL slug
              <input pattern="[a-z0-9\-]+" maxLength={100} required readOnly={Boolean(selection)} value={draft.slug} onChange={event => {
                setSlugEdited(true); update('slug', event.target.value);
              }} />
            </label>}
            {selection || blogOnly ? <div className="staff-field-value"><span>Content type</span><strong>{kindLabels[draft.kind]}</strong></div>
              : <label className="field">Content type
                <select aria-label="Content type" value={draft.kind} onChange={event => update('kind', event.target.value as Content['kind'])}>
                  {selectableKinds.map(kind => <option key={kind} value={kind}>{kindLabels[kind]}</option>)}
                </select>
              </label>}
            {(draft.kind === 'training' || draft.kind === 'program') && <label className="field">Activity date
              <input type="date" required={draft.status === 'published'} value={draft.activity_date} onChange={event => update('activity_date', event.target.value)} />
            </label>}
          </aside>
        </div>
      </fieldset>
      {libraryError && <p role="alert" className="staff-feedback staff-feedback-error">Reload the library before saving.</p>}
    </form>
  </section>;
}
