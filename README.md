# Cinematic Sky

Animated Home Assistant dashboard background. Open **demo.html** from a downloaded checkout to preview eight scenes with simulated data. No build or external service required.

## התקנה ידנית

1. העתק את [קובץ התוסף](dist/ha-cinematic-sky.js) אל ‎`/config/www/ha-cinematic-sky.js`.
2. בהגדרות לוחות הבקרה פתח את Resources והוסף את ‎`/local/ha-cinematic-sky.js?v=1` כמודול JavaScript. רענן את הדפדפן.
3. הוסף כרטיס ידני אחד ללשונית הרצויה. החלף את שם ישות מזג האוויר לפי כלי המפתחים. הסר רקעים מתחרים באותה לשונית.

```yaml
type: custom:ha-cinematic-sky
weather_entity: weather.forecast_home
sun_entity: sun.sun
lightning: true
```

## Optional local footage

Append this block to the card YAML after copying your own seamless MP4 loops into /config/www/sky/. No footage is bundled. Choose clips without a visible sun because the card draws one.

```yaml
videos:
  sunrise: /local/sky/dawn.mp4
  sunset: /local/sky/dusk.mp4
  rainy: /local/sky/rain.mp4
  rainy_night: /local/sky/rain-night.mp4
```

Priority is condition_phase, condition, then phase (sunrise, day, sunset or night). Local videos loop silently with a 12-second fade. Without playback, Canvas supplies the sky. The sun follows elevation and azimuth on a stylized east-to-west arc. The moon is decorative. Wind and cloud coverage affect the cloud layers. Set lightning to false to suppress storm flashes. Reduced motion freezes the scene.

The card attaches to the dashboard view DOM. Custom layouts and frontend updates may affect compatibility. Test on a spare view first. Private repository users should install manually.

Inspired by [HA Weather Dynamic Background](https://github.com/michaldyr/ha-weather-dynamic-background-card). Independent implementation.
