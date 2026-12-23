import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const slugs = ['agri-export-certification-india', 'export-traceability-india', 'eu-gulf-import-requirements'];
const publicFile = path => new URL(`../../public/${path}`, import.meta.url);
const load = path => new JSDOM(readFileSync(publicFile(path), 'utf8')).window.document;
const home = load('index.html');

describe.each(slugs)('export guide %s', slug => {
  const document = load(`guides/${slug}/index.html`);
  const url = `https://www.agrixportindia.com/guides/${slug}`;

  it('has its own title, description, canonical URL and single heading', () => {
    expect(document.title.length).toBeLessThanOrEqual(65);
    expect(document.title).not.toBe(home.title);
    expect(document.querySelector('meta[name="description"]').content.length).toBeLessThanOrEqual(165);
    expect(document.querySelector('link[rel="canonical"]').href).toBe(url);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
  });

  it('describes itself as an article without claiming a personal author', () => {
    const graph = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
    expect(graph[0]).toMatchObject({ '@type': 'Article', url, author: { '@type': 'Organization' } });
    expect(graph[1]['@type']).toBe('BreadcrumbList');
  });

  it('lists its sources and the date they were checked', () => {
    expect(document.querySelectorAll('.guide-sources a[href^="https://"]').length).toBeGreaterThanOrEqual(3);
    expect(document.querySelector('.guide-checked').textContent).toContain('23 December 2026');
  });

  it('uses only internal links and files that exist', () => {
    const files = [...document.querySelectorAll('link[rel="stylesheet"], link[rel="icon"], img')].map(node => node.getAttribute('href') || node.getAttribute('src'));
    expect(files.every(file => file.startsWith('/') && existsSync(publicFile(file.slice(1).split('?')[0])))).toBe(true);
    for (const link of document.querySelectorAll('a[href^="/"]')) {
      const [path, hash] = link.getAttribute('href').split('#');
      if (hash) expect(home.getElementById(hash)).not.toBeNull();
      if (path !== '/') expect(existsSync(publicFile(`${path.slice(1)}/index.html`))).toBe(true);
    }
    expect(document.querySelector('a[href^="#"]')).toBeNull();
  });

  it('is linked from the homepage', () => {
    expect(home.querySelectorAll(`a[href="/guides/${slug}"]`).length).toBeGreaterThanOrEqual(2);
  });
});
