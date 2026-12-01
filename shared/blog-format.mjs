import { articleBlocks } from './blog.mjs';

/** @typedef {{type:'p'|'h2'|'h3'|'quote'|'bullet'|'numbered',text:string} | {type:'table',rows:string[][]} | {type:'image',src:string,alt:string,caption:string}} BlogBlock */
export const blogImagePath = /^\/media\/blog-uploads\/[a-f0-9]{32}\.jpg$/;
const prefix = 'EVX_BLOG_V1\n';
const textKinds = ['p','h2','h3','quote','bullet','numbered'];
const smallText = (value, limit) => typeof value === 'string' && value.length <= limit;

/** @param {BlogBlock[]} blocks */
export const writeBlog = blocks => prefix + JSON.stringify(blocks);

/** @param {string} body @returns {BlogBlock[] | null} */
export function readBlog(body) {
  if (!body.startsWith(prefix)) return articleBlocks(body).map(block => ({ type:block.tag,text:block.text }));
  try {
    const blocks = JSON.parse(body.slice(prefix.length));
    if (!Array.isArray(blocks) || blocks.length > 120) return null;
    for (const block of blocks) {
      if (!block || typeof block !== 'object') return null;
      if (textKinds.includes(block.type) && smallText(block.text, 12000)) continue;
      if (block.type === 'image' && smallText(block.src,100) && blogImagePath.test(block.src) &&
          smallText(block.alt,240) && smallText(block.caption,500)) continue;
      if (block.type === 'table' && Array.isArray(block.rows) && block.rows.length >= 2 && block.rows.length <= 26 &&
          Array.isArray(block.rows[0]) && block.rows[0].length >= 1 && block.rows[0].length <= 10 &&
          block.rows.every(row => Array.isArray(row) && row.length === block.rows[0].length && row.every(cell => smallText(cell,400)))) continue;
      return null;
    }
    return blocks;
  } catch { return null; }
}

const escape = input => String(input).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

/** @param {string} link */
export function safeBlogLink(link) {
  if (/^\/(?!\/)[^\\\s\u0000-\u001f]*$/.test(link)) return true;
  const url = URL.parse(link);
  return Boolean(url && ['http:','https:'].includes(url.protocol) && !url.username && !url.password);
}

function inline(value, formatted) {
  if (!formatted) return escape(value);
  const pattern = /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
  let html = '', cursor = 0;
  for (const match of value.matchAll(pattern)) {
    html += escape(value.slice(cursor,match.index));
    const [raw,bold,italic,label,link] = match;
    html += bold ? '<strong>'+escape(bold)+'</strong>' : italic ? '<em>'+escape(italic)+'</em>'
      : safeBlogLink(link) ? '<a href="'+escape(link)+'">'+escape(label)+'</a>' : escape(raw);
    cursor = match.index + raw.length;
  }
  return html + escape(value.slice(cursor));
}

/** @param {string} body @param {(src:string)=>string} [imageUrl] */
export function renderBlogBody(body, imageUrl = src => src) {
  const blocks = readBlog(body) || [];
  const formatted = body.startsWith(prefix);
  const text = value => inline(value,formatted);
  return blocks.map(block => {
    if (block.type === 'image') return '<figure><img src="'+escape(imageUrl(block.src))+'" alt="'+escape(block.alt)+'" loading="lazy">'+
      (block.caption ? '<figcaption>'+escape(block.caption)+'</figcaption>' : '')+'</figure>';
    if (block.type === 'table') {
      const [head,...rows] = block.rows;
      return '<div class="blog-table-scroll" tabindex="0" role="region" aria-label="Article table"><table><thead><tr>'+
        head.map(cell=>'<th scope="col">'+text(cell)+'</th>').join('')+'</tr></thead><tbody>'+
        rows.map(row=>'<tr>'+row.map(cell=>'<td>'+text(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    }
    if (!block.text.trim()) return '';
    if (block.type === 'bullet' || block.type === 'numbered') {
      const tag = block.type === 'bullet' ? 'ul' : 'ol';
      return '<'+tag+'>'+block.text.split(/\r?\n/).filter(line=>line.trim()).map(line=>'<li>'+text(line)+'</li>').join('')+'</'+tag+'>';
    }
    const tag = block.type === 'quote' ? 'blockquote' : block.type;
    return '<'+tag+'>'+text(block.text).replace(/\r?\n/g,'<br>')+'</'+tag+'>';
  }).join('');
}
