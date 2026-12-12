import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwind from '@astrojs/tailwind';

// Static site. Only /api/admin and /admin/preview run on demand (they are marked prerender = false).
export default defineConfig({
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [tailwind({ applyBaseStyles: false })],
  build: { format: 'file' },
  trailingSlash: 'never',
  session: { driver: 'memory' },
});
