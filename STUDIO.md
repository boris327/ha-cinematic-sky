# Sky Studio 2.0 — beta guide

## Try it

Open `studio-demo.html` from a complete checkout. It uses simulated weather and never connects to your Home Assistant. `demo.html` remains available. For local HTTP serving, run `python -m http.server 8000` and open `http://localhost:8000/studio-demo.html`.

The Home Assistant visual card editor now opens Sky Studio. Changes made there persist when you save the card in Home Assistant. The floating studio button experiments with local settings until a reload; persist these through the card editor or use Copy configuration and paste its JSON into the manual editor (JSON is valid YAML). Card values override integration settings.

## Features

- **Depth and lighting:** three independently drifting cloud decks, approximate self-shadowing, sunward scattering, lit cloud edges and moving shafts of light. This is an artistic real-time renderer, not a physically complete volumetric simulation.
- **Weather on glass:** wind-directed rain, gathering/sliding glass droplets, and horizon fog. Glass droplets and light shafts are disabled in the tablet profile.
- **Local sky:** sun, moon and star positions use time and rounded location coordinates exposed by the integration. Bright stars and constellation lines move with sidereal time. The catalog includes Orion, the Big Dipper, Cassiopeia, the Summer Triangle and Southern Cross. The calculations are approximate and omit parallax, precession and refraction; they are for visual display, not observation or navigation. Objects below the horizon or behind the view direction are hidden. Without coordinates, an illustrative moon and star field remain available. Weather previews deliberately retain an illustrative moon.
- **Landscape:** sea, layered mountains, city or forest, with gentle sea reflections and city windows lighting after dusk. A local image can be selected in the studio. It is resized/encoded in the browser and stored in card configuration; no upload service is involved. Prefer a transparent PNG horizon. There is no automatic sky removal or image segmentation.
- **Small moments:** rare shooting stars and an artistic rainbow when low sun, rain and partial cloud overlap. These are conditional decorative effects, not reports of observed phenomena. Both can be disabled.
- **Forecast playback:** up to 25 hourly Open-Meteo model snapshots. Scrub or play forward; the toolbar labels the source and selected hour in Home Assistant's timezone. A live rain sensor never overrides forecast playback. Live restores current sources. Missing/stale samples and disabling the toolbar return to live. The forecast remains Open-Meteo even when current conditions come from IMS or another provider. Hourly precipitation is an hourly accumulation expressed as an estimated hourly rate, not an instantaneous rain measurement.
- **Adaptive colors:** scoped card background, border, text and accent variables. Dark panels keep text legible in daylight; dusk warms the accent. Original values and priorities are restored on disable/unmount. Cards with hardcoded colors may not respond.
- **Wall display:** idle sky, clock, current weather and a short forecast. First touch or Escape exits without activating a device. Uses browser inactivity, not a presence sensor; it does not request Wake Lock.
- **Demo export:** choose scenes and 5–10 seconds per scene in the studio. The original renderer records a 1280×720 silent demo with simulated weather, a label and repository URL. It uses natural rendering, and excludes the real dashboard, live entities, personal landscape image and custom footage. MP4 where supported, otherwise WebM. Keep the tab visible. Cancel, hiding the tab, or leaving the editor cleans up the recorder, media tracks and temporary renderer. An empty encoder result reports an error instead of downloading an empty file.

## Configuration

| Key | Values / default |
| --- | --- |
| `profile` | `custom` (preserves previous choices), `realistic`, `cinematic`, `gentle`, `tablet` |
| `landscape` | `none` (default), `sea`, `mountains`, `city`, `forest` |
| `landscape_height` | 0.08–0.5; default 0.22 |
| `landscape_image` | `/local/sky/my-horizon.png`, or studio-generated PNG/JPEG/WebP data URL |
| `sky_bearing` | View center clockwise from north, 0–360°; default 180° (south), approximately 180° field of view |
| `constellations` | Lines between catalog stars; default false |
| `rainbow` | Conditional rainbow; default true |
| `adaptive_theme` | Scoped card color changes; default false |
| `forecast_controls` | Forecast toolbar; default false |
| `studio_controls` | Floating studio button; default false |
| `wall_mode` | Idle wall display; default false |
| `wall_idle` | Idle seconds, 15–600; default 120 |

Preset values are applied after integration settings and before explicit card values. Selecting a preset in the visual editor copies its values into the card so the controls reflect that preset. Remove an explicit card value to inherit the profile/integration setting again.

```yaml
type: custom:ha-cinematic-sky
sky_entity: sensor.cinematic_sky
profile: realistic
landscape: city
sky_bearing: 180
constellations: true
adaptive_theme: true
forecast_controls: true
studio_controls: true
wall_mode: true
wall_idle: 120
```

The existing style, quality, density, depth, rain strength, motion, brightness, contrast and diagnostic controls remain available. `tablet` caps rendering at 15 FPS/low resolution and disables expensive cosmetic effects. Auto quality reduces resolution when frames fall behind. Hidden tabs pause rendering; WebGL context loss switches to Canvas and restoration attempts WebGL again. Reduced motion prevents animation/forecast autoplay unless explicitly overridden with `animations: always`; flashes remain disabled under reduced motion.

## Data and limits

The hourly forecast is added to the existing Open-Meteo request at the existing polling interval. Coordinates sent to the model and exposed for frontend astronomy are rounded to two decimal places. The local sky calculations, landscape processing and video creation use no external AI service. Existing address-search privacy behavior is unchanged.

Forecast data is a regional model, not a local rain prediction. The sun and moon follow the configured view direction, so they are not forced onto the screen. A custom image is a fixed foreground layer, not a generated 3D reconstruction. Runtime studio changes do not silently write to Home Assistant storage. One sky card per view remains the supported arrangement.

This beta has been tested in an isolated Chrome instance, not a live Home Assistant installation or physical tablet. Custom layouts, cards and frontend updates can affect compatibility.

## Build and validate

Source lives in `frontend/`. Run `python tools/build.py` after editing; it updates both identical distributable bundles without npm dependencies.

```text
node tests/card.cjs
node tests/features.cjs
python tests/weather_test.py
python tests/sensor_test.py
python tests/forecast_test.py
python tests/address_test.py
python tests/address_flow_test.py
python tests/package_test.py
python tools/browser_check.py
python tools/browser_check.py --screenshots
```

The address-flow test needs `voluptuous`. The browser check uses local Chrome (override `CHROME_PATH` if needed) with an isolated profile, simulated entities and a local-only HTTP server. Results, screenshots and the generated test video go to ignored `.artifacts/`. It exercises forecast isolation/restoration/staleness, profiles, all landscapes, Canvas fallback, studio edits, theme restoration, wall exit, export/decode and unmount cleanup.

API references: [Home Assistant card editor](https://contributors.home-assistant.io/frontend/custom-ui/card-editor/), [Open-Meteo hourly API](https://open-meteo.com/en/docs), [Astral solar calculations](https://astral.readthedocs.io/en/latest/).
