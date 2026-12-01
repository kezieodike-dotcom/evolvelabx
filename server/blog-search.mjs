import { importPKCS8, SignJWT } from 'jose';
import { blogPath, blogPosts } from '../shared/blog.mjs';
import { DEFAULT_SITE_ORIGIN } from '../shared/metadata.mjs';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const scope = 'https://www.googleapis.com/auth/webmasters.readonly';

export function registerBlogSearch(app, db, {
  property = process.env.SEARCH_CONSOLE_PROPERTY,
  email = process.env.SEARCH_CONSOLE_CLIENT_EMAIL,
  privateKey = process.env.SEARCH_CONSOLE_PRIVATE_KEY,
  publicOrigin = process.env.APP_URL || DEFAULT_SITE_ORIGIN,
  request = fetch,
} = {}) {
  let token, expires = 0, pending;
  async function getToken() {
    if (token && expires > Date.now()) return token;
    pending ||= (async () => {
      const key = await importPKCS8(privateKey.replaceAll('\\n','\n'),'RS256');
      const assertion = await new SignJWT({ scope }).setProtectedHeader({alg:'RS256'}).setIssuer(email)
        .setAudience(tokenUrl).setIssuedAt().setExpirationTime('5m').sign(key);
      const response = await request(tokenUrl,{ method:'POST', redirect:'error', signal:AbortSignal.timeout(10000),
        body:new URLSearchParams({ grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion }) });
      if (!response.ok) throw new Error('Google token exchange failed');
      const data = await response.json();
      if (!data.access_token) throw new Error('Google token unavailable');
      token = data.access_token;
      expires = Date.now() + Math.max(0,Number(data.expires_in) - 60)*1000;
      return token;
    })().finally(()=>{pending=undefined;});
    return pending;
  }
  app.get('/api/admin/blog-search/:slug',async (req,res) => {
    if (!(property && email && privateKey)) return res.json({status:'unconfigured'});
    const slug = req.params.slug;
    const stored = db.prepare("SELECT status FROM content WHERE kind='blog' AND slug=?").get(slug);
    const live = stored?.status === 'published' || (stored?.status !== 'archived' && blogPosts.some(post=>post.slug===slug));
    if (!live) return res.json({status:'unpublished'});
    try {
      const end = Date.now() - 3*86400000;
      const endDate = new Date(end).toISOString().slice(0,10);
      const startDate = new Date(end - 27*86400000).toISOString().slice(0,10);
      const access = await getToken();
      const response = await request('https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(property)+'/searchAnalytics/query',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},
        body:JSON.stringify({startDate,endDate,dimensions:['query'],type:'web',dataState:'final',rowLimit:25,
          dimensionFilterGroups:[{filters:[{dimension:'page',operator:'equals',expression:new URL(blogPath(slug),publicOrigin).href}]}],
        }),
      });
      if (!response.ok) {
        if (response.status === 401) expires = 0;
        throw new Error('Search Analytics unavailable');
      }
      const data = await response.json();
      const rows = (data.rows || []).map(row=>({query:row.keys?.[0],clicks:row.clicks,impressions:row.impressions,ctr:row.ctr,position:row.position}));
      return res.json({status:'ready',startDate,endDate,rows});
    } catch {
      return res.status(502).json({error:'Google Search Console could not return data. Check the property and service account access, then retry.'});
    }
  });
}
