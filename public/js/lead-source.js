export const LEAD_SOURCE_FIELDS = ['partner_code', 'utm_source', 'utm_medium', 'utm_campaign', 'referrer'];

const VALUE_PATTERN = /^[a-z0-9][a-z0-9 ._-]{0,79}$/;

function cleanValue(value) {
  const text = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return VALUE_PATTERN.test(text) ? text : '';
}

// A bad tag must never block a registration, so unusable values are dropped, not reported.
export function cleanLeadSource(body) {
  for (const field of LEAD_SOURCE_FIELDS) {
    if (!Object.hasOwn(body, field)) continue;
    const value = cleanValue(body[field]);
    if (value) body[field] = value;
    else delete body[field];
  }
  return body;
}

function referrerHost(referrer, pageHost) {
  try {
    const host = new URL(referrer).hostname;
    return host === pageHost ? '' : host.replace(/^www\./, '');
  } catch { return ''; }
}

export function readLeadSource(pageUrl, referrer) {
  const { searchParams, hostname } = new URL(pageUrl);
  return cleanLeadSource({
    partner_code: searchParams.get('ref'),
    utm_source: searchParams.get('utm_source'),
    utm_medium: searchParams.get('utm_medium'),
    utm_campaign: searchParams.get('utm_campaign'),
    referrer: referrerHost(referrer, hostname),
  });
}

export function describeLeadSource(record) {
  if (record.partner_code) return `Partner: ${record.partner_code}`;
  const campaign = [record.utm_source, record.utm_medium, record.utm_campaign].filter(Boolean).join(' / ');
  return campaign || record.referrer || '';
}
