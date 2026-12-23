import { expect, it } from 'vitest';
import { buildTeamAlert } from '../../lib/email-templates/team-alert.js';

const sponsor = { audience: 'Sponsor', full_name: 'A <b>', organisation: 'Acme\r\nBcc: x@example.com', email: 'a@example.com', mobile: '+971501234567', package: 'Gold', message: 'Line 1\n<script>' };

it('escapes HTML and keeps the subject on one line', () => {
  const alert = buildTeamAlert(sponsor);
  expect(alert.subject).toBe('New sponsorship enquiry: Acme Bcc: x@example.com');
  expect(alert.html).toContain('A &lt;b&gt;');
  expect(alert.html).toContain('Line 1<br>&lt;script&gt;');
  expect(alert.html).not.toContain('<script>');
});

it('leaves out empty fields', () => {
  expect(buildTeamAlert(sponsor).text).not.toContain('Category');
});
