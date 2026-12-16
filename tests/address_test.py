"""Offline regression tests for address search."""
import asyncio
import runpy
from pathlib import Path

mod=runpy.run_path(str(Path(__file__).resolve().parents[1]/"custom_components/cinematic_sky/address.py"))
search=mod["search"]
queries=mod["queries"]
address={"city":"תל אביב","street":"רחוב אבן גבירול 69","israel":True}

def feature(number, i=0):
    return {"properties":{"street":"אבן גבירול","city":"תל אביב-יפו","housenumber":number},
            "geometry":{"coordinates":[34.78+i*.002,32.08]}}

async def main():
    calls=[]
    async def exact(path, params):
        calls.append((path,params))
        return {"features":[feature("70"),feature("69"),feature("69"),None,{}]}
    rows=await search(address,exact)
    assert len(rows)==1 and rows[0][1]=="house"
    assert rows[0][3]=={"latitude":32.08,"longitude":34.78}
    assert len(calls)==1 and calls[0][1]["street"]=="אבן גבירול" and calls[0][1]["countrycode"]=="IL"
    assert next(queries({"city":"London","israel":False}))[1].get("countrycode") is None
    async def fallback(path,params):
        if path=="api" or "housenumber" in params:
            return {"features":[]}
        return {"features":[feature("",i) for i in range(15)]}
    rows=await search(address,fallback)
    assert len(rows)==10 and all(r[1]=="street" for r in rows)
    for invalid in ({},{"city":"   "},{"city":"Haifa","number":"4"}):
        try:
            await search(invalid,exact)
        except ValueError as exc:
            assert str(exc)=="invalid_address"
        else:
            raise AssertionError("invalid query sent")
    print("Address tests passed")

asyncio.run(main())
