# Ishan’s birthday invitations

Edit [events.json](events.json) to change the party details. Run `node scripts/render.mjs` to update the static HTML, including the root invitation and link previews. The site uses plain HTML, CSS, and JavaScript on GitHub Pages. There are no dependencies to install.

Share **[https://rrwt.github.io/ishan/](https://rrwt.github.io/ishan/)** every year. The latest birthday appears directly at that URL without a redirect. The renderer selects the highest age in `events`. Numbered links such as [the second birthday](2nd/) and [the third birthday](3rd/) stay available.

## Guest links and party schedule

The meadow invitation supports these links at the root and on numbered pages.

| Link | What guests see |
| --- | --- |
| [Personal invitation](http://localhost:3000/?para=Mateo) | Add `?para=Mateo` to the shared URL. Use `+` for spaces. The name appears on the card and prefills the editable RSVP signature. |
| [Calendar](http://localhost:3000/#calendar) | Google Calendar or an `.ics` download for Apple Calendar and Outlook. The event includes the location, directions and parking note. |
| [Directions](http://localhost:3000/#address) | The address, parking and Google Maps link. |
| [Games](http://localhost:3000/#games) | The games menu stays available after the party. |
| [RSVP preview](http://localhost:3000/?para=Mateo&preview=rsvp#rsvp) | Test the letter without sending a response or saving a confirmation cookie. |

Use only names guests are comfortable seeing in a URL. Personalization is optional and does not limit access to the page.

The meadow sky uses daylight from 7 a.m. to 7 p.m. at the configured UTC offset. Tap the sun or moon to override it until the page reloads. The speaker remembers the sound preference in that browser.

The card counts down in days, then hours, minutes and seconds on party day. At the start time, directions replace the RSVP and calendar controls. At the end time, the card thanks guests. Ishan’s third birthday party runs from noon to 5 p.m. Mexico City time on January 3, 2027.

## Prepare the fourth birthday

1. In `events.json`, add a comma after the closing brace of the `"3"` entry and add the example below inside `"events"`. Replace the sample details and image URL.
2. From the repository root, run the commands below with Node.js 22+ and Python 3. The renderer writes the fourth invitation to both `index.html` and `4th/index.html`, reusing the existing theme, games, fonts and art.
3. Open [the site root](http://localhost:3000/) and [the RSVP preview](http://localhost:3000/?preview=rsvp#rsvp). Check the date, directions, guest count, phone layout, and link preview image. Preview mode skips the network request and leaves cookies untouched.
4. Set `rsvpEndpoint` to the public Formspree form URL. Check the notification recipient in Formspree. Render again and use a normal invitation link for a real delivery test when ready.
5. Rerun the renderer and tests, then commit the updated configuration, generated HTML, and any new artwork together. Push to `main` when ready to publish with the workflow below. Check [the root link](http://localhost:3000/) locally and the deployed link on a phone.

Example entry with fictional details

```json
"4": {
  "theme": "meadow",
  "name": "Ishan",
  "date": "2028-01-02",
  "time": "13:00",
  "endTime": "17:00",
  "utcOffset": "-06:00",
  "venue": "Jardín de ejemplo",
  "address": ["Calle de Ejemplo 123", "Colonia Centro", "Ciudad de México"],
  "parking": "Hay estacionamiento junto a la entrada.",
  "maxGuests": 4,
  "rsvpEndpoint": "",
  "shareImage": "https://rrwt.github.io/ishan/4th/cover.png"
}
```

Run from the repository root

```sh
node scripts/render.mjs
node --test
python3 -m http.server 3000 --bind 127.0.0.1
```

Use the local server for preview. Browser modules need HTTP. Stop the server with Ctrl+C. Run `node scripts/render.mjs --check` to detect stale pages without writing files.

## GitHub Pages automation

In the repository’s **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. See [GitHub’s Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

[The workflow](.github/workflows/pages.yml) renders all editions, runs the tests, and packages the public HTML, themes, shared modules and numbered folders. Pull requests run the checks. A push to `main` or a manual run on `main` deploys the tested site. The workflow leaves the Git branch untouched. For local previews, rerun the renderer after changing the configuration.

## Event settings

| Field | How it works |
| --- | --- |
| `current` | Optional top-level override. To keep the third birthday at the root while preparing the fourth, add `"current": 3` alongside `"events"`. Remove it and render again to resume automatic selection. Published numbered pages are public even when the root shows another birthday. |
| Key under `events` | The age determines the folder, birthday text, and RSVP cookie. Keep previous entries to preserve their invitations. |
| `theme`, `name` | Choose `meadow` for the interactive card or `vehicles` for the countdown. Enter the name once in normal capitalization. |
| `date`, `time`, `utcOffset` | Use the party’s local date (`YYYY-MM-DD`), 24-hour time (`HH:mm`), and UTC offset on that day. The renderer calculates the weekday and Spanish date. |
| `endTime` | Same-day finish in 24-hour time. Required for `vehicles`. If omitted for `meadow`, calendar exports include only a start time and the thank-you card appears at the next local midnight. |
| `address`, `venue`, `mapsUrl` | Put each address line in the array. Optional `venue` appears above it. Google Maps uses the address automatically. Supply an HTTPS `mapsUrl` to override it with a specific pin. |
| `shareImage` | Absolute HTTPS image URL for social previews. Add the image at the matching public path if hosting it here. Text embedded in the image needs updating separately. |
| Meadow settings | `parking` adds a directions note. `greeting` defaults to `Querido`. `maxGuests` defaults to 4. An empty or omitted `rsvpEndpoint` disables live submissions. |
| Vehicle settings | `birthday` sets the birthday title change in local time (`YYYY-MM-DDTHH:mm`). `whatsapp` is the public phone number with country code, digits only. The invitation switches to a thank-you message at `endTime`. |

Everything in this repository is public when deployed. Keep private credentials and notification settings out of the event file. Meadow sends `Nombre`, `Adultos`, `Niños`, and their combined total in `Personas`. The total must be between 1 and `maxGuests`. Successful replies are remembered for 30 days per birthday in that browser. Use `?preview=rsvp#rsvp` to rehearse even after confirming.

## Project layout

- [scripts/event.mjs](scripts/event.mjs) validates and formats the event data. [scripts/render.mjs](scripts/render.mjs) fills the templates. Changes to event data or templates require another render.
- [themes/](themes/) contains the shared metadata template, plus a template, styles, modules and assets for each design. Edits to a theme affect every year using it.
- [shared/](shared/) contains browser helpers, calendar exports, party timing, dialogs, RSVP handling, and a module for each game.
- The root and numbered `index.html` files are generated and checked in so link previews and GitHub Pages can read them directly. The old story links in `3rd/` still redirect to the invitation, games, directions, or RSVP. Existing artwork and recordings from the earlier storybook remain there.
- [tests/](tests/) checks generated pages, resource paths, a sample rollover, event validation, calendar exports, guest names and counts, cookie isolation, countdown boundaries, Gato and Snake. No external requests are made by the test suite.
