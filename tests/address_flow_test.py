from pathlib import Path
import asyncio,sys,runpy,voluptuous as vol
from types import SimpleNamespace as Obj
class Selector:
 def __init__(self,*args):pass
 def __call__(self,x):return x
selector=Obj(**{k+'Selector':Selector for k in ('Location','Entity','Boolean','Number','Select')})
d=Path(__file__).resolve().parents[1]/'custom_components/cinematic_sky'
s=(d/'config_flow.py').read_text(encoding='utf8')
scope={**runpy.run_path(str(d/'settings.py')),**runpy.run_path(str(d/'address.py')), 'selector':selector,'asyncio':asyncio,'vol':vol,'aiohttp':Obj(ClientError=OSError)}
exec(s[s.index('def schema'):s.index('class SkyFlow')],scope)
class Flow(scope['AddressSteps']):
 _initial_step='init'
 _entry_title=''
 hass=Obj(config=Obj(language='en',latitude=30,longitude=39))
 def async_show_menu(self,**kwargs):return kwargs
 def async_show_form(self,**kwargs):return kwargs
 def async_create_entry(self,**kwargs):return kwargs
 async def _lookup(self,path,params):
  return {'features':[{'properties':{'street':'Example','city':'London','housenumber':'5'},'geometry':{'coordinates':[-.1,51.5]}}]}
async def main():
 f=Flow()
 prev=dict(location={'latitude':42,'longitude':44},lightning=False,animations=True,primary='weather.example')
 await f.start(prev)
 form=await f.async_step_address({'city':'London','street':'Example','number':'5','israel':False})
 assert form['step_id']=='results'
 final=await f.async_step_results({'choice':'0'})
 assert 'step_id' not in final
 updated=final['data']
 assert updated['primary']=='weather.example' and updated['animations']
 assert updated['location']=={'latitude':51.5,'longitude':-.1}
 await f.start({})
 await f.async_step_address({'city':'London','street':'Example','number':'5'})
 new=await f.async_step_results({'choice':'0'})
 assert new['data']['location']==updated['location'] and new['data']['style']=='video'
 await f.start(prev)
 await f.async_step_address({'city':'London'})
 assert (await f.async_step_results({'choice':'again'}))['step_id']=='address'
 await f.async_step_address({'city':'London'})
 assert (await f.async_step_results({'choice':'manual'}))['step_id']=='settings'
 assert updated['location']['latitude']==51.5 and prev['location']['latitude']==42 and not updated['lightning']
 assert 'city' not in updated and 'street' not in updated
 await f.start(prev)
 assert (await f.async_step_address({'manual':True}))['data_schema']({})['location']==prev['location']
 async def offline(*a):raise TimeoutError()
 f._lookup=offline
 assert (await f.async_step_address({'city':'London'}))['errors']['base']=='lookup_failed'
 print('PASS: options flow, manual skip, lookup failure, old location unchanged')
asyncio.run(main())
