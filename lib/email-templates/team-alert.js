import { escapeHtml } from './escape-html.js';
import { describeLeadSource } from '../../public/js/lead-source.js';

const FIELDS = [
  ['Type', 'audience'], ['Prefix', 'prefix'], ['Name', 'full_name'], ['Designation', 'designation'],
  ['Organisation', 'organisation'], ['Country', 'country'], ['Email', 'email'], ['Mobile', 'mobile'],
  ['Category', 'category'], ['Package', 'package'], ['Message', 'message'],
];

function singleLine(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

export function buildTeamAlert(record) {
  const rows = FIELDS.filter(([, field]) => record[field]).map(([label, field]) => [label, String(record[field])]);
  const source = describeLeadSource(record);
  if (source) rows.push(['Came from', source]);
  const kind = record.audience === 'Sponsor' ? 'sponsorship enquiry' : 'delegate registration';
  const intro = `New ${kind} from the AgriXport India 2027 website. To respond, write to the email address below; replying to this alert does not reach them.`;
  const html = `<p>${intro}</p>${rows.map(([label, value]) => `<p><strong>${label}:</strong> ${escapeHtml(value).replace(/\n/g, '<br>')}</p>`).join('')}`;
  return {
    subject: `New ${kind}: ${singleLine(record.organisation)}`,
    html: `<!doctype html><html lang="en"><body style="font-family:Arial,sans-serif;font-size:16px;color:#222222">${html}</body></html>`,
    text: [intro, ...rows.map(([label, value]) => `${label}: ${value}`)].join('\n\n'),
  };
}
