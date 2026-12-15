(function (root) {
  "use strict";
  const STEP = 15;
  const SLOTS = 24 * 60 / STEP;
  const MAX_CITIES = 8;
  const DEFAULT_TEAM = [
    { zone: "Africa/Lagos", start: 540, end: 1020 },
    { zone: "Europe/London", start: 540, end: 1020 },
    { zone: "America/New_York", start: 540, end: 1020 }
  ];
  const clockFormats = new Map();

  function clockFormat(zone) {
    if (!clockFormats.has(zone)) {
      clockFormats.set(zone, new Intl.DateTimeFormat("en-GB", {
        timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }));
    }
    return clockFormats.get(zone);
  }

  function validDate(value) {
    if (typeof value !== "string" || !/^(?:19|20)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function validTeam(team) {
    if (!Array.isArray(team) || team.length < 1 || team.length > MAX_CITIES) return false;
    return team.every(member => {
      if (!member || typeof member.zone !== "string" || member.zone.length > 80) return false;
      try { clockFormat(member.zone); } catch { return false; }
      const legal = n => Number.isInteger(n) && n >= 0 && n < 1440 && n % STEP === 0;
      return legal(member.start) && legal(member.end);
    });
  }

  function withinWindow(minute, start, end) {
    if (start === end) return true;
    return start < end ? minute >= start && minute < end : minute >= start || minute < end;
  }

  // Always step through real UTC instants, including both occurrences of a repeated local hour.
  function ranges(flags) {
    const intervals = [];
    let start = null;
    for (let i = 0; i <= flags.length; i++) {
      if (flags[i] && start === null) start = i * STEP;
      if (!flags[i] && start !== null) {
        intervals.push([start, i * STEP]);
        start = null;
      }
    }
    return intervals;
  }

  function calculate(date, team) {
    if (!validDate(date) || !validTeam(team)) throw new RangeError("Invalid date or team.");
    const base = Date.parse(date + "T00:00:00Z");
    const flags = team.map(({zone, start, end}) => {
      const fmt = clockFormat(zone);
      return Array.from({length: SLOTS}, (_, slot) => {
        const [h, m] = fmt.format(base + slot * STEP * 60000).split(":").map(Number);
        return withinWindow(h * 60 + m, start, end);
      });
    });
    const shared = ranges(Array.from({length: SLOTS}, (_, slot) => flags.every(row => row[slot])));
    return { rows: flags.map(ranges), shared };
  }

  function hhmm(minute) {
    return String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
  }

  function city(zone) {
    return zone.split("/").at(-1).replaceAll("_", " ");
  }

  function localInterval(date, range, zone, compact = false) {
    const start = Date.parse(date + "T00:00:00Z");
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
      hourCycle: "h23", timeZoneName: "shortOffset"
    });
    const endpoints = range.map(minute => start + minute * 60000);
    if (compact) {
      const [a, b] = endpoints.map(instant => Object.fromEntries(
        fmt.formatToParts(instant).map(part => [part.type, part.value])
      ));
      if (a.day === b.day && a.month === b.month && a.timeZoneName === b.timeZoneName) {
        return a.day + " " + a.month + " · " + a.hour + ":" + a.minute + "–" + b.hour + ":" + b.minute + " " + a.timeZoneName;
      }
    }
    return endpoints.map(instant => fmt.format(instant)).join(" → ");
  }

  function encode(state) {
    return new URLSearchParams({day: state.date, team: JSON.stringify(state.team)}).toString();
  }

  // The first portfolio edition used fixed indices and 15-minute slots.
  // Keep this order independent of the live time zone picker.
  const portfolioZones = "America/New_York Europe/London Africa/Lagos Africa/Accra Africa/Cairo Africa/Casablanca Africa/Johannesburg Africa/Nairobi Africa/Dakar Africa/Kigali Africa/Addis_Ababa America/Chicago America/Denver America/Los_Angeles America/Phoenix America/Toronto America/Vancouver America/Mexico_City America/Sao_Paulo America/Lima America/Bogota America/Argentina/Buenos_Aires America/Anchorage Pacific/Honolulu Asia/Shanghai Asia/Tokyo Asia/Seoul Asia/Manila Asia/Kolkata Asia/Kathmandu Asia/Karachi Asia/Singapore Asia/Dubai Asia/Bangkok Asia/Hong_Kong Asia/Jakarta Asia/Dhaka Asia/Riyadh Asia/Taipei Europe/Berlin Europe/Lisbon Europe/Paris Europe/Zurich Europe/Madrid Europe/Amsterdam Europe/Athens Europe/Dublin Europe/Rome Europe/Warsaw Europe/Istanbul Europe/Stockholm Europe/Prague Atlantic/Reykjavik Australia/Sydney Australia/Melbourne Australia/Perth Australia/Adelaide Pacific/Auckland UTC".split(" ");

  function legacyTeam(params) {
    return [0, 1, 2].map(i => {
      const raw = params.get("city" + i);
      if (!/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(raw)) return null;
      const [index, start, end] = raw.split("-").map(Number);
      return {zone: portfolioZones[index], start: start * STEP, end: end * STEP};
    });
  }

  function decode(fragment) {
    if (!fragment || fragment.length > 9000) return null;
    try {
      const p = new URLSearchParams(fragment.replace(/^#/, ""));
      const date = p.get("day");
      const team = p.has("team") ? JSON.parse(p.get("team")) : legacyTeam(p);
      return validDate(date) && validTeam(team) ? {date, team} : null;
    } catch { return null; }
  }

  const api = {STEP, MAX_CITIES, DEFAULT_TEAM, validDate, validTeam, hhmm, city, localInterval, calculate, encode, decode};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HandoffClock = api;
})(globalThis);
