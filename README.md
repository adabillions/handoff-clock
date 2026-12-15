# Handoff Clock

[Open the planner](https://adabillions.github.io/handoff-clock/) to find a time when everyone on your team is working. Drag through a UTC day to compare local times against a changing mountain sky.

![A shared afternoon window for Lagos, London and New York](assets/planner.png)

## Plan a handoff

1. Pick a date, step a day at a time with the arrows, or return to **Today**. Dates refer to UTC. Returning to today keeps the team and its hours.
2. Choose a city above the landscape to change its time zone. Select its name beside the timeline to edit local working hours or remove the city. **Add city** lets you compare up to eight schedules.
3. Look for the striped shared hours. Move the white line with a pointer or arrow keys to compare the time in each city. The sky illustrates the time of day in the first city.
4. Open **Local times** for the start and end of each shared window, including date changes and UTC offsets. **Clock face** shows the same 24 hours on concentric rings, with shared time around the outside.
5. **Copy times** copies the shared windows and the selected time as plain text. **Share plan** copies a link with the date, schedules and selected time. Anyone with that link can read the schedules.

The example team works 09:00–17:00 in Lagos, London and New York. An earlier end time means an overnight shift. Equal start and end times mean all-day availability. Hours repeat daily, including weekends.

## Time zones and privacy

Calculations step through actual UTC instants in 15-minute increments. The browser’s time-zone database handles daylight saving changes, repeated local hours and quarter-hour offsets. The landscape is an illustration. It does not calculate sunrise or sunset.

Edits to the city list and working hours are saved in local storage when available. Opening a shared plan leaves your saved team intact until you edit its schedules. Shared links carry the settings after the URL fragment marker. The planner supports the original links and the earlier three-city portfolio format.

## Run locally

Open `index.html` directly to work offline and copy plain-text schedules. For shareable links, serve the directory with a static web server such as `python3 -m http.server 8000`. A recipient needs access to the same hosted site.

Run the scheduling and link compatibility tests with Node.js 18 or later.

```sh
node --test test/clock.test.js
```
