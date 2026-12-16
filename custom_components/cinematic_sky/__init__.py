"""Load the bundled dashboard module once, including across options reloads."""
from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform

DOMAIN = "cinematic_sky"
PLATFORMS = [Platform.SENSOR]
CARD = "ha-cinematic-sky.js"
PATH = f"/cinematic_sky/{CARD}"
MODULE = f"{PATH}?v=2.0.0-beta.1"


async def async_setup(hass, config):
    await hass.http.async_register_static_paths([
        StaticPathConfig(PATH, str(Path(__file__).parent / "www" / CARD), False),
        StaticPathConfig("/cinematic_sky/sky", str(Path(__file__).parent / "www" / "sky"), False),
    ])
    return True


async def async_setup_entry(hass, entry):
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    frontend.add_extra_js_url(hass, MODULE)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, MODULE))
    entry.async_on_unload(entry.add_update_listener(_reload))
    return True


async def _reload(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


