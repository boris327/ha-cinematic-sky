"""Map Open-Meteo WMO codes to Home Assistant conditions."""


def condition(code, elevation):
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
