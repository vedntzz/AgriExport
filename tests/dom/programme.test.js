import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';

const read = path => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8');

function openSession({ wide }) {
  const { window } = new JSDOM(read('index.html'), { runScripts: 'outside-only' });
  window.matchMedia = () => ({ matches: wide });
  window.eval(read('js/programme.js'));
  const session = window.document.querySelector('.session[open]');
  const click = new window.MouseEvent('click', { bubbles: true, cancelable: true });
  session.querySelector('summary').dispatchEvent(click);
  return click;
}

it('keeps the open session showing beside the list on wide screens', () => {
  expect(openSession({ wide: true }).defaultPrevented).toBe(true);
});

it('lets visitors close a session on phones', () => {
  expect(openSession({ wide: false }).defaultPrevented).toBe(false);
});
