import { expect, it } from 'vitest';
import { cleanLeadSource, describeLeadSource, readLeadSource } from '../../public/js/lead-source.js';

const page = 'https://www.agrixportindia.com/';

it('reads the partner code and campaign tags from the link', () => {
  expect(readLeadSource(`${page}?ref=MCCIA&utm_source=LinkedIn&utm_medium=ad&utm_campaign=uae-buyers#register`, ''))
    .toEqual({ partner_code: 'mccia', utm_source: 'linkedin', utm_medium: 'ad', utm_campaign: 'uae-buyers' });
});

it('keeps only the name of the referring website', () => {
  expect(readLeadSource(page, 'https://www.google.com/search?q=private')).toEqual({ referrer: 'google.com' });
});

it.each(['', 'not a url', `${page}#faq`])('ignores the referrer %j', referrer => {
  expect(readLeadSource(page, referrer)).toEqual({});
});

it.each(['<script>', 'a@example.com', '=SUM(A1)', 'x'.repeat(81), 42, null, ['mccia']])('drops the unusable value %j', value => {
  expect(cleanLeadSource({ partner_code: value, email: 'kept' })).toEqual({ email: 'kept' });
});

it.each([
  [{ partner_code: 'mccia', utm_source: 'linkedin' }, 'Partner: mccia'],
  [{ utm_source: 'linkedin', utm_campaign: 'uae', referrer: 'lnkd.in' }, 'linkedin / uae'],
  [{ referrer: 'google.com' }, 'google.com'],
  [{ partner_code: null }, ''],
])('describes %j', (record, text) => {
  expect(describeLeadSource(record)).toBe(text);
});
