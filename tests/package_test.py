"""Offline checks for the HACS installation payload."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
package = root / "custom_components/cinematic_sky"
manifest = json.loads((package / "manifest.json").read_text(encoding="utf8"))
assert manifest["domain"] == package.name
assert manifest["version"] in (package / "__init__.py").read_text(encoding="utf8")
assert "filename" not in json.loads((root / "hacs.json").read_text())
assert (package / "brand/icon.png").read_bytes().startswith(b"\x89PNG")
assert (package / "www/ha-cinematic-sky.js").read_bytes() == (root / "dist/ha-cinematic-sky.js").read_bytes()
for file in package.rglob("*.json"):
    json.loads(file.read_text(encoding="utf8"))
for file in package.glob("*.py"):
    compile(file.read_text(encoding="utf8"), str(file), "exec")
for name in ("day", "dusk", "night", "rain"):
    payload=(package / "www" / "sky" / (name + ".mp4")).read_bytes()
    assert payload[4:8] == b"ftyp" and b"avc1" in payload
