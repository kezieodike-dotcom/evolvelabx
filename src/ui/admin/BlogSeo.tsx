import { useState } from 'react';
import type { Content } from '../../content';
import { readBlog, renderBlogBody } from '../../../shared/blog-format.mjs';
import { Button } from '@/components/ui/button';
import { errorMessage, type StaffRequest } from './staffApi';

type Fields = NonNullable<Content['fields']>;
type Search = {status:'unconfigured'|'unpublished'} | {status:'ready';startDate:string;endDate:string;
  rows:{query:string;clicks:number;impressions:number;ctr:number;position:number}[]};

export function BlogSeo({ item, published, publicOrigin, request, locked, onChange }: {
  item:Pick<Content,'slug'|'title'|'summary'|'body'|'fields'>; published:boolean; publicOrigin:string;
  request:StaffRequest; locked:boolean; onChange:(fields:Fields)=>void;
}) {
  const [result,setResult] = useState<Search>();
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const fields = item.fields || {};
  const title = fields.seoTitle?.trim() || item.title;
  const description = fields.seoDescription?.trim() || item.summary;
  const keyword = fields.focusKeyword?.trim().toLowerCase();
  const blocks = readBlog(item.body) || [];
  const checks = [
    {ok:title.length >= 25 && title.length <= 60,label:'Search title is 25–60 characters'},
    {ok:description.length >= 80 && description.length <= 160,label:'Meta description is 80–160 characters'},
    {ok:blocks.some(block=>block.type==='h2' && block.text.trim()),label:'Article uses a section heading'},
    {ok:/<a href="\/(?!\/)/.test(renderBlogBody(item.body)),label:'Article links to another page on the site'},
    {ok:blocks.every(block=>block.type!=='image' || Boolean(block.alt.trim())) && (!fields.coverImage || Boolean(fields.coverAlt?.trim())),
      label:'Uploaded images have alt text'},
    ...(keyword ? [{ok:title.toLowerCase().includes(keyword),label:'Focus phrase appears in the search title'}] : []),
  ];
  async function load() {
    setLoading(true);setError('');
    try {setResult(await request<Search>('blog-search/'+encodeURIComponent(item.slug)));}
    catch (cause) {setError(errorMessage(cause));}
    finally {setLoading(false);}
  }
  return <div className="staff-blog-seo">
    <section className="staff-card"><h2>Search appearance</h2>
      <fieldset disabled={locked}>
        <label className="field">Search title<input value={fields.seoTitle || ''} maxLength={120} placeholder={item.title} onChange={e=>onChange({seoTitle:e.target.value})}/></label>
        <label className="field">Meta description<textarea rows={3} maxLength={320} value={fields.seoDescription || ''} placeholder={item.summary} onChange={e=>onChange({seoDescription:e.target.value})}/></label>
        <label className="field">Focus phrase<input maxLength={100} value={fields.focusKeyword || ''} onChange={e=>onChange({focusKeyword:e.target.value})}/></label>
      </fieldset>
      <div className="staff-blog-snippet" aria-label="Search snippet preview">
        <small>{publicOrigin}/blog/{item.slug || 'article-slug'}</small><strong>{title || 'Article title'} | EVOLVELABX</strong><p>{description || 'Article description'}</p>
      </div>
    </section>
    <section className="staff-card"><h2>SEO checklist</h2><ul className="staff-blog-checks">
      {checks.map(check=><li key={check.label}><span data-ready={check.ok}>{check.ok ? 'Ready' : 'Review'}</span>{check.label}</li>)}</ul></section>
    <section className="staff-card"><div className="staff-card-heading"><h2>Google search performance</h2>
      {published && <Button type="button" variant="outline" onClick={()=>void load()} disabled={loading}>{loading ? 'Loading…' : 'Load performance'}</Button>}</div>
      {!published && <p>Publish this article to look up its search performance.</p>}
      {published && !result && !error && <p>See search queries, clicks, impressions and average position for this article.</p>}
      {error && <p role="alert">{error}</p>}
      {result?.status==='unconfigured' && <p>Connect a verified Google Search Console property to see rankings.</p>}
      {result?.status==='unpublished' && <p>Search performance is available for published articles.</p>}
      {result?.status==='ready' && <><p>{result.startDate} to {result.endDate} · Google Search Console</p>
        {result.rows.length ? <div className="blog-table-scroll"><table className="staff-analytics-table"><thead><tr><th>Query</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Avg. position</th></tr></thead>
          <tbody>{result.rows.map(row=><tr key={row.query}><th scope="row">{row.query}</th><td>{row.clicks}</td><td>{row.impressions}</td>
            <td>{(row.ctr*100).toFixed(1)}%</td><td>{row.position.toFixed(1)}</td></tr>)}</tbody></table></div> : <p>Google returned no query data for this period.</p>}</>}
    </section>
  </div>;
}
