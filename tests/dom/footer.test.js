import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';

const read = path => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8');

function countdownAt(now) {
  const { window } = new JSDOM(read('index.html'), { runScripts: 'outside-only' });
  window.eval(`Date = class extends Date { constructor(...args) { super(...(args.length ? args : ['${now}'])); } };`);
  window.eval(read('js/footer.js'));
  return window.document.querySelector('.footer-countdown');
}

it.each([
  ['2026-12-24T06:00:00Z', '64 days to go'],
  ['2027-02-24T18:29:00Z', '2 days to go'],
  ['2027-02-24T18:31:00Z', '1 day to go'],
])('counts the days left in Indian time at %s', (now, text) => {
  const countdown = countdownAt(now);
  expect(countdown.textContent).toBe(text);
  expect(countdown.hidden).toBe(false);
});

it.each(['2027-02-25T18:31:00Z', '2027-03-10T06:00:00Z'])('hides the countdown once the event has begun, at %s', (now) => {
  expect(countdownAt(now).hidden).toBe(true);
});
