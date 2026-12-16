"""Exercise malformed hourly data, UTC boundaries, retention and model amounts."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace

astral = ModuleType("astral.sun")
astral.elevation = lambda observer, moment: 30 if 6 <= moment.hour < 18 else -20
astral.azimuth = lambda observer, moment: moment.hour * 15
sys.modules["astral.sun"] = astral
fixture = ModuleType("fixture")
fixture.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/cinematic_sky")]
sys.modules["fixture"] = fixture
from fixture.forecast import hourly_forecast

now = datetime(2026, 12, 16, 10, 30, tzinfo=timezone.utc)
times = [(now.replace(minute=0) + timedelta(hours=i)).isoformat() for i in range(-4, 30)]
payload = {"time": times, "weather_code": [61]*len(times), "precipitation": [2]*len(times),
           "temperature_2m": [float("nan"), None, 19], "cloud_cover": [float("inf")]*len(times)}
samples = hourly_forecast(payload, object(), now)
assert len(samples) == 25
assert all(s["datetime"].endswith("+00:00") and s["condition"] == "pouring" for s in samples)
assert all(s["rain_rate_mmh"] == 2 and "cloud_coverage" not in s for s in samples)
assert samples[0]["datetime"] == "2026-12-16T10:00:00+00:00"
assert hourly_forecast(None, object(), now) == []
assert hourly_forecast({"time": [None, "not-a-time"], "weather_code": [1, 2]}, object(), now) == []
assert hourly_forecast({"time": [times[5]], "weather_code": []}, object(), now) == []
print("PASS: forecast bounds, malformed values, UTC, model rain rates")
