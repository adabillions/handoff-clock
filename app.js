"use strict";

const {
  DEFAULT_TEAM,
  MAX_CITIES,
  STEP,
  validDate,
  validTeam,
  calculate,
  hhmm,
  city,
  localInterval,
  encode,
  decode,
} = HandoffClock;
const $ = (id) => document.getElementById(id);
const teamKey = "handoff-clock/team/v1";
const today = () => new Date().toISOString().slice(0, 10);
const isHosted = ["http:", "https:"].includes(location.protocol);
const colors = [
  ["#ffae7d", "#f489a0"],
  ["#ac98ff", "#8269e5"],
  ["#80dfdd", "#58acd8"],
  ["#ffd778", "#ffb452"],
  ["#89e6ac", "#40b891"],
  ["#eba2ee", "#c378e5"],
  ["#87c7ff", "#6885ff"],
  ["#f8a5bb", "#ea6794"],
];
const fallbackZones = [
  "UTC",
  "Africa/Lagos",
  "Africa/Nairobi",
  "America/Chicago",
  "America/Los_Angeles",
  "America/New_York",
  "America/Sao_Paulo",
  "Asia/Dubai",
  "Asia/Kathmandu",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/Berlin",
  "Europe/London",
  "Pacific/Auckland",
];
const zones = Intl.supportedValuesOf?.("timeZone") || [];
const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
let plan, slot, shared, rows, editing, noticeTimer, skyFrame, clocks;

function element(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function notify(message) {
  clearTimeout(noticeTimer);
  $("status").textContent = message;
  noticeTimer = setTimeout(() => {
    $("status").textContent = "";
  }, 4200);
}
function savedTeam() {
  try {
    const team = JSON.parse(localStorage.getItem(teamKey));
    if (validTeam(team)) return team;
  } catch {
    /* Storage is optional. */
  }
  return DEFAULT_TEAM.map((member) => ({ ...member }));
}
function fragment() {
  return "#" + encode(plan) + "&at=" + slot;
}
function syncLink() {
  if (location.hash && isHosted) {
    try {
      history.replaceState(null, "", fragment());
    } catch {
      /* Sharing still works. */
    }
  }
}
function readPlan() {
  const linked = decode(location.hash);
  const at = new URLSearchParams(location.hash.slice(1)).get("at");
  plan = linked || { date: today(), team: savedTeam() };
  slot = linked && /^\d{1,2}$/.test(at) && +at < 96 ? +at : 58;
  if (location.hash && !linked) notify("This link was unreadable. Showing your saved planner.");
  render(!linked || at === null);
}
function updateTeam() {
  try {
    localStorage.setItem(teamKey, JSON.stringify(plan.team));
  } catch {
    /* Optional. */
  }
  render(true);
  syncLink();
}
function setDate(date) {
  if (validDate(date)) {
    plan.date = date;
    render(true);
    syncLink();
  } else {
    $("date").value = plan.date;
    notify("Choose a valid date between 1900 and 2099.");
  }
}
function duration(minutes) {
  const h = Math.floor(minutes / 60),
    m = minutes % 60;
  return h && m ? h + "h " + m + "m" : h ? h + "h" : m + "m";
}
function rangeText(range) {
  return range.map(hhmm).join(" – ");
}
function dot(i) {
  const swatch = element("i", "dot");
  swatch.style.setProperty("--hue", colors[i][0]);
  return swatch;
}

function renderCities() {
  const count = plan.team.length;
  const names = [...new Set([...zones, ...fallbackZones, ...plan.team.map((m) => m.zone)])];
  names.sort((a, b) => city(a).localeCompare(city(b)));
  const picker = element("select");
  for (const zone of names) {
    const label = zone.includes("/") ? city(zone) + " · " + zone.split("/")[0] : zone;
    picker.add(new Option(label, zone));
  }
  $("zone").replaceChildren(...Array.from(picker.options, (o) => o.cloneNode(true)));
  const group = $("clocks");
  group.classList.toggle("many", count > 3);
  group.classList.toggle("four", count === 4);
  group.classList.toggle("large", count > 6);
  group.style.setProperty("--columns", count > 4 ? Math.ceil(count / 2) : count);
  group.replaceChildren();
  $("labels").replaceChildren();
  clocks = plan.team.map(({ zone, start, end }, i) => {
    const clock = element("div");
    const label = element("label", "city");
    const select = picker.cloneNode(true);
    select.id = "c" + i;
    select.value = zone;
    select.setAttribute("aria-label", "City " + (i + 1));
    select.onchange = () => {
      plan.team[i].zone = select.value;
      updateTeam();
      $(select.id).focus({ preventScroll: true });
    };
    label.innerHTML = '<span></span><svg aria-hidden="true"><use href="#down"/></svg>';
    label.firstChild.textContent = city(zone);
    label.title = zone;
    label.append(select);
    const time = element("div", "clock");
    const info = element("div", "info");
    const day = element("span", "day"),
      offset = element("span");
    info.append(day, element("span", "sep", "  ·  "), offset);
    clock.append(label, time, info);
    group.append(clock);

    const hours = start === end ? "24 hours" : rangeText([start, end]);
    const button = element("button");
    button.id = "l" + i;
    button.setAttribute("aria-label", "Edit " + city(zone) + ", " + hours);
    button.setAttribute("aria-haspopup", "dialog");
    button.title = "Edit city and local hours";
    button.innerHTML = '<svg aria-hidden="true"><use href="#edit"/></svg>';
    button.prepend(dot(i), element("strong", "", city(zone)), element("small", "", hours));
    button.onclick = () => edit(i);
    $("labels").append(button);
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      day: "numeric",
      month: "short",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "shortOffset",
    });
    return { time, day, offset, format };
  });
  $("add").disabled = count >= MAX_CITIES;
  $("add").textContent = count >= MAX_CITIES ? "8 cities added" : "+ Add city";
}

function segments(target, intervals, cls) {
  for (const [start, end] of intervals) {
    const band = element("div", cls);
    band.style.left = (start / 1440) * 100 + "%";
    band.style.width = ((end - start) / 1440) * 100 + "%";
    target.append(band);
  }
}
function render(snap) {
  $("date").value = plan.date;
  $("date-text").textContent = calendar.format(Date.parse(plan.date));
  $("prev").disabled = plan.date === "1900-01-01";
  $("next").disabled = plan.date === "2099-12-31";
  $("today").disabled = plan.date === today();
  ({ rows, shared } = calculate(plan.date, plan.team));
  // Preserve the selected instant when possible. A new plan should open inside its shared window.
  if (snap && shared.length && !shared.some(([a, b]) => slot * STEP >= a && slot * STEP < b)) {
    slot = shared[0][0] / STEP;
  }
  const total = shared.reduce((sum, [a, b]) => sum + b - a, 0);
  $("overlap").textContent = total ? duration(total) + " of overlap" : "No shared hours";
  $("when").textContent = total ? shared.map(rangeText).join(" / ") + " UTC" : "Try different working hours.";
  $("local").hidden = !total;
  $("bands").replaceChildren();
  rows.forEach((row, i) => {
    const track = element("div", "track");
    track.setAttribute("role", "img");
    track.setAttribute(
      "aria-label",
      city(plan.team[i].zone) + " · " + (row.length ? row.map(rangeText).join(", ") + " UTC" : "no hours"),
    );
    track.style.setProperty("--hue", colors[i][0]);
    track.style.setProperty("--end", colors[i][1]);
    segments(track, row, "run");
    $("bands").append(track);
  });
  segments($("bands"), shared, "shared");
  // Date changes don't require rebuilding hundreds of time zone options.
  if ($("clocks").dataset.team !== JSON.stringify(plan.team)) {
    renderCities();
    $("clocks").dataset.team = JSON.stringify(plan.team);
  }
  preview();
}

function preview() {
  const instant = Date.parse(plan.date) + slot * STEP * 60000;
  const text = hhmm(slot * STEP) + " UTC";
  const speech = [text];
  let skyHour;
  clocks.forEach(({ time, day, offset, format }, i) => {
    const p = Object.fromEntries(format.formatToParts(instant).map((v) => [v.type, v.value]));
    time.textContent = p.hour + ":" + p.minute;
    day.textContent = p.weekday + ", " + p.month + " " + p.day;
    offset.textContent = p.timeZoneName.replace("GMT", "UTC").replace("-", "−");
    speech.push(city(plan.team[i].zone) + " " + time.textContent);
    if (!i) skyHour = +p.hour + Number(p.minute) / 60;
  });
  const slider = $("scrub"),
    needle = $("needle"),
    tip = needle.firstElementChild;
  slider.value = slot;
  slider.setAttribute("aria-valuetext", speech.join(", "));
  needle.style.left = (slot / 96) * 100 + "%";
  tip.textContent = text;
  const w = $("bands").offsetWidth,
    x = (w * slot) / 96;
  tip.style.transform =
    "translateX(" + Math.max(-x - 10, Math.min(-tip.offsetWidth / 2, w - x - tip.offsetWidth + 10)) + "px)";
  const box = tip.getBoundingClientRect();
  for (const item of $("axis").children) {
    const b = item.getBoundingClientRect();
    item.style.visibility = b.left < box.right + 4 && b.right > box.left - 4 ? "hidden" : "";
  }
  if (!$("sky").getContext("2d")) return;
  cancelAnimationFrame(skyFrame);
  skyFrame = requestAnimationFrame(() => paintSky(skyHour));
}

function edit(i) {
  editing = i;
  const add = i === plan.team.length;
  const zone = [...fallbackZones, ...zones].find((z) => !plan.team.some((m) => m.zone === z)) || "UTC";
  const member = plan.team[i] || { zone, start: 540, end: 1020 };
  $("editor-title").textContent = add ? "Add a city" : "Edit working hours";
  $("zone").value = member.zone;
  $("start").value = member.start;
  $("end").value = member.end;
  $("remove").hidden = add || plan.team.length === 1;
  $("hours").showModal();
}

function showDetail(title) {
  $("detail-title").textContent = title;
  $("detail-body").replaceChildren();
  $("detail").showModal();
  $("detail").scrollTop = 0;
  return $("detail-body");
}
function localTimes() {
  const body = showDetail("Shared hours");
  for (const range of shared) {
    const list = element("ul");
    body.append(element("h3", "", rangeText(range) + " UTC"), list);
    plan.team.forEach(({ zone }, i) => {
      const item = element("li"),
        name = element("strong", "", city(zone));
      name.prepend(dot(i));
      item.append(name, element("span", "", localInterval(plan.date, range, zone, true)));
      list.append(item);
    });
  }
}
function showDial() {
  const body = showDetail("24-hour clock");
  const dial = element("div", "rings");
  dial.setAttribute("aria-hidden", "true");
  const lanes = [shared, ...rows],
    spacing = Math.min(7, 30 / lanes.length);
  lanes.forEach((lane, i) => {
    const arc = element("div", "arc"),
      color = i ? colors[i - 1][0] : "#fff";
    const inset = 2 + i * spacing;
    const stops = ["#373456 0turn"];
    for (const [a, b] of lane) {
      stops.push(
        "#373456 " + a / 1440 + "turn",
        color + " " + a / 1440 + "turn",
        color + " " + b / 1440 + "turn",
        "#373456 " + b / 1440 + "turn",
      );
    }
    arc.style.inset = inset + "%";
    arc.style.setProperty("--width", ((spacing * 0.76) / (50 - inset)) * 100 + "%");
    arc.style.background = "conic-gradient(" + stops.join(",") + ")";
    dial.append(arc);
  });
  const center = element("strong", "", hhmm(slot * STEP));
  center.append(element("small", "", "UTC"));
  dial.append(
    center,
    element("span", "north", "00"),
    element("span", "east", "06"),
    element("span", "south", "12"),
    element("span", "west", "18"),
  );
  const list = element("ul");
  lanes.forEach((ranges, i) => {
    const item = element("li"),
      name = element("strong", "", i ? city(plan.team[i - 1].zone) : "Everyone");
    const swatch = i ? dot(i - 1) : element("i", "dot");
    if (!i) swatch.style.setProperty("--hue", "#fff");
    name.prepend(swatch);
    item.append(name, element("span", "", ranges.map(rangeText).join(" / ") || "No shared hours"));
    list.append(item);
  });
  body.append(
    dial,
    element(
      "p",
      "",
      "Read clockwise from midnight UTC. The outer ring shows shared hours, followed by each city in order.",
    ),
    list,
  );
}

function summary() {
  const lines = ["Handoff Clock · " + calendar.format(Date.parse(plan.date)) + " (UTC day)"];
  if (!shared.length) lines.push("No shared working hours.");
  for (const range of shared) {
    lines.push("", rangeText(range) + " UTC");
    for (const { zone } of plan.team) lines.push(zone + " · " + localInterval(plan.date, range, zone));
  }
  lines.push("", "Selected time · " + hhmm(slot * STEP) + " UTC");
  clocks.forEach(({ time, day, offset }, i) =>
    lines.push(
      city(plan.team[i].zone) + " · " + day.textContent + " · " + time.textContent + " " + offset.textContent,
    ),
  );
  return lines.join("\n");
}
async function copy(text, confirmation) {
  try {
    await navigator.clipboard.writeText(text);
    notify(confirmation);
  } catch {
    const t = $("manual").querySelector("textarea");
    t.value = text;
    $("manual").showModal();
    t.select();
  }
}

$("axis").replaceChildren(
  ...Array.from({ length: 9 }, (_, i) => {
    const tick = element("span", "", String(i * 3).padStart(2, "0"));
    tick.style.left = 12.5 * i + "%";
    return tick;
  }),
);
for (const id of ["start", "end"]) {
  for (let t = 0; t < 1440; t += STEP) $(id).add(new Option(hhmm(t), t));
}
$("hours-form").onsubmit = (event) => {
  event.preventDefault();
  const member = { zone: $("zone").value, start: +$("start").value, end: +$("end").value };
  if (!validTeam([member])) return;
  plan.team[editing] = member;
  $("hours").close();
  updateTeam();
  $("l" + editing).focus({ preventScroll: true });
};
$("remove").onclick = () => {
  if (plan.team.length < 2) return;
  plan.team.splice(editing, 1);
  $("hours").close();
  updateTeam();
  $("l" + Math.min(editing, plan.team.length - 1)).focus({ preventScroll: true });
};
$("add").onclick = () => edit(plan.team.length);
$("cancel").onclick = () => $("hours").close();
$("local").onclick = localTimes;
$("dial").onclick = showDial;
$("help").onclick = () => {
  showDetail("How it works").append(
    element(
      "p",
      "",
      "Choose a date in UTC. Select a city above to change its time zone. Select its name on the timeline to edit or remove its hours.",
    ),
    element(
      "p",
      "",
      "Drag the line or use the arrow keys to compare local times in 15-minute steps. The illustrated sky follows the first city’s local time.",
    ),
    element(
      "p",
      "",
      "Working hours repeat daily. A shift can cross midnight. Set the same start and end for all-day availability.",
    ),
    element(
      "p",
      "",
      "The striped area shows when everyone is working. Open Local times for each window’s dates and offsets. Copy times saves those windows and your selected instant to the clipboard.",
    ),
  );
};
$("dismiss").onclick = () => $("detail").close();
$("today").onclick = () => setDate(today());
$("date").onchange = (e) => setDate(e.target.value);
$("date").onblur = (e) => {
  if (!validDate(e.target.value)) setDate(e.target.value);
};
$("date").onclick = (e) => {
  try {
    e.target.showPicker();
  } catch {}
};
for (const dir of [-1, 1]) {
  $(dir < 0 ? "prev" : "next").onclick = () =>
    setDate(new Date(Date.parse(plan.date) + dir * 86400000).toISOString().slice(0, 10));
}
$("scrub").oninput = (e) => {
  slot = +e.target.value;
  preview();
};
$("scrub").onchange = syncLink;
$("copy-time").setAttribute("aria-label", "Copy times and handoff summary");
$("copy-time").onclick = () => copy(summary(), "Handoff summary copied");
if (!isHosted) $("share").textContent = "Copy schedule";
$("share").onclick = () => {
  if (!isHosted) return $("copy-time").click();
  const url = new URL(location.href);
  url.search = "";
  url.hash = fragment();
  copy(url.toString(), "Plan link copied");
};
document.querySelector(".skip").onclick = (e) => {
  e.preventDefault();
  $("date").focus();
};
window.addEventListener("hashchange", () => {
  document.querySelectorAll("dialog[open]").forEach((el) => el.close());
  readPlan();
});
window.addEventListener("resize", preview);
document.fonts.ready.then(preview);
readPlan();
