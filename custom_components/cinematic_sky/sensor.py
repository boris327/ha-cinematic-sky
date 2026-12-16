"""One local solar calculation per minute, configurable model polling."""
from datetime import timedelta
from time import monotonic

import aiohttp
from astral import Observer
from astral.moon import phase
from astral.sun import azimuth, elevation
from homeassistant.components.sensor import SensorEntity
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util import dt as dt_util

from .weather import condition, resolve
from .settings import DEFAULTS
from .forecast import HOURLY, hourly_forecast

SCAN_INTERVAL = timedelta(minutes=1)
URL = "https://api.open-meteo.com/v1/forecast"


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([SkySensor(entry, async_get_clientsession(hass))], True)


class SkySensor(SensorEntity):
    _attr_name = "Cinematic Sky"
    _attr_attribution = "Weather data by Open-Meteo.com"
    _attr_icon = "mdi:weather-partly-cloudy"

    def __init__(self, entry, session):
        self._attr_unique_id = entry.entry_id
        cfg = entry.options or entry.data
        loc = cfg["location"]
        self.observer = Observer(loc["latitude"], loc["longitude"])
        self.session = session
        self.cfg = cfg
        self.settings = {key: cfg.get(key, default) for key, default in DEFAULTS.items()}
        self.weather = {}
        self.forecast = []
        self.next_fetch = 0
        self.updated = None

    async def async_update(self):
        tick = monotonic()
        if tick >= self.next_fetch:
            params = {
                "latitude": round(self.observer.latitude, 2),
                "longitude": round(self.observer.longitude, 2),
                "current": "weather_code,rain,showers,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,relative_humidity_2m,temperature_2m,shortwave_radiation",
                "wind_speed_unit": "kmh",
                "hourly": ",".join(HOURLY),
                "forecast_hours": 25,
                "timezone": "UTC",
            }
            try:
                async with self.session.get(URL, params=params, timeout=10) as response:
                    response.raise_for_status()
                    payload = await response.json()
                    data = payload["current"]
                    self.forecast = hourly_forecast(payload.get("hourly"), self.observer, dt_util.utcnow())
                    self.weather = {
                        **{key: data.get(key) for key in ("cloud_cover_low", "cloud_cover_mid", "cloud_cover_high",
                                                          "visibility", "shortwave_radiation")},
                        "temperature": data.get("temperature_2m"),
                        "humidity": data.get("relative_humidity_2m"),
                        "wind_gust_speed": data.get("wind_gusts_10m"),
                        "weather_code": int(data["weather_code"]),
                        "model_interval": float(data.get("interval") or 900),
                        "rain_mm": max(float(data.get("precipitation") or 0),
                                       float(data.get("rain") or 0) + float(data.get("showers") or 0)),
                        "weather_time_utc": data.get("time"),
                        "cloud_coverage": float(data["cloud_cover"]),
                        "wind_speed": float(data["wind_speed_10m"]),
                        "wind_bearing": float(data["wind_direction_10m"]),
                    }
                self.next_fetch = tick + self.settings["interval"] * 60
                self.updated = tick
            except (aiohttp.ClientError, TimeoutError, KeyError, ValueError, TypeError):
                self.next_fetch = tick + 300
        now = dt_util.utcnow()
        altitude = elevation(self.observer, now)
        fresh = self.updated is not None and tick - self.updated < 3600
        weather = self.weather.copy() if fresh else {}
        model = condition(weather.get("weather_code"), altitude, weather.get("rain_mm", 0))
        cfg = self.cfg
        home = self.hass.config
        near = (abs(home.latitude-self.observer.latitude) < .01 and
                abs(home.longitude-self.observer.longitude) < .01)
        auto = near and self.settings["auto_local"]

        def lookup(key, fallback=None):
            entity = cfg.get(key) or (fallback if auto else None)
            return self.hass.states.get(entity) if entity else None

        primary = lookup("primary", "weather.ims_weather")
        backup = lookup("backup")
        rain = lookup("rain_entity", "binary_sensor.ims_is_raining")
        def pair(entity):
            return (entity.entity_id, entity.state) if entity else ("none", None)

        def reading(key):
            entity = lookup(key)
            if entity is None:
                return None
            try:
                value = float(entity.state)
            except (ValueError, TypeError):
                return None
            unit = entity.attributes.get("unit_of_measurement")
            if key == "rain_rate":
                return value * 25.4 if unit == "in/h" else value if unit == "mm/h" else None
            if key == "temperature_entity" and unit == "°F":
                return (value - 32) / 1.8
            return to_kmh(value, unit) if key == "wind_entity" else value

        def to_kmh(value, unit):
            return value * {"mph": 1.609344, "m/s": 3.6, "kn": 1.852}.get(unit, 1)

        provider = next((e for e in (primary, backup) if e and e.state not in ("unknown", "unavailable")), None)
        if provider:
            attrs = provider.attributes
            for key in ("wind_speed", "wind_gust_speed", "wind_bearing", "cloud_coverage", "humidity", "temperature", "visibility"):
                value = attrs.get(key)
                if not isinstance(value, (float, int)):
                    continue
                if key in ("wind_speed", "wind_gust_speed"):
                    value = to_kmh(value, attrs.get("wind_speed_unit"))
                if key == "temperature" and attrs.get("temperature_unit") == "°F":
                    value = (value - 32) / 1.8
                if key == "visibility":
                    value *= {"km": 1000, "mi": 1609.344}.get(attrs.get("visibility_unit"), 1)
                weather[key] = value
        for key in ("wind", "temperature", "humidity"):
            value = reading(key + "_entity")
            if value is not None:
                weather["wind_speed" if key == "wind" else key] = value
        wet = bool(rain and rain.state == "on")
        rate = reading("rain_rate")
        model_rate = weather.get("rain_mm",0) * 3600 / max(1,weather.get("model_interval",900))
        state, source, reason = resolve(pair(primary), pair(backup), model, wet, rate or 0,
                                        weather.get("cloud_coverage", 0), weather.get("visibility"))
        hour = self.settings["hour"]
        display = now if hour == "live" else dt_util.as_local(now).replace(hour=int(hour), minute=0)
        if self.settings["auto_local"] and near and self.settings["hour"] == "live":
            sun = self.hass.states.get("sun.sun")
        else:
            sun = None
        solar = sun.attributes if sun and sun.state not in ("unknown","unavailable") else {}
        self._attr_native_value = state
        self._attr_extra_state_attributes = {
            **self.settings, **weather,
            "elevation": solar.get("elevation", round(elevation(self.observer, display), 3)),
            "azimuth": solar.get("azimuth", round(azimuth(self.observer, display), 3)),
            "moon_phase": round(phase(display.date()) / 28, 4),
            "latitude": round(self.observer.latitude, 2),
            "longitude": round(self.observer.longitude, 2),
            "sky_time": display.isoformat(), "time_zone": getattr(home, "time_zone", "UTC"),
            "forecast": self.forecast if fresh else [],
            "forecast_source": "Open-Meteo", "forecast_updated": self.weather.get("weather_time_utc"),
            "source": source, "reason": reason, "model_condition": model,
            "local_rain": wet, "rain_rate_mmh": rate if rate is not None else (model_rate if source=="Open-Meteo" and not wet and fresh else None),
            "weather_available": state != "unknown",
            "model_age_minutes": int((tick-self.updated)/60) if self.updated is not None else None,
            "source_updated": provider.last_updated.isoformat() if provider else weather.get("weather_time_utc"),
        }
