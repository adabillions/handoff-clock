const test = require("node:test");
const assert = require("node:assert/strict");
const {calculate, DEFAULT_TEAM, localInterval, validTeam, validDate, encode, decode} = require("../clock.js");
const shift = (zone, start, end) => ({zone, start, end});

test("sample team shares two winter hours and three summer hours", () => {
  assert.deepEqual(calculate("2026-01-15", DEFAULT_TEAM).shared, [[840, 960]]);
  assert.deepEqual(calculate("2026-07-15", DEFAULT_TEAM).shared, [[780, 960]]);
});
test("US and UK start daylight time on different weeks", () => {
  assert.deepEqual(calculate("2026-03-16", DEFAULT_TEAM).shared, [[780, 960]]);
});
test("spring forwards and fall repeats through real UTC instants", () => {
  const ny = "America/New_York";
  assert.deepEqual(calculate("2026-03-08", [shift(ny, 120, 180)]).shared, []);
  assert.deepEqual(calculate("2026-11-01", [shift(ny, 60, 120)]).shared, [[300, 420]]);
  assert.deepEqual(calculate("2026-11-01", [shift(ny, 75, 90)]).shared, [[315, 330], [375, 390]]);
  assert.match(localInterval("2026-11-01", [300, 420], ny), /GMT-4.*GMT-5/);
});
test("overnight hours span both ends of a UTC day", () => {
  assert.deepEqual(calculate("2026-05-01", [shift("UTC", 1320, 120)]).shared, [[0,120],[1320,1440]]);
  assert.match(localInterval("2026-05-01", [1320,1440], "UTC"), /01 May.*02 May/);
});
test("quarter-hour offsets and all-day windows", () => {
  assert.deepEqual(calculate("2026-05-01", [shift("Asia/Kathmandu", 540, 600), shift("Europe/London", 0, 0)]).shared, [[195,255]]);
});
test("compact local windows preserve both dates or UTC offsets at a transition", () => {
  assert.equal(localInterval("2026-07-15", [780, 960], "Africa/Lagos", true), "15 Jul · 14:00–17:00 GMT+1");
  assert.match(localInterval("2026-05-01", [1320, 1440], "UTC", true), /01 May.*02 May/);
  assert.match(localInterval("2026-11-01", [300, 420], "America/New_York", true), /GMT-4.*GMT-5/);
});
test("disjoint teams have no shared time", () => {
  assert.deepEqual(calculate("2026-07-15", [shift("UTC",0,60),shift("UTC",120,180)]).shared, []);
});
test("share links round trip and untrusted settings are checked", () => {
  const state = {date: "2028-02-29", team: DEFAULT_TEAM};
  assert.deepEqual(decode("#" + encode(state)), state);
  assert.equal(validDate("2026-02-29"), false);
  assert.equal(validTeam([]), false);
  assert.equal(validTeam([shift("Mars/Moon", 0, 60)]), false);
  assert.equal(validTeam([shift("UTC", 1, 60)]), false);
  assert.equal(decode("day=2026-01-01&team=%7D"), null);
  assert.throws(() => calculate("2026-02-31", DEFAULT_TEAM));
});

test("links from the three-city edition import without depending on picker order", () => {
  const fragment = "#day=2027-05-01&at=45&city0=0-36-68&city1=1-30-61&city2=2-80-16";
  const plan = decode(fragment);
  assert.deepEqual(plan, {date: "2027-05-01", team: [
    shift("America/New_York", 540, 1020),
    shift("Europe/London", 450, 915),
    shift("Africa/Lagos", 1200, 240)
  ]});
  assert.deepEqual(decode(encode(plan) + "&at=45"), plan);
  assert.equal(decode(fragment.replace("2-80", "99-80")), null);
  assert.equal(decode(fragment.replace("2-80", "2-96")), null);
  assert.equal(decode(fragment.replace("city1", "oops")), null);
});
