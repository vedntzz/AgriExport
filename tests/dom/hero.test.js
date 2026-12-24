import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';

const file = path => new URL(`../../public/${path}`, import.meta.url);
const settle = () => new Promise(resolve => setTimeout(resolve));

async function loadedPage({ broken } = {}) {
  const { window } = new JSDOM(readFileSync(file('index.html'), 'utf8'), { runScripts: 'outside-only' });
  await new Promise(resolve => (window.document.readyState === 'complete' ? resolve() : window.addEventListener('load', resolve)));
  window.HTMLImageElement.prototype.decode = function decode() {
    return broken && this.src.includes(broken) ? Promise.reject(new Error('broken')) : Promise.resolve();
  };
  window.eval(`(() => {${readFileSync(file('js/hero.js'), 'utf8')}})()`);
  const { document } = window;
  const shown = () => [...document.querySelectorAll('.hero-slide')].findIndex(slide => slide.classList.contains('is-current'));
  const dots = [...document.querySelectorAll('.hero-dot')];
  const finish = async index => { dots[index].dispatchEvent(new window.Event('animationend')); await settle(); };
  return { document, shown, dots, finish };
}

it('starts with the grapes and holds four photos that all exist', async () => {
  const { document, shown } = await loadedPage();
  const slides = [...document.querySelectorAll('.hero-slide')];
  expect(slides).toHaveLength(4);
  expect(shown()).toBe(0);
  slides.forEach((slide) => {
    expect(slide.alt).not.toBe('');
    [slide.getAttribute('src'), ...slide.srcset.split(', ').map(item => item.split(' ')[0])].forEach(path => expect(existsSync(file(path))).toBe(true));
  });
});

it('moves on when a photo has had its time, and returns to the first', async () => {
  const { shown, finish } = await loadedPage();
  await finish(0);
  expect(shown()).toBe(1);
  await finish(1);
  await finish(2);
  await finish(3);
  expect(shown()).toBe(0);
});

it('shows the photo a visitor picks', async () => {
  const { shown, dots } = await loadedPage();
  dots[2].click();
  await settle();
  expect(shown()).toBe(2);
  expect(dots.map(dot => dot.hasAttribute('aria-current'))).toEqual([false, false, true, false]);
});

it('can be paused and played', async () => {
  const { document } = await loadedPage();
  const toggle = document.querySelector('.hero-toggle');
  toggle.click();
  expect(document.querySelector('.hero-controls').classList.contains('is-paused')).toBe(true);
  expect(toggle.getAttribute('aria-label')).toBe('Play photos');
  toggle.click();
  expect(toggle.getAttribute('aria-label')).toBe('Pause photos');
});

it('skips a photo that does not load', async () => {
  const { shown, finish } = await loadedPage({ broken: 'fruit-and-vegetables' });
  await finish(0);
  expect(shown()).toBe(2);
});
