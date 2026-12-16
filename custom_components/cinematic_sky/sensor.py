"""One local solar calculation per minute, one forecast request per 15 minutes."""
from datetime import timedelta
from time import monotonic

import aiohttp
from astral import Observer
from astral.sun import azimuth, elevation
from homeassistant.components.sensor import SensorEntity
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util import dt as dt_util

from .weather import condition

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
        self.settings = {key: cfg[key] for key in ("lightning", "animations")}
        self.weather = {}
        self.next_fetch = 0
        self.updated = None

    async def async_update(self):
        tick = monotonic()
        if tick >= self.next_fetch:
            params = {
                "latitude": round(self.observer.latitude, 2),
                "longitude": round(self.observer.longitude, 2),
                "current": "weather_code,cloud_cover,wind_speed_10m,wind_direction_10m",
                "wind_speed_unit": "kmh",
            }
            try:
                async with self.session.get(URL, params=params, timeout=10) as response:
                    response.raise_for_status()
                    data = (await response.json())["current"]
                    self.weather = {
                        "weather_code": int(data["weather_code"]),
                        "cloud_coverage": float(data["cloud_cover"]),
                        "wind_speed": float(data["wind_speed_10m"]),
                        "wind_bearing": float(data["wind_direction_10m"]),
                    }
                self.next_fetch = tick + 900
                self.updated = tick
            except (aiohttp.ClientError, TimeoutError, KeyError, ValueError, TypeError):
                self.next_fetch = tick + 300
        now = dt_util.utcnow()
        altitude = elevation(self.observer, now)
        fresh = self.updated is not None and tick - self.updated < 3600
        weather = self.weather if fresh else {}
        self._attr_native_value = condition(weather.get("weather_code"), altitude)
        self._attr_extra_state_attributes = {
            **self.settings, **weather,
            "elevation": round(altitude, 3),
            "azimuth": round(azimuth(self.observer, now), 3),
            "weather_available": fresh,
        }
