import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';

const slugs = ['india-100-billion-agri-exports-2030', 'india-agri-exports-decade-of-growth', 'india-ftas-and-agriculture'];
const publicFile = (path) => new URL(`../../public/${path}`, import.meta.url);
const load = (path) => new JSDOM(readFileSync(publicFile(path), 'utf8')).window.document;

const pages = [
  ['blog/index.html', 'https://www.agrixportindia.com/blog'],
  ...slugs.map((slug) => [`blog/${slug}/index.html`, `https://www.agrixportindia.com/blog/${slug}`]),
];

it.each(pages)('gives %s one canonical address that the sitemap lists', (path, address) => {
  const document = load(path);
  expect(document.querySelector('link[rel="canonical"]').href).toBe(address);
  expect(document.querySelector('meta[property="og:url"]').content).toBe(address);
  expect(readFileSync(publicFile('sitemap.xml'), 'utf8')).toContain(`<loc>${address}</loc>`);
  expect(document.querySelectorAll('h1')).toHaveLength(1);
});

it.each(pages)('uses addresses that work from a subfolder on %s', (path) => {
  const document = load(path);
  const home = load('index.html');
  const addresses = [...document.querySelectorAll('[href], [src]')].map((element) => element.getAttribute('href') ?? element.getAttribute('src'));
  expect(addresses.filter((address) => !/^(\/|https:|mailto:|tel:|#top$)/.test(address))).toEqual([]);
  for (const address of addresses.filter((value) => /^\/(css|js|assets)\//.test(value))) {
    expect(existsSync(publicFile(address.slice(1).split('?')[0])), address).toBe(true);
  }
  for (const address of addresses.filter((value) => value.startsWith('/#'))) {
    expect(home.getElementById(address.slice(2)), address).not.toBeNull();
  }
});

it.each(slugs)('matches the article data of %s to the visible headline and author', (slug) => {
  const document = load(`blog/${slug}/index.html`);
  const data = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
  const post = data['@graph'].find((item) => item['@type'] === 'BlogPosting');
  expect(post.headline).toBe(document.querySelector('h1').textContent);
  expect(post.author.name).toBe(document.querySelector('.post-author').textContent);
  expect(post.datePublished).toBe(document.querySelector('time').dateTime);
  expect(existsSync(publicFile(new URL(post.image[0]).pathname.slice(1)))).toBe(true);
});

it('links the blog from the home page header, footer and phone dock', () => {
  const document = load('index.html');
  for (const area of ['.header-links', '.site-footer', '.dock']) {
    expect(document.querySelector(`${area} a[href="/blog"]`), area).not.toBeNull();
  }
});
