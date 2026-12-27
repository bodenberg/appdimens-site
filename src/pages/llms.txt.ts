import type { APIRoute } from 'astro';
import mcp from '../data/mcp.json';
import { GUIDES } from '../lib/guides';
import { github, install, LIBRARIES } from '../lib/libraries';
import { link } from '../lib/text';

/** The same facts as the page, for agents. */
export const GET: APIRoute = ({ site }) => new Response(`# AppDimens

> Sizes that look right on every screen. Write 16.sdp (or sdp(16), 16sdp) and the library scales it to the screen the app runs on. Same names and same math on every platform. Apache 2.0.

## Guides
${GUIDES.map((g) => `- [${g.name.en}](${new URL(link(`docs/${g.id}/`), site)}): ${g.says.en}`).join('\n')}

## Libraries
${LIBRARIES.map((l) => `- [${l.name}](${github(l.repo)}): ${l.covers.en}. Install: \`${install(l).replaceAll('\n', ' && ')}\``).join('\n')}

## For agents
- [Skills](${github('appdimens-skills')}): \`npx appdimens-skills\`
- [MCP server](${github('appdimens-mcp')}): ${mcp.tools.join(', ')}
`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
