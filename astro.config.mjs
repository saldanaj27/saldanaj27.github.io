import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://saldanaj27.github.io',
  integrations: [
    sitemap({
      // /resume/ is a compatibility redirect to the PDF, not a real page.
      // /writing/ is still temporarily unlinked while its copy is revised,
      // so it stays noindex and out of the sitemap. /work/ was restored
      // 2026-12-06. Remove the writing clause too once it's ready.
      filter: (page) =>
        !page.endsWith('/resume/') &&
        !page.includes('/writing/'),
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
    },
  },
});
