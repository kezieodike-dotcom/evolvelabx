import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFile } from 'node:fs/promises';
import {defineConfig} from 'vite';
import { DEFAULT_SITE_ORIGIN, contactRedirect, getPageMetadata, injectMetadata, isRetiredPublicPath } from './shared/metadata.mjs';
import { injectBlogContent } from './shared/blog-html.mjs';
import { injectResourceContent } from './shared/resource-html.mjs';
import { injectSitemapContent } from './shared/sitemap-html.mjs';
const portArgument = process.argv.indexOf('--port');
const devPort = Number(portArgument >= 0 ? process.argv[portArgument + 1] : process.env.DEV_PORT || 3002);

export default defineConfig(() => {
  return {
    cacheDir: `node_modules/.vite-dev-${devPort}`,
    plugins: [react(), tailwindcss(), {
      name: 'route-sharing-metadata',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
          const redirect = contactRedirect(req.url);
          if (redirect) {
            res.writeHead(308, { Location: redirect });
            return res.end();
          }
          if (!isRetiredPublicPath(req.url)) return next();
          try {
            const template = await readFile(path.join(server.config.root, 'index.html'), 'utf8');
            const html = await server.transformIndexHtml('/index.html', template, req.url);
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' });
            res.end(req.method === 'HEAD' ? undefined : html);
          } catch (error) {
            next(error);
          }
        });
      },
      transformIndexHtml(html, context) {
        const route = context.originalUrl || context.path;
        const page = injectMetadata(html, getPageMetadata(route, { origin: process.env.APP_URL || DEFAULT_SITE_ORIGIN }));
        return injectSitemapContent(injectResourceContent(injectBlogContent(page, route), route), route);
      },
    }],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      port: devPort,
      strictPort: true,
      host: '127.0.0.1',
      proxy: { '/api': 'http://127.0.0.1:3001', '/media/blog-uploads': 'http://127.0.0.1:3001', '/sitemap.xml': 'http://127.0.0.1:3001', '/robots.txt': 'http://127.0.0.1:3001' },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
