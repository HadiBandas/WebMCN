import { cp, mkdir, rm } from 'node:fs/promises';

const output = new URL('../dist/', import.meta.url);
const siteEntries = ['index.html', 'en/', 'assets/', 'robots.txt', 'sitemap.xml'];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await Promise.all(siteEntries.map(entry =>
  cp(new URL(`../${entry}`, import.meta.url), new URL(entry, output), { recursive: true })
));
