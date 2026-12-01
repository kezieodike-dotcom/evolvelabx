import { createHash } from 'node:crypto';
import express from 'express';
import sharp from 'sharp';
import { blogImagePath, readBlog } from '../shared/blog-format.mjs';

const pathFor = id => '/media/blog-uploads/' + id + '.jpg';

export function registerBlogMedia(app, db) {
  db.exec(`CREATE TABLE IF NOT EXISTS blog_media (id TEXT PRIMARY KEY, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS blog_media_refs (
      slug TEXT NOT NULL, id TEXT NOT NULL REFERENCES blog_media(id), PRIMARY KEY(slug,id));
    CREATE INDEX IF NOT EXISTS blog_media_by_id ON blog_media_refs(id);`);
  const find = db.prepare('SELECT image FROM blog_media WHERE id=?');
  const exists = db.prepare('SELECT 1 FROM blog_media WHERE id=?');

  function serve(req,res,staff) {
    res.set('Cache-Control','no-store');
    const { id } = req.params;
    if (!/^[a-f0-9]{32}$/.test(id) || (!staff && !db.prepare(`SELECT 1 FROM blog_media_refs r JOIN content c ON c.slug=r.slug
      WHERE r.id=? AND c.kind='blog' AND c.status='published' LIMIT 1`).get(id))) {
      return res.status(404).json({error:'Image not found.'});
    }
    const item = find.get(id);
    return item ? res.type('jpeg').send(Buffer.from(item.image)) : res.status(404).json({error:'Image not found.'});
  }
  app.get('/media/blog-uploads/:id.jpg',(req,res)=>serve(req,res,false));
  app.get('/api/admin/blog-media/:id.jpg',(req,res)=>serve(req,res,true));
  app.post('/api/admin/blog-media',express.raw({ type:'application/octet-stream',limit:'8mb' }),async (req,res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({error:'Choose a JPEG, PNG, WebP or AVIF image.'});
    try {
      const source = sharp(req.body,{limitInputPixels:36_000_000});
      const metadata = await source.metadata();
      if (!['jpeg','png','webp','heif'].includes(metadata.format) || (metadata.pages || 1) > 1) {
        return res.status(400).json({error:'Choose a single-frame JPEG, PNG, WebP or AVIF image.'});
      }
      const image = await source.rotate().resize({width:1800,height:1800,fit:'inside',withoutEnlargement:true})
        .flatten({background:'#ffffff'}).jpeg({quality:85,mozjpeg:true}).toBuffer();
      const id = createHash('sha256').update(image).digest('hex').slice(0,32);
      db.prepare('INSERT OR IGNORE INTO blog_media VALUES(?,?)').run(id,image);
      res.status(201).json({src:pathFor(id)});
    } catch { res.status(400).json({error:'This image could not be processed. Choose a valid image up to 8 MB.'}); }
  });
  function imageIds(body,cover) {
    const blocks = readBlog(body);
    if (!blocks) return null;
    const paths = blocks.flatMap(block => block.type === 'image' ? [block.src] : []);
    if (cover) paths.push(cover);
    if (paths.some(path=>!blogImagePath.test(path))) return null;
    const ids = [...new Set(paths.map(path=>path.slice(-36,-4)))];
    return ids.every(id=>exists.get(id)) ? ids : null;
  }
  function publish(slug, ids) {
    db.prepare('DELETE FROM blog_media_refs WHERE slug=?').run(slug);
    const insert = db.prepare('INSERT INTO blog_media_refs(slug,id) VALUES(?,?)');
    ids.forEach(id=>insert.run(slug,id));
  }
  return { imageIds,publish };
}
