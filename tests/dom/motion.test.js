import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it, vi } from 'vitest';

const read = path => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8');

function runMotion({ reduce = false, phone = false, supported = true } = {}) {
  const { window } = new JSDOM(read('index.html'), { runScripts: 'outside-only', pretendToBeVisual: true });
  let notify;
  const observed = new Set();
  window.matchMedia = query => ({ matches: query.includes('reduce') ? reduce : phone });
  window.Element.prototype.getBoundingClientRect = () => ({ top: 5000, height: 100 });
  if (supported) {
    window.Element.prototype.animate = vi.fn();
    window.IntersectionObserver = class {
      constructor(callback) { notify = callback; }
      observe(element) { observed.add(element); }
      unobserve(element) { observed.delete(element); }
    };
  }
  window.eval(read('js/motion.js'));
  return { document: window.document, observed, show: elements => notify(elements.map(target => ({ target, isIntersecting: true }))) };
}

it('loads the motion files last and keeps the page usable without them', () => {
  const document = new JSDOM(read('index.html')).window.document;
  const styles = [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.getAttribute('href'));
  expect(styles.at(-1)).toBe('css/motion.css?v=5');
  expect(document.querySelector('script[src="js/motion.js?v=8"]').type).toBe('module');
  expect(document.querySelector('.motion-wait')).toBeNull();
});

it.each([{ reduce: true }, { supported: false }])('hides nothing when motion is unwanted or unsupported: %o', options => {
  expect(runMotion(options).document.querySelector('.motion-wait')).toBeNull();
});

it.each([{ phone: false }, { phone: true }])('hides content below the fold only until it is reached: %o', options => {
  const { document, observed, show } = runMotion(options);
  const waiting = [...document.querySelectorAll('.motion-wait')];
  expect(waiting.length).toBeGreaterThan(30);
  expect(waiting.every(element => observed.has(element))).toBe(true);
  show(waiting);
  expect(document.querySelector('.motion-wait')).toBeNull();
  expect(observed.size).toBe(0);
});

it('lights up the audience one by one, on phones too', () => {
  const { document, show } = runMotion({ phone: true });
  const row = document.querySelector('.meet-row');
  show([row]);
  const items = [...row.querySelectorAll('li')];
  const { calls, contexts } = row.animate.mock;
  const delays = items.map(item => calls[contexts.indexOf(item)][1].delay);
  expect(items.length).toBeGreaterThan(1);
  expect(delays).toEqual([...new Set(delays)].sort((a, b) => a - b));
});
