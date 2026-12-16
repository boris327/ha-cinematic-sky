"""Bounded, timezone-explicit hourly model snapshots for the sky timeline."""
from datetime import datetime, timezone
from math import isfinite

from astral.sun import azimuth, elevation
from .weather import condition

HOURLY = {
    "temperature_2m": "temperature", "relative_humidity_2m": "humidity",
    "cloud_cover": "cloud_coverage", "cloud_cover_low": "cloud_cover_low",
    "cloud_cover_mid": "cloud_cover_mid", "cloud_cover_high": "cloud_cover_high",
    "wind_speed_10m": "wind_speed", "wind_direction_10m": "wind_bearing",
    "wind_gusts_10m": "wind_gust_speed", "visibility": "visibility",
    "precipitation": "rain_rate_mmh", "precipitation_probability": "precipitation_probability",
    "weather_code": "weather_code",
}


def hourly_forecast(payload, observer, now):
    """Skip malformed samples; retain at most the next 25 hourly snapshots.

    Open-Meteo hourly precipitation is the previous hour's accumulation in mm;
    its numeric rate is an hourly model estimate, not an instantaneous reading.
    """
    if not isinstance(payload, dict) or not isinstance(payload.get("time"), list):
        return []
    result = []
    for index, stamp in enumerate(payload["time"]):
        try:
            moment = datetime.fromisoformat(stamp)
            moment = moment.replace(tzinfo=timezone.utc) if moment.tzinfo is None else moment.astimezone(timezone.utc)
        except (TypeError, ValueError):
            continue
        delta = (moment - now).total_seconds()
        if not -3600 <= delta <= 24 * 3600:
            continue
        sample = {}
        for remote, local in HOURLY.items():
            values = payload.get(remote)
            value = values[index] if isinstance(values, list) and index < len(values) else None
            if isinstance(value, (int, float)) and not isinstance(value, bool) and isfinite(value):
                sample[local] = value
        if "weather_code" not in sample:
            continue
        altitude = round(elevation(observer, moment), 3)
        result.append({**sample, "datetime": moment.isoformat(), "elevation": altitude,
                       "azimuth": round(azimuth(observer, moment), 3),
                       "condition": condition(sample["weather_code"], altitude,
                                              sample.get("rain_rate_mmh", 0)),
                       "source": "Open-Meteo forecast"})
    return sorted(result, key=lambda item: item["datetime"])[:25]
