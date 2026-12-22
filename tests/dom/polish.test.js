import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';

const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');

it('loads the polish stylesheet after every other stylesheet', () => {
  const links = [...new JSDOM(html).window.document.querySelectorAll('link[rel="stylesheet"]')];
  expect(links.at(-1).getAttribute('href')).toMatch(/^css\/polish\.css/);
});
