import runpy
from pathlib import Path

condition = runpy.run_path(str(Path(__file__).resolve().parents[1] / "custom_components/cinematic_sky/weather.py"))["condition"]
for code, expected in [(0,"sunny"),(1,"partlycloudy"),(3,"cloudy"),(45,"fog"),(61,"rainy"),(65,"pouring"),(73,"snowy"),(95,"lightning-rainy"),(None,"unknown")]:
    assert condition(code, 10) == expected
assert condition(0,-8) == "clear-night"
