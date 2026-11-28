"use strict";
const {DEFAULT_TEAM, MAX_CITIES, validDate, validTeam, calculate, hhmm, city, localInterval, encode, decode} = HandoffClock;
const $ = id => document.getElementById(id);
let statusTimer;
function confirmCopy(message) {
  clearTimeout(statusTimer);
  $("status").textContent = message;
  statusTimer = setTimeout(() => {
    if ($("status").textContent === message) $("status").textContent = "";
  }, 4000);
}
const teamKey = "handoff-clock/team/v1";
const today = new Date().toISOString().slice(0, 10);
const fallbackZones = ["UTC", "Africa/Lagos", "Africa/Nairobi", "America/Chicago", "America/Los_Angeles", "America/New_York", "America/Sao_Paulo", "Asia/Dubai", "Asia/Kathmandu", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney", "Europe/Berlin", "Europe/London", "Pacific/Auckland"];
const builtInZones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : fallbackZones;
function savedTeam() {
  try {
    const saved = JSON.parse(localStorage.getItem(teamKey));
    if (validTeam(saved)) return saved;
  } catch { /* Storage is optional. */ }
  return DEFAULT_TEAM.map(member => ({...member}));
}
const fromLink = decode(location.hash);
let plan = fromLink || {date: today, team: savedTeam()};
if (location.hash && !fromLink) $("status").textContent = "This planner link could not be read. Showing your local planner.";
const displayDay = date => new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", weekday: "short", day: "numeric", month: "long", year: "numeric"
}).format(new Date(date + "T00:00:00Z"));
function element(tag, cls, label) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (label !== undefined) node.textContent = label;
  return node;
}
function duration(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return (h && m) ? h + "h " + m + "m" : (h ? h + "h" : m + "m");
}
function rangeText(range) { return range.map(hhmm).join("–") + " UTC"; }
function fillBar(bar, intervals, label) {
  bar.replaceChildren();
  for (const [start, end] of intervals) {
    const fill = element("span", "fill");
    fill.style.left = (start / 1440 * 100) + "%";
    fill.style.width = ((end - start) / 1440 * 100) + "%";
    bar.append(fill);
  }
  const text = label + " · " + (intervals.length ? intervals.map(rangeText).join(", ") : "no hours");
  bar.setAttribute("aria-label", text);
  bar.title = text;
}
function render() {
  $("date").value = plan.date;
  $("prev").disabled = plan.date <= "2000-01-01";
  $("next").disabled = plan.date >= "2099-12-31";
  $("add").disabled = plan.team.length >= MAX_CITIES;
  const {rows, shared} = calculate(plan.date, plan.team);
  const chartRows = plan.team.map((member, i) => {
    const row = element("div", "timeline-row");
    const name = element("div", "row-name");
    const hours = member.start === member.end ? "24 hours" : hhmm(member.start) + "–" + hhmm(member.end);
    name.append(element("b", "", city(member.zone)), element("small", "", hours));
    const track = element("div", "track");
    track.setAttribute("role", "img");
    fillBar(track, rows[i], city(member.zone));
    row.append(name, track);
    return row;
  });
  $("rows").replaceChildren(...chartRows);
  fillBar($("shared-bar"), shared, "Shared working hours");
  const minutes = shared.reduce((sum, [start, end]) => sum + end - start, 0);
  $("total").textContent = minutes ? duration(minutes) : "0h";
  $("total").setAttribute("aria-label", minutes + " minutes of shared time");
  const rangeNodes = shared.map(range => {
    const details = element("details");
    details.append(element("summary", "", rangeText(range)));
    const list = element("ul");
    plan.team.forEach(({zone}) => {
      const item = element("li");
      item.append(element("b", "", city(zone)), element("span", "", localInterval(plan.date, range, zone)));
      list.append(item);
    });
    details.append(list);
    return details;
  });
  if (!shared.length) rangeNodes.push(element("p", "", "No common window. Try adjusting a city's working hours."));
  $("ranges").replaceChildren(...rangeNodes);
}
function makeSelect(title, options, current, onChange) {
  const label = element("label", "field");
  label.append(element("span", "", title));
  const select = element("select");
  for (const [value, name] of options) select.add(new Option(name, String(value)));
  select.value = String(current);
  select.addEventListener("change", () => { onChange(select.value); save(); });
  label.append(select);
  return label;
}
function editTeam() {
  const zones = [...new Set([...builtInZones, ...fallbackZones, ...plan.team.map(m => m.zone)])].sort();
  const zoneOptions = zones.map(zone => [zone, zone.replaceAll("_", " ").replaceAll("/", " / ")]);
  const times = Array.from({length: 96}, (_, i) => [i * 15, hhmm(i * 15)]);
  const editors = plan.team.map((member, i) => {
    const row = element("div", "editor");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "City " + (i + 1));
    row.append(makeSelect("Time zone", zoneOptions, member.zone, v => { member.zone = v; }),
      makeSelect("Start", times, member.start, v => { member.start = Number(v); }),
      makeSelect("End", times, member.end, v => { member.end = Number(v); }));
    const remove = element("button", "remove", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove city " + (i + 1));
    remove.title = "Remove city";
    remove.disabled = plan.team.length === 1;
    remove.addEventListener("click", () => {
      plan.team.splice(i, 1); editTeam(); save();
      const nextEditor = $("editors").children[Math.min(i, plan.team.length - 1)];
      nextEditor.querySelector("select").focus();
    });
    row.append(remove);
    return row;
  });
  $("editors").replaceChildren(...editors);
}
function save() {
  try { localStorage.setItem(teamKey, JSON.stringify(plan.team)); } catch { /* Private browsing. */ }
  if (location.hash) {
    try { history.replaceState(null, "", "#" + encode(plan)); } catch { /* Local file run. */ }
  }
  $("status").textContent = "";
  $("manual").hidden = true;
  render();
}
function setDate(value) {
  if (validDate(value)) { plan.date = value; save(); }
  else { $("date").value = plan.date; $("status").textContent = "Choose a date between 2000 and 2099."; }
}
function moveDate(days) {
  const day = new Date(plan.date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + days);
  setDate(day.toISOString().slice(0, 10));
}
function summary() {
  const intervals = calculate(plan.date, plan.team).shared;
  const lines = ["Handoff Clock · " + displayDay(plan.date) + " (UTC day)"];
  if (!intervals.length) lines.push("No shared working hours.");
  for (const range of intervals) {
    lines.push("", rangeText(range));
    plan.team.forEach(({zone}) => lines.push(zone + " · " + localInterval(plan.date, range, zone)));
  }
  return lines.join("\n");
}
async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    $("manual").hidden = true;
    confirmCopy(message);
  } catch {
    $("manual").hidden = false;
    $("manual-label").textContent = "Select and copy the text below.";
    $("manual-text").value = text;
    $("manual-text").focus();
    $("manual-text").select();
  }
}
$("prev").onclick = () => moveDate(-1);
$("next").onclick = () => moveDate(1);
$("date").onchange = e => setDate(e.target.value);
$("copy").onclick = () => copy(summary(), "Handoff summary copied.");
$("share").onclick = () => {
  if (!["http:", "https:"].includes(location.protocol)) {
    copy(summary(), "Handoff summary copied.");
    return;
  }
  const url = new URL(location.href);
  url.search = "";
  url.hash = encode(plan);
  copy(url.toString(), "Planner link copied.");
};
if (location.protocol === "file:") $("share").textContent = "Copy schedule";
$("add").onclick = () => {
  if (plan.team.length >= MAX_CITIES) return;
  const zone = [...fallbackZones, ...builtInZones].find(z => !plan.team.some(m => m.zone === z)) || "UTC";
  plan.team.push({zone, start: 540, end: 1020});
  editTeam(); save();
  $("editors").lastElementChild.querySelector("select").focus();
};
$("dismiss").onclick = () => { $("manual").hidden = true; $("copy").focus(); };
window.addEventListener("hashchange", () => {
  const next = decode(location.hash);
  if (next) { plan = next; editTeam(); render(); $("status").textContent = "Shared planner loaded."; }
  else if (location.hash) $("status").textContent = "This planner link could not be read.";
});
editTeam(); render();
