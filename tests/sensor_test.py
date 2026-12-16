"""Exercise the real sensor update with isolated HA, sky and network fixtures."""
import asyncio
from datetime import datetime, timezone
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace as Obj

def module(name, **fields):
    mod = ModuleType(name)
    vars(mod).update(fields)
    sys.modules[name] = mod
    return mod

now = datetime.now(timezone.utc)
module("aiohttp", ClientError=OSError)
module("astral", Observer=lambda lat,lon: Obj(latitude=lat,longitude=lon))
module("astral.moon",phase=lambda _:14)
module("astral.sun",azimuth=lambda *_:160,elevation=lambda *_:33)
module("homeassistant.components.sensor", SensorEntity=object)
module("homeassistant.helpers.aiohttp_client",async_get_clientsession=None)
module("homeassistant.util",dt=Obj(utcnow=lambda:now,as_local=lambda x:x))
module("fixture",__path__=[str(Path(__file__).resolve().parents[1]/"custom_components/cinematic_sky")])
from fixture.sensor import SkySensor


class Response:
    calls = 0
    def get(self,*args,**kwargs):
        self.calls+=1
        self.params = kwargs.get("params", {})
        return self
    async def __aenter__(self):
        return self
    async def __aexit__(self,*exc):
        pass
    def raise_for_status(self):
        pass
    async def json(self):
        return {"current":dict(weather_code=1,cloud_cover=56,wind_speed_10m=10,
                               wind_direction_10m=170,precipitation=0,interval=900),
                "hourly":{"time":[now.replace(minute=0,second=0,microsecond=0).isoformat()],
                          "weather_code":[61], "precipitation":[1]}}


async def run():
    name="weather.ims_weather"
    wet="binary_sensor.ims_is_raining"
    fake=Response()
    sensor=SkySensor(Obj(entry_id="example", data={"location":{"latitude":40,"longitude":1}},options={}),fake)
    states={name:Obj(state="rainy",entity_id=name,attributes={},last_updated=now),wet:Obj(state="on")}
    sensor.hass=Obj(config=Obj(latitude=40,longitude=1),states=states)
    await sensor.async_update()
    attrs=sensor._attr_extra_state_attributes
    assert sensor._attr_native_value=="rainy" and attrs["reason"]=="rain_sensor"
    assert attrs["rain_rate_mmh"] is None and attrs["model_condition"]=="partlycloudy"
    assert len(attrs["forecast"]) == 1 and attrs["forecast"][0]["condition"] == "rainy"
    assert "precipitation_probability" in fake.params["hourly"]
    assert fake.params["timezone"] == "UTC" and fake.params["forecast_hours"] == 25
    assert attrs["latitude"] == 40 and attrs["longitude"] == 1
    states[name].state="sunny"
    await sensor.async_update()
    assert sensor._attr_native_value=="rainy"
    states[wet].state="off"
    await sensor.async_update()
    assert sensor._attr_native_value=="sunny"
    sensor.observer.latitude=45
    states[wet].state="on"
    await sensor.async_update()
    assert sensor._attr_native_value=="partlycloudy" and fake.calls==1
    sensor.updated=None
    await sensor.async_update()
    assert sensor._attr_native_value=="unknown"
    assert sensor._attr_extra_state_attributes["forecast"] == []
    print("PASS: source conflict, dry recovery, location isolation, missing model, poll cache")

asyncio.run(run())
