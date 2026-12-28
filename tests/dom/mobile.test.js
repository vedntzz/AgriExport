import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { beforeEach, expect, it } from 'vitest';

const read = path => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8');
let document;
let window;
let watchers;

beforeEach(() => {
  window = new JSDOM(read('index.html'), { runScripts: 'outside-only' }).window;
  document = window.document;
  watchers = [];
  window.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; this.elements = []; watchers.push(this); }
    observe(element) { this.elements.push(element); }
  };
  window.eval(read('js/mobile.js'));
});

const dock = () => document.querySelector('.dock');

function scrolled(selector, isIntersecting) {
  const target = document.querySelector(selector);
  watchers.filter(({ elements }) => elements.includes(target)).forEach(({ callback }) => callback([{ target, isIntersecting }]));
}

it('loads the phone styles for phones only', () => {
  expect(document.querySelector('link[href^="css/mobile.css"]').media).toBe('(max-width: 640px)');
});

it('links the dock to sections that exist', () => {
  expect(dock().hidden).toBe(false);
  const targets = [...dock().querySelectorAll('a')].map(link => link.getAttribute('href'));
  expect(targets).toHaveLength(11);
  expect(targets.at(-1)).toBe('#register');
  expect(targets.filter(target => target.startsWith('#')).every(target => document.querySelector(target))).toBe(true);
});

it('brings the dock in after the opening text and buttons scroll away', () => {
  scrolled('.hero-content', true);
  expect(dock().classList.contains('is-opening')).toBe(true);
  scrolled('.hero-content', false);
  expect(dock().classList.contains('is-opening')).toBe(false);
});

it('moves the dock away while the form is on screen', () => {
  scrolled('#register', true);
  expect(dock().classList.contains('is-away')).toBe(true);
  scrolled('#register', false);
  expect(dock().classList.contains('is-away')).toBe(false);
});

it('opens into all sections and closes after a choice, a tap outside or Escape', () => {
  const button = dock().querySelector('.dock-current');
  const isOpen = () => dock().classList.contains('is-open') && button.getAttribute('aria-expanded') === 'true';
  const closers = [
    () => dock().querySelector('a[href="#faq"]').click(),
    () => document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true })),
    () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' })),
  ];
  for (const close of closers) {
    button.click();
    expect(isOpen()).toBe(true);
    close();
    expect(isOpen()).toBe(false);
  }
});

it('marks the section being read', () => {
  scrolled('#programme', true);
  expect(dock().querySelector('[aria-current]').getAttribute('href')).toBe('#programme');
  scrolled('#programme', false);
  scrolled('#speakers', true);
  const marked = [...dock().querySelectorAll('[aria-current]')].map(link => link.getAttribute('href'));
  expect(marked).toEqual(['#speakers']);
  expect(dock().querySelector('.dock-current').textContent).toBe('Speakers');
});
