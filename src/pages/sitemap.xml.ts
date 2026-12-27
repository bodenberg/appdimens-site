import type { APIRoute } from 'astro';
import { GUIDES } from '../lib/guides';
import { link } from '../lib/text';

export const GET: APIRoute = ({ site }) => {
  const pages = ['', 'pt/', ...GUIDES.map((g) => `docs/${g.id}/`)].map((p) => `<url><loc>${new URL(link(p), site)}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.join('')}</urlset>\n`, { headers: { 'content-type': 'application/xml' } });
};
