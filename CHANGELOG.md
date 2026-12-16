# Changes

## 1.1.1
- Save the selected address directly on Submit during setup and editing. Open the map only on explicit request.

## 1.1.0
- Add Hebrew and English address search, optional Israeli filtering, house and street fallback, ten results and map confirmation for new and existing installations.

## 1.0.0
- Bundle four locally rendered Full HD MP4 sky loops with automatic selection, WebGL effects and Canvas fallback.
- Enable video for upgrades, keep existing dashboard YAML, and show playback in diagnostics.
- Add checks for video packaging and scene selection.

## 1.0.0rc1 · development
- Prefer configured local rain reports and weather sources, with automatic near-home IMS discovery and regional fallback.
- Render animated layered clouds with WebGL and Canvas fallback, dark precipitation, wind, wet glass, snow, hail, lunar phases and configurable lighting.
- Add controls for simulation, diagnostics, frame budget and motion, with a Hebrew simulator and offline regression tests.
- Verify locally with node tests/card.cjs and Python tests/weather_test.py, tests/sensor_test.py and tests/package_test.py.
- Pending validation on an installed Home Assistant instance and physical tablet hardware.

## 0.3.0 · stable
- Bundle and register the dashboard module with the integration.
