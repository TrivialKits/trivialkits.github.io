/* Time zone maths for the Meeting Time Zone Converter.
   Uses Intl and IANA zone names only. No fixed offsets stand in for zones, no libraries.
   Works in the browser (window.TZ) and in Node (require) so it can be tested. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TZ = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var DAY = 86400000;
  var dtfCache = {};

  function dtf(zone) {
    if (!dtfCache[zone]) {
      dtfCache[zone] = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone, hourCycle: 'h23',
        year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
      });
    }
    return dtfCache[zone];
  }

  function isValidZone(zone) {
    try { new Intl.DateTimeFormat('en-GB', { timeZone: zone }); return true; } catch (e) { return false; }
  }

  // Minutes east of UTC that the zone uses at this instant (ms since epoch).
  function offsetMinutes(zone, ms) {
    var p = {}, parts = dtf(zone).formatToParts(new Date(ms));
    for (var i = 0; i < parts.length; i++) if (parts[i].type !== 'literal') p[parts[i].type] = parseInt(parts[i].value, 10);
    var asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return Math.round((asUTC - Math.floor(ms / 1000) * 1000) / 60000);
  }

  // Wall-clock time in a zone -> the real instant.
  // status: 'ok'; 'ambiguous' (clocks go back, the time happens twice: the first one is returned);
  //         'gap' (clocks jump forward, the time does not exist: the moment just after the jump is returned).
  function zonedToInstant(y, mo, d, h, mi, zone) {
    var guess = Date.UTC(y, mo - 1, d, h, mi);
    var offs = [offsetMinutes(zone, guess - DAY), offsetMinutes(zone, guess + DAY)];
    if (offs[0] === offs[1]) offs.pop();
    var valid = [], i, inst;
    for (i = 0; i < offs.length; i++) {
      inst = guess - offs[i] * 60000;
      if (offsetMinutes(zone, inst) === offs[i]) valid.push(inst);
    }
    if (valid.length === 0) return { ms: guess - offs[0] * 60000, status: 'gap' };
    if (valid.length === 1) return { ms: valid[0], status: 'ok' };
    return { ms: Math.min(valid[0], valid[1]), status: 'ambiguous' };
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Local calendar and clock fields in a zone at an instant.
  function localFields(zone, ms) {
    var off = offsetMinutes(zone, ms);
    var d = new Date(ms + off * 60000);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay(), off: off };
  }

  function offsetLabel(off) {
    if (off === 0) return 'UTC';
    var a = Math.abs(off), h = Math.floor(a / 60), m = a % 60;
    return 'UTC' + (off < 0 ? '-' : '+') + h + (m ? ':' + pad(m) : '');
  }

  function dayNumber(f) { return Math.round(Date.UTC(f.y, f.mo - 1, f.d) / DAY); }

  // Do the clocks change in this zone during this local calendar day?
  function clocksChangeOn(zone, f) {
    var a = zonedToInstant(f.y, f.mo, f.d, 0, 0, zone).ms;
    var next = new Date(Date.UTC(f.y, f.mo - 1, f.d + 1));
    var b = zonedToInstant(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 0, 0, zone).ms;
    return offsetMinutes(zone, a) !== offsetMinutes(zone, b);
  }

  // Everything one result row needs. sourceZone is used to say "next day" or "previous day".
  function describe(zone, ms, sourceZone) {
    var f = localFields(zone, ms), s = localFields(sourceZone, ms);
    return {
      zone: zone,
      time: pad(f.h) + ':' + pad(f.mi),
      date: WEEKDAYS[f.wd] + ' ' + f.d + ' ' + MONTHS[f.mo - 1] + ' ' + f.y,
      dateKey: f.y + '-' + pad(f.mo) + '-' + pad(f.d),
      offsetMin: f.off,
      offset: offsetLabel(f.off),
      dayShift: dayNumber(f) - dayNumber(s),
      clocksChange: clocksChangeOn(zone, f)
    };
  }

  var NAMES = {
    'Europe/Vilnius': 'Vilnius, Lithuania',
    'Europe/Copenhagen': 'Copenhagen, Denmark',
    'Asia/Kolkata': 'Kolkata, India',
    'America/New_York': 'New York, US',
    'America/Chicago': 'Chicago, US',
    'America/Denver': 'Denver, US',
    'America/Los_Angeles': 'Los Angeles, US',
    'UTC': 'UTC'
  };

  function cityName(zone) {
    if (NAMES[zone]) return NAMES[zone];
    var last = zone.split('/').pop();
    return last.replace(/_/g, ' ');
  }

  function shiftText(n) {
    if (n === 0) return '';
    var a = Math.abs(n);
    return (n > 0 ? 'Next day' : 'Previous day') + (a > 1 ? ' (' + a + ' days)' : '');
  }

  // Plain-text schedule for pasting into a chat or invite.
  function summary(rows, sourceZone) {
    var lines = ['Meeting time'];
    rows.forEach(function (r) {
      var extra = [];
      if (r.dayShift !== 0) extra.push(shiftText(r.dayShift).toLowerCase());
      if (r.clocksChange) extra.push('clocks change in this country on this date');
      lines.push(cityName(r.zone) + ': ' + r.date + ', ' + r.time + ' (' + r.offset + ')' + (extra.length ? ' - ' + extra.join(', ') : ''));
    });
    return lines.join('\n');
  }

  return {
    isValidZone: isValidZone, offsetMinutes: offsetMinutes, zonedToInstant: zonedToInstant,
    localFields: localFields, offsetLabel: offsetLabel, clocksChangeOn: clocksChangeOn,
    describe: describe, cityName: cityName, shiftText: shiftText, summary: summary
  };
});
