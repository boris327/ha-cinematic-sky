"""Configure a sky without changing the Home Assistant home zone."""
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import selector

from . import DOMAIN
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


class SkyFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="Cinematic Sky", data=user_input)
        return self.async_show_form(step_id="user", data_schema=schema(self.hass, {}))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return SkyOptions()


class SkyOptions(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(title="", data=user_input)
        return self.async_show_form(
            step_id="init",
            data_schema=schema(self.hass, self.config_entry.options or self.config_entry.data),
        )
