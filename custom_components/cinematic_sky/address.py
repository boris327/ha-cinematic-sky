"""Address lookup helpers. Never persist query text or result lists."""
import re
import unicodedata

BASE = "https://photon.komoot.io"
AGENT = "CinematicSky/1.1 (https://github.com/boris327/ha-cinematic-sky)"


def clean(text):
    return " ".join(unicodedata.normalize("NFC", str(text)).split())


def normalize(text):
    return re.sub(r"[\W_\u0591-\u05c7]+", "", clean(text).casefold())


def queries(values):
    city = clean(values.get("city", ""))
    street = re.sub(r"^(?:רחוב|רח[׳']|street)\s+", "", clean(values.get("street", "")), flags=re.I)
    number = clean(values.get("number", ""))
    if street and not number:
        match = re.fullmatch(r"(.+?)\s+(\d+[א-תa-zA-Z]?)", street)
        if match and not match[1].endswith(("כביש", "דרך מספר")):
            street, number = match.groups()
    if not city or (number and not street):
        raise ValueError("invalid_address")
    shared = {"limit": 10}
    if values.get("israel", True):
        shared["countrycode"] = "IL"
    fields = {"city": city, "street": street, "housenumber": number}
    first = {k: v for k, v in fields.items() if v}
    yield "structured", {**shared, **first}, fields
    if street:
        yield "api", {**shared, "q": f"{street} {number}, {city}".replace(" ,", ",")}, fields
    if number:
        yield "structured", {**shared, "city": city, "street": street}, fields


def matches(payload, fields):
    if not isinstance(payload, dict) or not isinstance(payload.get("features"), list):
        raise ValueError("bad_response")
    for feature in payload["features"]:
        try:
            props = feature["properties"]
            lon, lat = map(float, feature["geometry"]["coordinates"][:2])
            if not isinstance(props, dict) or not (-90 <= lat <= 90 and -180 <= lon <= 180):
                continue
        except (KeyError, TypeError, ValueError, AttributeError):
            continue
        number = clean(props.get("housenumber") or "")
        name = clean(props.get("name") or "")
        street = clean(props.get("street") or (name if props.get("type") == "street" else ""))
        city = clean(props.get("city") or props.get("locality") or props.get("town") or name)
        if not (name or city or street):
            continue
        street_ok = not fields["street"] or normalize(street) == normalize(fields["street"])
        target = normalize(fields["city"])
        city_ok = bool(target) and (normalize(city) == target or normalize(city).startswith(target) and len(target) >= 5)
        num_ok = bool(number) and normalize(number) == normalize(fields["housenumber"])
        score = int(city_ok)*8 + int(street_ok)*4 + int(num_ok)*2
        if not fields["housenumber"] and not number:
            score += 1
        if fields["housenumber"] and number and not num_ok:
            continue
        kind = "house" if num_ok and city_ok and street_ok else "street" if street and not number else "area"
        parts = [f"{street} {number}".strip(), city, props.get("district"), name, props.get("country")]
        label = ", ".join(dict.fromkeys(clean(v) for v in parts if v))
        yield score, kind, label, {"latitude":lat, "longitude":lon}


async def search(values, fetch):
    seen = {}
    for path, params, fields in queries(values):
        payload = await fetch(path, params)
        for row in matches(payload, fields):
            point = row[3]
            key = (round(point["latitude"], 5), round(point["longitude"], 5))
            if key not in seen or row[0] > seen[key][0]:
                seen[key] = row
        if any(r[1] == "house" for r in seen.values()):
            break
        if not fields["housenumber"] and any(r[0] >= 12 for r in seen.values()):
            break
    return sorted(seen.values(), key=lambda x: -x[0])[:10]
