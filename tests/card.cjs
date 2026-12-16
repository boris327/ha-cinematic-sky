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
const gradients={addColorStop(){}}
const draws=[]
let drops=0
const ctx=new Proxy({
 createLinearGradient:()=>gradients,createRadialGradient:()=>gradients,
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 drawImage:(_,x,y)=>draws.push([x,y,ctx.globalAlpha]),
 lineTo:(x,y)=>{if(y!==global.innerHeight*.55)drops++}
},{get:(o,k)=>o[k]??(()=>{})})
global.innerWidth=1280
global.innerHeight=720
global.document={createElement:()=>({getContext:()=>ctx})}
for(const bearing of [0,90,180,270]){
 const sky=new Card()
 sky.setConfig({})
 sky.hass={states:{'sensor.cinematic_sky':{state:'sunny',attributes:{
  elevation:44,cloud_coverage:0,wind_bearing:bearing,wind_speed:bearing===0?0:16
 }}}}
 sky.bg=document.createElement('canvas')
 sky.fg=document.createElement('canvas')
 sky.time=sky.offset=sky.fallOffset=0
 sky.motion={matches:false}
 draws.length=drops=0
 sky.paint(.05)
 for(let i=0;i<20;i++)sky.paint(.05)
 assert.ok(draws[0][2]>0)
 assert.ok(Math.abs(draws[120][0]-draws[0][0])>8)
 assert.equal(drops,0)
 sky.motion.matches=true
 assert.equal(sky.still,true)
 sky.setConfig({preview:'rainy',animations:'always'})
 assert.equal(sky.still,false)
 sky.paint(.05)
 assert.ok(drops>300)
 sky.setConfig({})
 assert.equal(sky.current.rain,0)
}
console.log('PASS: 4 wind directions, calm sky, rain preview and motion controls')
const override=new Card()
override.setConfig({rain_entity:'binary_sensor.rain'})
override.hass={states:{}}
assert.equal(override.goal.cover,1)
override.hass={states:{'sensor.cinematic_sky':{state:'sunny',attributes:{cloud_coverage:0}},'binary_sensor.rain':{state:'on'}}}
assert.ok(override.goal.rain>0)
assert.equal(override.goal.cover,1)

const video=new Card()
video.setConfig({sky_entity:'sensor.example'})
for(const [state,elevation,clip] of [['rainy',45,'rain'],['sunny',41,'day'],['partlycloudy',2,'dusk'],['clear-night',-15,'night']]){
 video.hass={states:{'sensor.example':{state,attributes:{style:'video',elevation}}}}
 assert.equal(video.url,'/cinematic_sky/sky/'+clip+'.mp4?v=1.0.0')
}
video.setConfig({style:'natural',sky_entity:'sensor.example'})
assert.equal(video.url,'')
