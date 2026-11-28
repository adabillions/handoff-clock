# Handoff Clock

Find the hours when teammates in different time zones are all available. Set each city's local working hours, pick a date, and copy the overlap into a meeting invite or a handoff note.

**[Open Handoff Clock](https://adabillions.github.io/handoff-clock/)**

![Handoff Clock showing a three-hour shared window for Lagos, London and New York](assets/planner.png)

## Plan a handoff

1. Choose a date. The chart runs from midnight to midnight **UTC** on that day.
2. Adjust a city's time zone and working hours, or add another city. You can compare up to eight schedules in 15-minute increments.
3. Expand a shared interval to see both endpoints in each city, including the local date and UTC offset.
4. Select **Copy handoff summary** for plain text or **Copy planner link** to share the same date and schedules.

Lagos, London, and New York start with example hours of 09:00–17:00 local time. An earlier end time represents an overnight shift. Matching start and end times mean all-day availability. Hours recur every day, including weekends.

## How it works

The planner walks through the selected UTC day in 15-minute steps. For each instant, the browser's built-in time-zone database supplies the local time in each city. Shared time includes only intervals when every city is working. This approach handles daylight-saving transitions, repeated hours and quarter-hour offsets.

Everything runs in your browser. Your city list is saved in local storage when available. Shared links carry the schedules in the URL fragment, so anyone you share a link with can read them.

## Run locally

Open `index.html` directly for offline use and plain-text summaries. To try shareable planner links, serve the folder with any static web server. For example, run `python3 -m http.server 8000` and open `http://localhost:8000` on the same device. A recipient needs access to the same hosted site to open a shared link.

Run the calculation and link-validation tests with Node.js 18 or later.

```sh
node --test test/clock.test.js
```
