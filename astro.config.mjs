import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

// SITE_BASE=/ for an address of its own; the default is GitHub Pages of this repository.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://bodenberg.github.io',
  base: process.env.SITE_BASE ?? '/appdimens-site',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'never' },
  markdown: { processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }), shikiConfig: { theme: 'github-light-high-contrast' } },
});
