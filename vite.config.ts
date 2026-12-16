import { defineConfig, type Plugin } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// Chat apps only show a preview picture when its address is absolute, and that depends on where the site
// is published. SITE_URL comes from the GitHub workflow; Vercel and Netlify set their own variables.
function linkPreview(): Plugin {
  const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, URL: NETLIFY_URL } = process.env;
  const site = SITE_URL || (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : NETLIFY_URL);
  const meta = (property: string, content: string) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const });
  return {
    name: 'link-preview',
    apply: 'build',
    transformIndexHtml() {
      if (!site?.startsWith('https://')) return [];
      const home = `${site.replace(/\/+$/, '')}/`;
      return [
        meta('og:url', home),
        meta('og:image', `${home}preview.jpg`),
        meta('og:image:width', '1200'),
        meta('og:image:height', '630'),
        meta('og:image:alt', 'A Christmas tree full of oddly shaped presents in a cabin, next to the words UNWRAP IT!'),
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
      ];
    },
  };
}

// `npm run dev` serves HTTPS on the local network: WebXR and the microphone need a secure page.
// `npm run dev:http` serves plain HTTP, which is fine on localhost.
export default defineConfig(({ mode }) => ({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
  plugins: [linkPreview(), ...(mode === 'http' ? [] : [basicSsl()])],
  server: { host: mode !== 'http', port: 5190 },
}));
