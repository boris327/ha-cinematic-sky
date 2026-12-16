"""Map Open-Meteo WMO codes to Home Assistant conditions."""


def condition(code, elevation, rain_mm=0):
    if rain_mm > 0 and code not in (71, 73, 75, 77, 85, 86, 95, 96, 99, 65, 82):
        return "pouring" if rain_mm >= 2 else "rainy"
    if code == 0:
        return "sunny" if elevation >= 0 else "clear-night"
    if code in (1, 2):
        return "partlycloudy"
    if code == 3:
        return "cloudy"
    if code in (45, 48):
        return "fog"
    if code in (95, 96, 99):
        return "lightning-rainy"
    if code in (71, 73, 75, 77, 85, 86):
        return "snowy"
    if code in (65, 82):
        return "pouring"
    if code in (51, 53, 55, 56, 57, 61, 63, 66, 67, 80, 81):
        return "rainy"
    return "unknown"

def resolve(primary, backup, model, wet, rate, coverage, visibility):
    """Preserve severe phenomena, then prefer nearby rain over a dry model."""
    available = [(source, value) for source, value in (primary, backup, ("Open-Meteo", model))
                 if value not in (None, "unknown", "unavailable", "")]
    source, state = available[0] if available else ("none", "unknown")
    if wet or rate > 0:
        if state not in ("pouring", "lightning-rainy", "snowy-rainy", "hail"):
            state = "lightning-rainy" if state == "lightning" else "pouring" if rate >= 7 else "rainy"
        return state, source, "rain_sensor" if wet else "rain_rate"
    if state in ("rainy", "pouring", "lightning-rainy", "snowy", "snowy-rainy", "hail", "lightning"):
        return state, source, "precipitation_or_storm"
    if state != "unknown" and visibility is not None and visibility < 900:
        return "fog", source, "visibility"
    if state in ("sunny", "clear-night", "partlycloudy", "windy") and coverage >= 88:
        return "cloudy", source, "cloud_cover"
    return state, source, "provider" if available else "missing_data"
