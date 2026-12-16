"""Settings shared by the config flow and the renderer."""
CHOICES = {
    "style": ["video", "natural", "soft"],
    "quality": ["auto", "low", "medium", "high", "battery"],
    "profile": ["custom", "realistic", "cinematic", "gentle", "tablet"],
    "landscape": ["none", "sea", "mountains", "city", "forest"],
    "preview": ["live", "sunny", "partlycloudy", "cloudy", "rainy", "pouring",
                "lightning-rainy", "fog", "windy", "snowy", "hail", "clear-night"],
    "hour": ["live"] + [str(i) for i in range(24)],
}
SLIDERS = {
    "interval": (5, 30, 5, 15), "fps": (10, 60, 5, 30),
    "animation_speed": (0.25, 4, 0.25, 1), "min_drift": (0, 40, 1, 14),
    "density": (0, 2, 0.1, 1), "depth": (0.5, 2, 0.1, 1),
    "gust_strength": (0, 2, 0.1, 1), "rain_strength": (0, 2, 0.1, 1),
    "brightness": (0.4, 1.5, 0.1, 1), "contrast": (0.5, 1.5, 0.1, 1),
    "dim": (0, 80, 5, 0),
    "landscape_height": (0.08, 0.5, 0.02, 0.22),
    "sky_bearing": (0, 360, 15, 180),
    "wall_idle": (15, 600, 15, 120),
}
FLAGS = ("animations", "lightning", "drops", "sun", "glow", "moon", "stars",
         "shooting_stars", "snow", "diagnostics", "constellations", "rainbow",
         "adaptive_theme", "wall_mode", "forecast_controls", "studio_controls")
ENTITIES = {"primary": "weather", "backup": "weather", "rain_entity": "binary_sensor",
            "rain_rate": "sensor", "wind_entity": "sensor", "humidity_entity": "sensor",
            "temperature_entity": "sensor"}
DEFAULTS = {**{k:v[0] for k,v in CHOICES.items()}, **{k:v[3] for k,v in SLIDERS.items()},
            **{k:k not in ("diagnostics", "constellations", "adaptive_theme", "wall_mode", "forecast_controls", "studio_controls") for k in FLAGS}, "auto_local": True}

