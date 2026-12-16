import runpy
from pathlib import Path

condition = runpy.run_path(str(Path(__file__).resolve().parents[1] / "custom_components/cinematic_sky/weather.py"))["condition"]
for code, expected in [(0,"sunny"),(1,"partlycloudy"),(3,"cloudy"),(45,"fog"),(61,"rainy"),(65,"pouring"),(73,"snowy"),(95,"lightning-rainy"),(None,"unknown")]:
    assert condition(code, 10) == expected
assert condition(0,-8) == "clear-night"
assert condition(3, 30, 0.1) == "rainy"
assert condition(0, 30, 2.5) == "pouring"
assert condition(75, 30, 1) == "snowy"
assert condition(95, 30, 1) == "lightning-rainy"
resolve = runpy.run_path(str(Path(__file__).resolve().parents[1] / "custom_components/cinematic_sky/weather.py"))["resolve"]
empty=("none",None)
assert resolve(("local","rainy"),empty,"partlycloudy",True,0,56,5000)==("rainy","local","rain_sensor")
assert resolve(("local","sunny"),empty,"partlycloudy",True,0,56,5000)[0]=="rainy"
assert resolve(("local","unavailable"),("backup","pouring"),"sunny",False,0,0,None)[0]=="pouring"
assert resolve(empty,empty,"unknown",False,0,0,None)[0]=="unknown"
assert resolve(empty,empty,"sunny",False,0,95,None)[0]=="cloudy"
assert resolve(empty,empty,"sunny",False,0,20,300)[0]=="fog"
assert resolve(empty,empty,"sunny",False,9,20,None)[0]=="pouring"
