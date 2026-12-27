import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

/** Copied from the hub by `npm run sync`. */
export const collections = {
  docs: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/docs' }), schema: z.object({ title: z.string(), source: z.string() }) }),
};
