const assert=require('node:assert/strict')
global.HTMLElement=class {}
global.window={}
let Card
global.customElements={get(){},define(name,cls){Card=cls}}
require('../dist/ha-cinematic-sky.js')
const card=new Card()
card.setConfig({sky_entity:'sensor.cinematic_sky'})
card.hass={states:{'sensor.cinematic_sky':{state:'rainy',attributes:{elevation:8,azimuth:241,lightning:false,animations:false}},'sun.sun':{attributes:{elevation:32}}}}
assert.equal(card.goal.elevation,8)
assert.equal(card.goal.azimuth,241)
assert.equal(card.paused,true)
assert.equal(card.flashes,false)
assert.ok(card.goal.rain>0)
card.setConfig({weather_entity:'weather.demo'})
assert.equal(card.goal.elevation,32)
assert.equal(card.paused,false)
