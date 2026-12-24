import { neon } from '@neondatabase/serverless';
import { normalizeRegistration } from '../public/js/form-validation.js';
import { LEAD_SOURCE_FIELDS } from '../public/js/lead-source.js';

const PAGE_SIZE = 1000;
const UNDEFINED_COLUMN = '42703';
const INSERT_FIELDS = [
  'audience', 'prefix', 'full_name', 'designation', 'mobile', 'email',
  'organisation', 'country', 'category', 'package', 'message', 'consent',
];
const SELECT_PAGE = `select * from registrations where ($1::text is null or audience = $1)
  order by created_at desc, id limit $2 offset $3`;

function database() {
  return neon(process.env.DATABASE_URL);
}

async function insertRow(sql, row, fields) {
  const placeholders = fields.map((_, index) => `$${index + 1}`).join(', ');
  const statement = `insert into registrations (${fields.join(', ')}) values (${placeholders}) returning id`;
  const [saved] = await sql.query(statement, fields.map(field => row[field] ?? null));
  return saved;
}

// Until db/add-lead-source.sql has run, the registration is kept and only its source is lost.
export async function saveRegistration(record) {
  const row = normalizeRegistration({ ...record });
  const sql = database();
  const sourceFields = LEAD_SOURCE_FIELDS.filter(field => row[field]);
  try { return await insertRow(sql, row, [...INSERT_FIELDS, ...sourceFields]); }
  catch (error) {
    if (!sourceFields.length || error?.code !== UNDEFINED_COLUMN) throw error;
    console.error('Lead source not saved: run db/add-lead-source.sql');
    return insertRow(sql, row, INSERT_FIELDS);
  }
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
