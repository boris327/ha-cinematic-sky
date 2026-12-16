# Cinematic Sky · 0.2.0

## הגדרה דרך מכשירים ושירותים

1. הורידו את המאגר דרך Code → Download ZIP וחלצו אותו. העתיקו את כל תיקיית ‎`custom_components/cinematic_sky` אל ‎`/config/custom_components/cinematic_sky`. ודאו שקובץ manifest.json נמצא ישירות בתיקייה הזו.
2. העתיקו את ‎`dist/ha-cinematic-sky.js` אל ‎`/config/www/ha-cinematic-sky.js`. בהגדרות לוחות הבקרה הוסיפו משאב מסוג JavaScript Module בכתובת ‎`/local/ha-cinematic-sky.js?v=2`. אם המשאב כבר קיים עדכנו את כתובתו במקום להוסיף כפילות.
3. הפעילו מחדש את Home Assistant ורעננו את הדפדפן. פתחו הגדרות ← מכשירים ושירותים ← הוספת אינטגרציה ← Cinematic Sky.
4. חפשו כתובת ובחרו תוצאה או הזיזו את הסמן במפה. המיקום ההתחלתי מועתק ממיקום הבית. שינוי מיקום הבית בעתיד אינו מזיז את הסמן אוטומטית. לשינוי המיקום, ההנפשות או הברקים פתחו את הגדרות האינטגרציה.
5. הוסיפו כרטיס ידני אחד ללשונית. אם כבר יש כרטיס ישן החליפו את הגדרות הישויות שלו בדוגמה הבאה. בדקו את שם החיישן בכלי המפתחים אם קיים חיישן בשם זהה.

```yaml
type: custom:ha-cinematic-sky
sky_entity: sensor.cinematic_sky
```

המיקום משותף לכל הכרטיסים שמחוברים לחיישן. הגדרת lightning בכרטיס גוברת על המתג באינטגרציה. הגדרת הפחתת התנועה במכשיר גוברת על מתג ההנפשות.

### פרטיות ומקורות

חיפוש כתובת עשוי לשלוח את מחרוזת החיפוש לשירות חיצוני של בורר המיקום. אפשר לבחור ישירות במפה. הנקודה המדויקת נשמרת בהגדרות Home Assistant. חישוב השמש מקומי ומתעדכן בכל דקה. נתוני [Open-Meteo](https://open-meteo.com/) מתעדכנים כל 15 דקות לפי קואורדינטות מעוגלות לשתי ספרות. הנתונים מתארים את האזור לפי מודל מזג אוויר. אחרי שעה ללא נתונים מוצג רקע שמיים בסיסי. השירות החינמי מיועד לשימוש לא מסחרי לפי [תנאי הספק](https://open-meteo.com/en/terms).

## Standalone card without the integration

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

