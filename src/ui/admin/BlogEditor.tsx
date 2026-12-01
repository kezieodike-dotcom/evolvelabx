import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Bold, Italic, Link, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Content } from '../../content';
import { readBlog, safeBlogLink, writeBlog } from '../../../shared/blog-format.mjs';
import { blogPresentation } from '../../../shared/blog.mjs';
import { BlogBody } from '../BlogBody';
import { errorMessage, type StaffRequest } from './staffApi';

type Block = NonNullable<ReturnType<typeof readBlog>>[number];
type Fields = NonNullable<Content['fields']>;
const textTypes = { p:'Paragraph', h2:'Heading', h3:'Subheading', bullet:'Bulleted list', numbered:'Numbered list', quote:'Quote' } as const;
type TextType = keyof typeof textTypes;

function useBlogImages(paths: string, request: StaffRequest) {
  const [images,setImages] = useState<Record<string,string>>({});
  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    setImages({});
    for (const path of new Set(paths.split('|').filter(path=>path.startsWith('/media/blog-uploads/')))) {
      request<Blob>('blog-media/'+path.split('/').at(-1),{download:true,signal:controller.signal}).then(blob => {
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        setImages(previous => ({...previous,[path]:url}));
      }).catch(() => {});
    }
    return () => {controller.abort(); urls.forEach(url=>URL.revokeObjectURL(url));};
  },[paths,request]);
  return images;
}

export function BlogPreview({ body, fields, slug, request }: { body:string; fields?:Fields; slug:string; request:StaffRequest }) {
  const embedded = (readBlog(body) || []).flatMap(block=>block.type === 'image' ? [block.src] : []);
  const urls = useBlogImages([fields?.coverImage,...embedded].filter(Boolean).join('|'),request);
  const cover = fields?.coverImage ? urls[fields.coverImage] : blogPresentation(slug).photo;
  return <div className="blog-article-body">
    {cover && <img className="staff-blog-cover" src={cover} alt={fields?.coverAlt || ''}/>}
    <BlogBody body={body} resolveImage={path=>urls[path] || path}/>
  </div>;
}

function EditableTable({ rows, number, onChange }: { rows:string[][]; number:number; onChange:(rows:string[][])=>void }) {
  const columns = rows[0].length;
  return <>
    <div className="blog-table-scroll"><table className="staff-blog-table" aria-label={'Editable table ' + number}>
      <thead><tr>{rows[0].map((cell,column)=><th key={column} scope="col"><input aria-label={'Column ' + (column+1) + ' heading'} maxLength={400} value={cell}
        onChange={e=>onChange(rows.map((row,i)=>i === 0 ? row.map((value,j)=>j===column ? e.target.value : value) : row))}/></th>)}</tr></thead>
      <tbody>{rows.slice(1).map((row,index)=><tr key={index}>{row.map((cell,column)=><td key={column}><input
        aria-label={`Row ${index+1}, column ${column+1}`} maxLength={400} value={cell}
        onChange={e=>onChange(rows.map((existing,i)=>i===index+1 ? existing.map((value,j)=>j===column ? e.target.value : value) : existing))}/></td>)}</tr>)}</tbody>
    </table></div>
    <div className="staff-blog-tools">
      <button type="button" disabled={rows.length>=26} onClick={()=>onChange([...rows,Array(columns).fill('')])}>Add row</button>
      <button type="button" disabled={columns>=10} onClick={()=>onChange(rows.map(row=>[...row,'']))}>Add column</button>
      <button type="button" disabled={rows.length<=2} onClick={()=>onChange(rows.slice(0,-1))}>Remove last row</button>
      <button type="button" disabled={columns<=1} onClick={()=>onChange(rows.map(row=>row.slice(0,-1)))}>Remove last column</button>
    </div>
  </>;
}

export function BlogEditor({ body, fields, request, onBody, onFields, onUploading }: {
  body:string; fields?:Fields; request:StaffRequest; onBody:(body:string)=>void;
  onFields:(fields:Fields)=>void; onUploading:(value:boolean)=>void;
}) {
  const blocks = readBlog(body) || [];
  if (!blocks.length) blocks.push({type:'p',text:''});
  const [kind,setKind] = useState<TextType|'table'>('p');
  const [uploading,setUploading] = useState(false);
  const [error,setError] = useState('');
  const fieldsRef = useRef(new Map<number,HTMLTextAreaElement>());
  const descriptions = [fields?.coverImage,...blocks.flatMap(block=>block.type === 'image' ? [block.src] : [])].filter(Boolean).join('|');
  const urls = useBlogImages(descriptions,request);
  function change(next:Block[]) {
    const value = next.length ? writeBlog(next) : '';
    if (value.length > 100000) {setError('This article has reached its storage limit. Shorten a block before adding more.');return;}
    setError(''); onBody(value);
  }
  function replace(index:number,block:Block) {change(blocks.map((item,i)=>i===index ? block : item));}
  function move(index:number,offset:number) {
    const next = [...blocks];
    [next[index],next[index+offset]] = [next[index+offset],next[index]];
    change(next);
  }
  function format(index:number,block:Extract<Block,{text:string}>,style:'bold'|'italic'|'link') {
    const input = fieldsRef.current.get(index);
    if (!input) return;
    const from = input.selectionStart, to = input.selectionEnd;
    if (from === to) {input.focus();setError('Select the text you want to format.');return;}
    const selection = block.text.slice(from,to);
    let value = style === 'bold' ? '**'+selection+'**' : '*'+selection+'*';
    if (style === 'link') {
      const url = window.prompt('Link URL')?.trim();
      if (!url) return;
      if (!safeBlogLink(url) || /[()\s]/.test(url)) {setError('Enter a website URL or a path starting with /.');return;}
      value = '['+selection+']('+url+')';
    }
    replace(index,{...block,text:block.text.slice(0,from)+value+block.text.slice(to)});
    requestAnimationFrame(()=>{input.focus();input.setSelectionRange(from,from+value.length);});
  }
  async function upload(file:File|undefined,cover:boolean) {
    if (!file || uploading) return;
    if (file.size > 8*1024*1024) {setError('Choose an image up to 8 MB.');return;}
    setError(''); setUploading(true); onUploading(true);
    try {
      const {src} = await request<{src:string}>('blog-media',{raw:file});
      if (cover) onFields({coverImage:src});
      else change([...blocks,{type:'image',src,alt:'',caption:''}]);
    } catch (cause) {setError(errorMessage(cause));}
    finally {setUploading(false); onUploading(false);}
  }
  function picker(label:string,cover:boolean) {
    return <label className="staff-blog-upload">{label}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif"
      disabled={uploading || (!cover && blocks.length>=120)} onChange={event=>{
        const file = event.currentTarget.files?.[0]; event.currentTarget.value=''; void upload(file,cover);
      }}/></label>;
  }
  return <fieldset className="staff-blog-editor" disabled={uploading}>
    <div className="staff-blog-cover-fields">
      <h3>Cover image</h3>
      {fields?.coverImage && urls[fields.coverImage] && <img className="staff-blog-cover" src={urls[fields.coverImage]} alt=""/>}
      {picker(fields?.coverImage ? 'Replace cover image' : 'Upload cover image',true)}
      {fields?.coverImage && <><label className="field">Cover alt text<input maxLength={240} value={fields.coverAlt || ''} onChange={e=>onFields({coverAlt:e.target.value})}/></label>
        <button className="staff-card-link" type="button" onClick={()=>onFields({coverImage:'',coverAlt:''})}>Remove cover</button></>}
    </div>
    <h3>Article body</h3>
    {blocks.map((block,index)=><section key={index} className="staff-blog-block">
      <div className="staff-blog-block-header">
        {'text' in block ? <select aria-label={'Block '+(index+1)+' format'} value={block.type}
          onChange={e=>replace(index,{...block,type:e.target.value as TextType})}>{Object.entries(textTypes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
          : <strong>{block.type === 'table' ? 'Table' : 'Image'}</strong>}
        <div className="staff-blog-tools">
          <button type="button" aria-label={'Move block '+(index+1)+' up'} disabled={!index} onClick={()=>move(index,-1)}><ArrowUp size={15}/></button>
          <button type="button" aria-label={'Move block '+(index+1)+' down'} disabled={index===blocks.length-1} onClick={()=>move(index,1)}><ArrowDown size={15}/></button>
          <button type="button" aria-label={'Remove block '+(index+1)} onClick={()=>change(blocks.filter((_,i)=>i!==index))}><Trash2 size={15}/></button>
        </div>
      </div>
      {'text' in block ? <>
        <div className="staff-blog-tools">
          <button type="button" aria-label={'Bold text in block '+(index+1)} onClick={()=>format(index,block,'bold')}><Bold size={15}/></button>
          <button type="button" aria-label={'Italic text in block '+(index+1)} onClick={()=>format(index,block,'italic')}><Italic size={15}/></button>
          <button type="button" aria-label={'Link text in block '+(index+1)} onClick={()=>format(index,block,'link')}><Link size={15}/></button>
        </div>
        <textarea aria-label={textTypes[block.type]+' '+(index+1)} ref={node=>{ if(node) fieldsRef.current.set(index,node); else fieldsRef.current.delete(index); }}
          placeholder={['bullet','numbered'].includes(block.type) ? 'One list item per line' : undefined}
          rows={block.type.startsWith('h') ? 1 : 3} value={block.text} maxLength={12000} onChange={e=>replace(index,{...block,text:e.target.value})}/>
      </> : block.type === 'table' ? <EditableTable rows={block.rows} number={index+1} onChange={rows=>replace(index,{type:'table',rows})}/>
        : <>{urls[block.src] && <img className="staff-blog-cover" src={urls[block.src]} alt={block.alt}/>}
          <label className="field">Image alt text<input maxLength={240} value={block.alt} onChange={e=>replace(index,{...block,alt:e.target.value})}/></label>
          <label className="field">Caption<input maxLength={500} value={block.caption} onChange={e=>replace(index,{...block,caption:e.target.value})}/></label></>}
    </section>)}
    <div className="staff-blog-tools">
      <select aria-label="New block format" value={kind} onChange={e=>setKind(e.target.value as typeof kind)}>
        {Object.entries(textTypes).map(([key,label])=><option key={key} value={key}>{label}</option>)}<option value="table">Table</option>
      </select>
      <Button type="button" variant="outline" disabled={blocks.length>=120} onClick={()=>change([...blocks,kind==='table' ? {type:kind,rows:[['',''],['','']]} : {type:kind,text:''}])}><Plus size={16}/>Add block</Button>
      {picker('Upload inline image',false)}
    </div>
    {uploading && <p role="status">Uploading image…</p>}
    {error && <p className="staff-feedback staff-feedback-error" role="alert">{error}</p>}
  </fieldset>;
}
