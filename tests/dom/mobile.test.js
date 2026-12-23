import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { beforeEach, expect, it } from 'vitest';

const read = path => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8');
let document;
let window;
let notify;

beforeEach(() => {
  window = new JSDOM(read('index.html'), { runScripts: 'outside-only' }).window;
  document = window.document;
  window.matchMedia = () => ({ matches: true, addEventListener() {} });
  window.IntersectionObserver = class {
    constructor(callback) { notify = callback; }
    observe() {}
  };
  window.eval(read('js/mobile.js'));
});

const toggle = () => document.querySelector('.menu-toggle');
const isOpen = () => document.querySelector('[data-site]').classList.contains('menu-open');

it('loads the phone styles for phones only', () => {
  expect(document.querySelector('link[href^="css/mobile.css"]').media).toBe('(max-width: 640px)');
});

it('opens and closes the menu from its button', () => {
  toggle().click();
  expect(isOpen()).toBe(true);
  expect(toggle().getAttribute('aria-expanded')).toBe('true');
  toggle().click();
  expect(isOpen()).toBe(false);
  expect(document.documentElement.style.overflow).toBe('');
});

it('closes the menu after choosing a section or pressing Escape', () => {
  toggle().click();
  document.querySelector('#site-menu a[href="#programme"]').click();
  expect(isOpen()).toBe(false);
  toggle().click();
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
  expect(isOpen()).toBe(false);
});

it('shows the Register bar only while no other register control is on screen', () => {
  const bar = document.querySelector('.mobile-bar');
  const target = document.querySelector('#register');
  notify([{ isIntersecting: true, target }]);
  expect(bar.classList.contains('is-visible')).toBe(false);
  notify([{ isIntersecting: false, target }]);
  expect(bar.classList.contains('is-visible')).toBe(true);
  expect(bar.querySelector('a').getAttribute('href')).toBe('#register');
});
