import { neon } from '@neondatabase/serverless';
import { normalizeRegistration } from '../public/js/form-validation.js';

const PAGE_SIZE = 1000;
const INSERT_REGISTRATION = `insert into registrations
  (audience, prefix, full_name, designation, mobile, email, organisation, country, category, package, message, consent)
  values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`;
const INSERT_FIELDS = [
  'audience', 'prefix', 'full_name', 'designation', 'mobile', 'email',
  'organisation', 'country', 'category', 'package', 'message', 'consent',
];
const SELECT_PAGE = `select * from registrations where ($1::text is null or audience = $1)
  order by created_at desc, id limit $2 offset $3`;

function database() {
  return neon(process.env.DATABASE_URL);
}

export async function saveRegistration(record) {
  const row = normalizeRegistration({ ...record });
  const [saved] = await database().query(INSERT_REGISTRATION, INSERT_FIELDS.map(field => row[field] ?? null));
  return saved;
}

export async function fetchRegistrations(audience) {
  const sql = database();
  const rows = [];
  let page;
  do {
    page = await sql.query(SELECT_PAGE, [audience ?? null, PAGE_SIZE, rows.length]);
    rows.push(...page);
  } while (page.length === PAGE_SIZE);
  return rows.map(row => normalizeRegistration({ ...row }));
}
