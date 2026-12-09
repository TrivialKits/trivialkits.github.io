// Run from the repo root:  node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const TZ = require('../time-zone/tz.js');

const DEFAULTS = ['Europe/Vilnius', 'Europe/Copenhagen', 'Asia/Kolkata', 'America/New_York', 'America/Chicago',
  'America/Denver', 'America/Los_Angeles', 'UTC'];
const iso = (ms) => new Date(ms).toISOString().slice(0, 16) + 'Z';

test('offsets follow each zone through the year', () => {
  const jan = Date.UTC(2026, 0, 15, 12), jul = Date.UTC(2026, 6, 15, 12);
  assert.equal(TZ.offsetMinutes('Europe/Vilnius', jan), 120);
  assert.equal(TZ.offsetMinutes('Europe/Vilnius', jul), 180);
  assert.equal(TZ.offsetMinutes('Europe/Copenhagen', jan), 60);
  assert.equal(TZ.offsetMinutes('Europe/Copenhagen', jul), 120);
  assert.equal(TZ.offsetMinutes('America/New_York', jan), -300);
  assert.equal(TZ.offsetMinutes('America/New_York', jul), -240);
  assert.equal(TZ.offsetMinutes('America/Los_Angeles', jan), -480);
  assert.equal(TZ.offsetMinutes('America/Los_Angeles', jul), -420);
  assert.equal(TZ.offsetMinutes('Asia/Kolkata', jan), 330);
  assert.equal(TZ.offsetMinutes('Asia/Kolkata', jul), 330);
  assert.equal(TZ.offsetMinutes('UTC', jul), 0);
});

test('offset labels, including half and quarter hours', () => {
  assert.equal(TZ.offsetLabel(0), 'UTC');
  assert.equal(TZ.offsetLabel(120), 'UTC+2');
  assert.equal(TZ.offsetLabel(330), 'UTC+5:30');
  assert.equal(TZ.offsetLabel(345), 'UTC+5:45');
  assert.equal(TZ.offsetLabel(-300), 'UTC-5');
  assert.equal(TZ.offsetLabel(-210), 'UTC-3:30');
});

test('a normal time converts to the right instant', () => {
  const r = TZ.zonedToInstant(2026, 1, 15, 14, 30, 'Europe/Vilnius');
  assert.equal(r.status, 'ok');
  assert.equal(iso(r.ms), '2026-01-15T12:30Z');
  const k = TZ.describe('Asia/Kolkata', r.ms, 'Europe/Vilnius');
  assert.equal(k.time, '18:00');
  assert.equal(k.offset, 'UTC+5:30');
});

test('spring forward: a time that does not exist is flagged and moved past the jump', () => {
  // Vilnius clocks go 03:00 -> 04:00 on 29 Mar 2026
  const v = TZ.zonedToInstant(2026, 3, 29, 3, 30, 'Europe/Vilnius');
  assert.equal(v.status, 'gap');
  assert.equal(TZ.describe('Europe/Vilnius', v.ms, 'Europe/Vilnius').time, '04:30');
  // New York clocks go 02:00 -> 03:00 on 8 Mar 2026
  const n = TZ.zonedToInstant(2026, 3, 8, 2, 30, 'America/New_York');
  assert.equal(n.status, 'gap');
  assert.equal(TZ.describe('America/New_York', n.ms, 'America/New_York').time, '03:30');
  // the times either side are fine
  assert.equal(TZ.zonedToInstant(2026, 3, 29, 2, 59, 'Europe/Vilnius').status, 'ok');
  assert.equal(TZ.zonedToInstant(2026, 3, 29, 4, 0, 'Europe/Vilnius').status, 'ok');
});

test('fall back: a time that happens twice is flagged and the first one is used', () => {
  // Vilnius clocks go 04:00 -> 03:00 on 25 Oct 2026, so 03:30 happens twice
  const v = TZ.zonedToInstant(2026, 10, 25, 3, 30, 'Europe/Vilnius');
  assert.equal(v.status, 'ambiguous');
  assert.equal(iso(v.ms), '2026-10-25T00:30Z');           // first pass, still summer time (UTC+3)
  assert.equal(TZ.offsetMinutes('Europe/Vilnius', v.ms), 180);
  // New York clocks go 02:00 -> 01:00 on 1 Nov 2026, so 01:30 happens twice
  const n = TZ.zonedToInstant(2026, 11, 1, 1, 30, 'America/New_York');
  assert.equal(n.status, 'ambiguous');
  assert.equal(iso(n.ms), '2026-11-01T05:30Z');
});

test('date rolls over in both directions', () => {
  const r = TZ.zonedToInstant(2026, 12, 31, 23, 0, 'Europe/Vilnius');
  assert.equal(TZ.describe('Asia/Kolkata', r.ms, 'Europe/Vilnius').dayShift, 1);
  assert.equal(TZ.describe('Asia/Kolkata', r.ms, 'Europe/Vilnius').date, 'Fri 1 Jan 2027');
  assert.equal(TZ.describe('America/Los_Angeles', r.ms, 'Europe/Vilnius').dayShift, 0);
  const early = TZ.zonedToInstant(2026, 6, 10, 1, 0, 'Europe/Vilnius');
  assert.equal(TZ.describe('America/New_York', early.ms, 'Europe/Vilnius').dayShift, -1);
  assert.equal(TZ.shiftText(1), 'Next day');
  assert.equal(TZ.shiftText(-1), 'Previous day');
  assert.equal(TZ.shiftText(0), '');
});

test('clocks-change flag lands on the right local date', () => {
  const day = (y, m, d, zone) => TZ.clocksChangeOn(zone, { y, mo: m, d });
  assert.equal(day(2026, 3, 29, 'Europe/Vilnius'), true);
  assert.equal(day(2026, 3, 28, 'Europe/Vilnius'), false);
  assert.equal(day(2026, 3, 30, 'Europe/Vilnius'), false);
  assert.equal(day(2026, 10, 25, 'Europe/Copenhagen'), true);
  assert.equal(day(2026, 3, 8, 'America/New_York'), true);
  assert.equal(day(2026, 11, 1, 'America/Los_Angeles'), true);
  assert.equal(day(2026, 3, 8, 'Europe/Vilnius'), false);
  assert.equal(day(2026, 3, 29, 'Asia/Kolkata'), false);
  assert.equal(day(2026, 3, 29, 'UTC'), false);
});

test('every row of every day of 2026 shows the same instant, in all default zones', () => {
  for (const source of DEFAULTS) {
    for (let day = 0; day < 365; day++) {
      const base = new Date(Date.UTC(2026, 0, 1 + day));
      for (const hour of [0, 9, 23]) {
        const r = TZ.zonedToInstant(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), hour, 0, source);
        for (const zone of DEFAULTS) {
          const row = TZ.describe(zone, r.ms, source);
          // Independent check: ask Intl directly for that instant in that zone.
          const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })
            .format(new Date(r.ms));
          assert.equal(row.time, parts, `${source} ${base.toISOString().slice(0, 10)} ${hour}:00 -> ${zone}`);
          // Round trip: the row's wall time maps back to the same instant (or its twin, in a repeated hour).
          const [y, m, d] = row.dateKey.split('-').map(Number), [h, mi] = row.time.split(':').map(Number);
          const back = TZ.zonedToInstant(y, m, d, h, mi, zone);
          if (back.status === 'ok') assert.equal(back.ms, r.ms, `round trip ${zone}`);
          else assert.ok(Math.abs(back.ms - r.ms) <= 3600000, `round trip near a clock change ${zone}`);
        }
      }
    }
  }
});

test('invalid zone names are rejected', () => {
  assert.equal(TZ.isValidZone('Europe/Vilnius'), true);
  assert.equal(TZ.isValidZone('Mars/Olympus_Mons'), false);
  assert.equal(TZ.isValidZone(''), false);
});

test('summary is plain text with day shifts and clock changes in words', () => {
  const r = TZ.zonedToInstant(2026, 12, 31, 23, 0, 'Europe/Vilnius');
  const rows = ['Europe/Vilnius', 'Asia/Kolkata'].map((z) => TZ.describe(z, r.ms, 'Europe/Vilnius'));
  const text = TZ.summary(rows, 'Europe/Vilnius');
  assert.match(text, /^Meeting time\nVilnius, Lithuania: Thu 31 Dec 2026, 23:00 \(UTC\+2\)\nKolkata, India: Fri 1 Jan 2027, 02:30 \(UTC\+5:30\) - next day$/);
  assert.ok(!text.includes('—'));
});
