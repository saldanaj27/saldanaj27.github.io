import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://saldanaj27.github.io',
  integrations: [
    sitemap({
      // /resume/ is a compatibility redirect to the PDF, not a real page.
      // /writing/ is temporarily unlinked while its copy is revised; it is
      // noindex in the meantime, so keep it out of the sitemap too. Remove
      // the writing clause to restore.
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
