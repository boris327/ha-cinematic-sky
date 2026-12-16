"""Configure a sky without changing the Home Assistant home zone."""
import asyncio

import aiohttp
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import selector

from homeassistant.helpers.aiohttp_client import async_get_clientsession

from . import DOMAIN
from .address import AGENT, BASE, search
from .settings import CHOICES, DEFAULTS, ENTITIES, FLAGS, SLIDERS


def schema(hass, previous):
    home = {"latitude": hass.config.latitude, "longitude": hass.config.longitude}
    values = {**DEFAULTS, **previous}
    fields = {vol.Required("location", default=previous.get("location", home)): selector.LocationSelector()}
    def field(key):
        return vol.Required(key, default=values[key])
    fields[field("auto_local")] = selector.BooleanSelector()
    for key, domain in ENTITIES.items():
        marker = vol.Optional(key, description={"suggested_value": previous[key]}) if previous.get(key) else vol.Optional(key)
        fields[marker] = selector.EntitySelector({"domain": domain})
    for key, options in CHOICES.items():
        fields[field(key)] = selector.SelectSelector({"options": options, "mode": "dropdown"})
    for key, (low, high, step, _) in SLIDERS.items():
        fields[field(key)] = selector.NumberSelector({"min": low, "max": high, "step": step})
    for key in FLAGS:
        fields[field(key)] = selector.BooleanSelector()
    return vol.Schema(fields)


class AddressSteps:
    """Shared interactive steps for installation and later edits."""

    async def start(self, previous):
        self._sky_values = dict(previous)
        self._sky_results = []
        return self.async_show_menu(step_id=self._initial_step, menu_options=["address", "settings"])

    async def _lookup(self, path, params):
        session = async_get_clientsession(self.hass)
        async with session.get(f"{BASE}/{path}", params=params, headers={"User-Agent": AGENT},
                               timeout=7) as response:
            response.raise_for_status()
            return await response.json()

    async def async_step_address(self, user_input=None):
        errors = {}
        values = user_input or {}
        if user_input is not None:
            if values.get("manual"):
                return await self.async_step_settings()
            try:
                async with asyncio.timeout(16):
                    self._sky_results = await search(values, self._lookup)
                if self._sky_results:
                    self._sky_hebrew = any("\u05d0" <= c <= "\u05ea" for c in values.get("city","") + values.get("street",""))
                    return await self.async_step_results()
                errors["base"] = "no_matches"
            except ValueError as exc:
                errors["base"] = "invalid_address" if str(exc) == "invalid_address" else "lookup_failed"
            except (aiohttp.ClientError, TimeoutError):
                errors["base"] = "lookup_failed"
        fields = {}
        for key in ("city", "street", "number"):
            fields[vol.Optional(key, description={"suggested_value": values.get(key, "")})] = vol.All(str,vol.Length(max=120))
        fields[vol.Required("israel", default=values.get("israel", True))] = selector.BooleanSelector()
        fields[vol.Optional("manual", default=False)] = selector.BooleanSelector()
        return self.async_show_form(step_id="address", data_schema=vol.Schema(fields), errors=errors)

    async def async_step_results(self, user_input=None):
        if user_input is not None:
            choice = user_input["choice"]
            if choice == "again":
                return await self.async_step_address()
            if choice == "manual":
                return await self.async_step_settings()
            # The result form is the confirmation. Do not reopen LocationSelector.
            point = dict(self._sky_results[int(choice)][3])
            data = {**DEFAULTS, **self._sky_values, "location": point}
            self._sky_results = []
            return self.async_create_entry(title=self._entry_title, data=data)
        he = self._sky_hebrew or self.hass.config.language == "he"
        kinds = {"house":"מספר בית", "street":"רחוב בלבד", "area":"התאמה חלקית"} if he else {
            "house":"House number", "street":"Street only", "area":"Partial match"}
        options = []
        for i, (_, kind, label, point) in enumerate(self._sky_results):
            coords = f"{point['latitude']:.5f}, {point['longitude']:.5f}"
            options.append({"value": str(i), "label": f"{kinds[kind]} · {label} ({coords})"})
        options.extend([{"value":"again","label":"חיפוש נוסף" if he else "Search again"},
                        {"value":"manual","label":"בחירה ידנית במפה" if he else "Pick on map"}])
        return self.async_show_form(step_id="results", data_schema=vol.Schema({
            vol.Required("choice"):selector.SelectSelector({"options":options,"mode":"list"})
        }))

    async def async_step_settings(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(title=self._entry_title, data=user_input)
        return self.async_show_form(step_id="settings", data_schema=schema(self.hass, self._sky_values))


class SkyFlow(AddressSteps, config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1
    _initial_step = "user"
    _entry_title = "Cinematic Sky"

    async def async_step_user(self, user_input=None):
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        return await self.start({})

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return SkyOptions()


class SkyOptions(AddressSteps, config_entries.OptionsFlow):
    _initial_step = "init"
    _entry_title = ""

    async def async_step_init(self, user_input=None):
        return await self.start(self.config_entry.options or self.config_entry.data)
