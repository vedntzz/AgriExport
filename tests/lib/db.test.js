import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { saveRegistration, fetchRegistrations } from '../../lib/db.js';

const { neon, query } = vi.hoisted(() => ({ neon: vi.fn(), query: vi.fn() }));

vi.mock('@neondatabase/serverless', () => ({ neon }));

const record = { audience: 'Delegate', full_name: 'Test Delegate', consent: true };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('DATABASE_URL', 'postgresql://database.example.test/db');
  neon.mockReturnValue({ query });
  query.mockResolvedValue([{ id: 'registration-123' }]);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it('connects using DATABASE_URL', async () => {
  await saveRegistration(record);
  expect(neon).toHaveBeenCalledWith('postgresql://database.example.test/db');
});

it('inserts values as parameters, never inside the SQL text', async () => {
  await saveRegistration({ ...record, full_name: "O'Brien", country: 'Kenya' });
  const [sql, values] = query.mock.calls[0];
  expect(sql).toMatch(/^insert into registrations/);
  expect(sql).not.toContain('Brien');
  expect(sql.match(/\$\d+/g)).toHaveLength(values.length);
  expect(values).toEqual(['Delegate', null, "O'Brien", null, null, null, null, 'Kenya', null, null, null, true]);
});

it('returns the saved registration id for delivery logging', async () => {
  await expect(saveRegistration(record)).resolves.toEqual({ id: 'registration-123' });
});

it('propagates a rejected insert', async () => {
  query.mockRejectedValue(new Error('Insert failed'));
  await expect(saveRegistration(record)).rejects.toThrow('Insert failed');
});

it('fetches registrations newest first without an audience filter', async () => {
  query.mockResolvedValue([record]);
  await expect(fetchRegistrations()).resolves.toEqual([record]);
  expect(query.mock.calls[0][0]).toContain('order by created_at desc');
  expect(query.mock.calls[0][1]).toEqual([null, 1000, 0]);
});

it.each(['Delegate', 'Sponsor'])('filters fetched registrations by %s', async audience => {
  query.mockResolvedValue([record]);
  await fetchRegistrations(audience);
  expect(query.mock.calls[0][1]).toEqual([audience, 1000, 0]);
});

it('fetches additional pages instead of truncating large exports', async () => {
  const page = Array.from({ length: 1000 }, () => record);
  query.mockResolvedValueOnce(page).mockResolvedValueOnce([]);
  await expect(fetchRegistrations()).resolves.toEqual(page);
  expect(query.mock.calls.map(([, values]) => values[2])).toEqual([0, 1000]);
});

it('propagates a rejected fetch', async () => {
  query.mockRejectedValue(new Error('Network unavailable'));
  await expect(fetchRegistrations()).rejects.toThrow('Network unavailable');
});

it('cleans historical Delegate packages when fetching for admin and CSV', async () => {
  query.mockResolvedValue([{ ...record, category: 'Exporter', package: 'Silver', message: 'Stale' }]);
  const [row] = await fetchRegistrations();
  expect(row).not.toHaveProperty('package');
  expect(row).not.toHaveProperty('message');
  expect(row.category).toBe('Exporter');
});

it('cleans historical Sponsor categories while retaining the enquiry', async () => {
  query.mockResolvedValue([{ ...record, audience: 'Sponsor', category: 'Exporter', package: 'Gold', message: 'Hello' }]);
  const [row] = await fetchRegistrations();
  expect(row).not.toHaveProperty('category');
  expect(row).toMatchObject({ package: 'Gold', message: 'Hello' });
});
