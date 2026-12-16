const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,f)=>a+(b-a)*f
const mod=(a,b)=>((a%b)+b)%b
const rand=i=>mod(Math.sin(i*137.23+19)*43758,1)

// Periodic fractal noise so both drifting cloud layers wrap seamlessly.
function clouds(dark=false){
 const c=document.createElement('canvas')
 c.width=768;c.height=384
 const ctx=c.getContext('2d'), img=ctx.createImageData(768,384)
 const noise=new Float32Array(768*384)
 const smooth=t=>t*t*(3-2*t)
 for(let n=4;n<=256;n*=2){
  const grid=Float32Array.from({length:n*n},(_,i)=>rand(i+n))
  for(let y=0;y<384;y++){
   const v=y*n/384,j=Math.floor(v),fy=smooth(v-j)
   for(let x=0;x<768;x++){
    const u=x*n/768,i=Math.floor(u),fx=smooth(u-i)
    const row=k=>mix(grid[k*n+i],grid[k*n+(i+1)%n],fx)
    noise[y*768+x]+=(mix(row(j),row((j+1)%n),fy)-.5)*Math.pow(4/n,.78)
   }
  }
 }
 noise.forEach((v,i)=>{
  const light=205+160*(v-noise[Math.max(0,i-768*7)])+40*v
  const shade=light*.53-55+v*45
  img.data.set(dark?[shade,shade+10,shade+24,255*clamp((v+.22)*3.1)]:
    [light-10,light-4,light,255*clamp((v+.12)*3.6)],4*i)
 })
 ctx.putImageData(img,0,0)
 return c
}
let texture,stormTexture
// Premultiplied, three-layer cloud deck. Render at an independent resolution.
function cloudEngine(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false})
 if(!gl)return null
 const program=gl.createProgram()
 function compile(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`attribute vec2 pos;
 void main(){gl_Position=vec4(pos,0.,1.);}`)
 compile(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform vec4 scene,air,deck,light;
 float hash(vec2 v){
  vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
 }
 float noise(vec2 q){
  vec2 i=floor(q),u=fract(q);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float fbm(vec2 p){
  float f=0.,a=.52;
  for(int i=0;i<5;i++){
   f+=a*noise(p);
   p=mat2(1.68,1.21,-1.21,1.68)*p+3.7;
   a*=.49;
  }
  return f;
 }
 void main(){
  vec2 uv=gl_FragCoord.xy/scene.xy;
  vec4 col=vec4(0.);
  for(int i=0;i<3;i++){
   float k=float(i), cloud=deck[i];
   float drift=scene.z*(.48+.6*k);
   vec2 p=vec2((uv.x-.5)*scene.x/scene.y-drift,uv.y*(1.6+.36*k));
   p*=(2.9-k*.52)*mix(1.,.8+.3*k,clamp(air.w-.5,0.,1.));
   p+=vec2(k*19.,scene.w*(.009+.004*k));
   float w=fbm(p+vec2(0.,scene.w*.025));
   float d=fbm(p+w*.85);
   float shape=.34*w+.66*d;
   float cutoff=.72-.41*cloud+.12*(1.-uv.y);
   float opacity=smoothstep(cutoff-.095,cutoff+.09,shape)*smoothstep(0.,.16,cloud);
   float rim=clamp(.55+(d-fbm(p+w*.85+vec2(.04,.09)))*3.2,0.,1.);
   float glow=exp(-3.1*distance(uv,light.xy));
   vec3 top=mix(vec3(.36,.43,.53),vec3(1.,.99,.96),rim);
   top+=vec3(.38,.16,.015)*air.z*(.5+glow);
   vec3 dark=mix(vec3(.095,.13,.19),vec3(.48,.54,.62),rim);
   float sunward=fbm(p+w*.85+normalize(light.xy-uv+vec2(.001))*.12);
   float scatter=clamp((d-sunward)*4.+.12,0.,1.);
   float thickness=smoothstep(cutoff-.02,cutoff+.18,shape);
   vec3 rgb=mix(top,dark,air.y)*(.23+.77*air.x);
   rgb*=1.-thickness*.22;
   rgb+=vec3(1.,.83,.58)*scatter*light.z*(1.-air.y)*.35;
   rgb+=glow*(1.-air.y)*vec3(.26,.22,.17)*light.z;
   float a=opacity*(.59+.16*k)*mix(.84,1.,air.y);
   col=vec4(rgb*a,a)+col*(1.-a);
  }
  gl_FragColor=col;
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const pos=gl.getAttribLocation(program,'pos')
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
 const uniforms=['scene','air','deck','light'].map(name=>gl.getUniformLocation(program,name))
 return {
  destroy(){gl.deleteBuffer(buffer);gl.deleteProgram(program)},
  draw(width,height,maxSize,shift,t,air,deck,light){
   if(gl.isContextLost())return false
   const factor=Math.min(1,maxSize/Math.max(width,height))
   const x=Math.ceil(width*factor),y=Math.ceil(height*factor)
   if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y}
   gl.viewport(0,0,x,y)
   gl.uniform4f(uniforms[0],x,y,shift/740,t)
   gl.uniform4fv(uniforms[1],air);gl.uniform4fv(uniforms[2],deck);gl.uniform4fv(uniforms[3],light)
   gl.drawArrays(gl.TRIANGLES,0,3)
   return true
  }
 }
}

class Sky extends HTMLElement {
 setConfig(config){
  config={...config,weather_entity:config.sky_entity||config.weather_entity||'sensor.cinematic_sky'}
  this.cfg=config
  if(this.data)this.hass=this.data
 }
 static getStubConfig(){return {sky_entity:'sensor.cinematic_sky'}}
 static getConfigElement(){return document.createElement('ha-cinematic-sky-editor')}
 getCardSize(){return 0}
 getGridOptions(){return {columns:1,rows:1}}
 set hass(data){
  this.data=data
  if(!this.cfg)return
  let w=data.states[this.cfg.weather_entity]
  if((this.cfg.forecast_controls??w?.attributes?.forecast_controls)===false){this.forecastStamp=null;this.forecastPlaying=false}
  this.forecastItems=forecastSamples(w?.attributes?.forecast)
  if(this.forecastStamp){
   const sample=this.forecastItems.find(item=>item.datetime===this.forecastStamp)
   if(sample)w={state:sample.condition,attributes:{...w.attributes,...sample,sky_time:sample.datetime,preview:'live',hour:'live',weather_available:true,reason:'forecast',source:'Open-Meteo forecast'}}
   else{this.forecastStamp=null;this.forecastPlaying=false}
  }
  const s=(this.forecastStamp||this.cfg.sky_entity||this.cfg.weather_entity==='sensor.cinematic_sky')?w:data.states[this.cfg.sun_entity||'sun.sun']
  const a=w?.attributes||{}
  const prefs=this.prefs={...a,...(PROFILES[this.cfg.profile||a.profile]||{}),...this.cfg}
  const demo=this.forecastStamp?null:prefs.preview==='live'?null:prefs.preview
  const localRain=!this.forecastStamp&&data.states[this.cfg.rain_entity]?.state==='on'
  this.displayTime=skyTime(a.sky_time)
  this.astronomy=Number.isFinite(a.latitude)&&Number.isFinite(a.longitude)?ephemeris(this.displayTime,a.latitude,a.longitude):null
  const missing=!w||['unknown','unavailable'].includes(w.state)||a.weather_available===false
  const state=demo||(localRain?'rainy':missing?'unknown':w.state)
  const speed=demo?28:Math.max(0,Math.min(65,Number(a.wind_speed)||0))
  const east=demo?1:-Math.sin(Number(a.wind_bearing??270)*Math.PI/180)
  const direction=east<-.12?-1:1
  const rate=Math.max(.25,Math.min(4,Number(prefs.animation_speed)||1))
  const rain=/rain|pouring/.test(state), snow=/snow|hail/.test(state)
  const heavy=rain||snow||state==='lightning'
  const overcast=heavy||['cloudy','unknown','fog'].includes(state)
  this.scene=state
  this.reason=demo?'preview':localRain?'rain_sensor':a.reason||'provider'
  const rateMM=Number(a.rain_rate_mmh)||0
  const opacity=overcast?(rain&&!localRain&&!demo&&Number.isFinite(a.cloud_coverage)?Math.max(.45,clamp(a.cloud_coverage/100)):1):clamp(((demo?null:a.cloud_coverage)??({partlycloudy:55,'windy-variant':65}[state]??10))/100)
  const layerCover=key=>clamp((demo||a[key]==null?opacity:Math.max(opacity*.65,a[key]/100))*(prefs.density??1))
  this.goal={
   elevation:demo==="clear-night"?-24:s?.attributes?.elevation??this.astronomy?.sun.elevation??(s?.state==='below_horizon'||state==='clear-night'?-22:42),
   azimuth:s?.attributes?.azimuth??this.astronomy?.sun.azimuth??180,
   cover:opacity,high:layerCover('cloud_cover_high'),mid:layerCover('cloud_cover_mid'),low:layerCover('cloud_cover_low'),
   rain:rain?clamp((state==='pouring'?1:rateMM?Math.min(1,.4+rateMM*.12):.62)*(prefs.rain_strength??1)):0,
   snow:snow&&prefs.snow!==false?1:0,hail:+(state==='hail'),
   fog:state==='fog'?1:demo?0:clamp((2200-(a.visibility??20000))/2200)*.72+clamp(((a.humidity??50)-86)/14)*.12,
   wind:speed*east,
   drift:direction*((prefs.min_drift??14)+speed*(.65+.55*Math.abs(east)))*rate,
   gust:clamp(Math.max(speed,a.wind_gust_speed||0)/36*(prefs.gust_strength??1)),
   storm:+state.includes('lightning')
  }
  if(!this.current||this.preview!==demo)this.current={...this.goal}
  this.preview=demo
  const phase=this.goal.elevation < -5?'night':this.goal.elevation<8?(this.goal.azimuth<180?'sunrise':'sunset'):'day'
  const clips=this.cfg.videos||{}
  const clip=phase==='night'?'night':overcast?'rain':phase==='day'?'day':'dusk'
  const library=this.closest?.('sky-demo')?'custom_components/cinematic_sky/www/sky/':'/cinematic_sky/sky/'
  this.url=clips[state+'_'+phase]||clips[state]||(!overcast&&clips[phase])||
   (prefs.style==='video'?library+clip+'.mp4?v=1.0.0':'')
  this.mirror=east<-.12
  this.playRate=Math.min(1.5,Math.max(.25,(.3+speed*.017)*rate))
  const previous=this.paused
  this.paused=this.cfg.animations==='off'||(this.cfg.animations!=='always'&&(a.animations===false||this.cfg.animations===false))
  this.flashes=prefs.lightning??true
  this.syncVideo()
  this.syncRuntime?.()
  if(this.layer&&(previous!==this.paused||this.lastMotion!==this.cfg.animations))this.resume()
  this.lastMotion=this.cfg.animations
  if(this.layer&&this.still)this.paint(0)
 }
 get still(){return this.paused||(this.motion?.matches&&this.cfg?.animations!=='always')}
 syncVideo(){
  if(!this.layer)return
  if(this.url===this.active){
   if(this.video){this.video.playbackRate=this.playRate;this.video.style.transform=this.mirror?'scaleX(-1)':'none'}
   return
  }
  this.active=this.url
  const old=this.video
  if(this.fading){this.fading.pause();this.fading.remove()}
  clearTimeout(this.retire)
  this.fading=old
  if(old){
   old.style.opacity=0
   this.retire=setTimeout(()=>{old.pause();old.remove();this.fading=null},3500)
  }
  this.video=null
  if(typeof this.url!=='string')return
  if(!this.url.startsWith('/local/')&&!this.url.startsWith('/cinematic_sky/sky/')&&
    !(this.closest?.('sky-demo')&&this.url.startsWith('custom_components/cinematic_sky/www/sky/')))return
  const v=this.video=document.createElement('video')
  v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 3s'
  v.loop=v.muted=v.playsInline=true
  v.onplaying=()=>{if(this.video===v)v.style.opacity=this.scene==='sunny'?.34:.65}
  v.onerror=()=>v.style.opacity=0
  v.playbackRate=this.playRate
  v.defaultPlaybackRate=this.playRate
  v.style.transform=this.mirror?'scaleX(-1)':'none'
  v.src=this.url
  this.layer.insertBefore(v,this.cloud)
  if(!document.hidden&&!this.still)v.play().catch(()=>{})
 }
 connectedCallback(){
  this.style.display='none'
  let host=this
  while(host&&!['HUI-VIEW','HUI-MASONRY-VIEW','HUI-SECTIONS-VIEW','HUI-PANEL-VIEW','HUI-SIDEBAR-VIEW','SKY-DEMO'].includes(host.tagName))
   host=host.parentElement||host.getRootNode().host
  if(!host)return
  this.hostView=host
  this.inline=host.hasAttribute?.('data-preview')
  this.prev=host.style.isolation
  host.style.isolation='isolate'
  const layer=this.layer=document.createElement('div')
  layer.style.cssText='position:'+(this.inline?'absolute':'fixed')+';inset:0;z-index:-1;pointer-events:none;overflow:hidden'
  layer.setAttribute('aria-hidden','true')
  this.bg=document.createElement('canvas')
  this.fg=document.createElement('canvas')
  for(const c of [this.bg,this.fg])c.style.cssText='position:absolute;inset:0;width:100%;height:100%'
  this.nextReport=0
  this.cloud=document.createElement('canvas')
  this.cloud.style.cssText=this.bg.style.cssText
  try{this.gpu=cloudEngine(this.cloud)}catch(error){console.warn('Sky using Canvas',error)}
  this.contextLost=event=>{event.preventDefault();this.gpu?.destroy();this.gpu=null;this.resume?.()}
  this.contextRestored=()=>{try{this.gpu=cloudEngine(this.cloud)}catch{}this.resume?.()}
  this.cloud.addEventListener('webglcontextlost',this.contextLost)
  this.cloud.addEventListener('webglcontextrestored',this.contextRestored)
  layer.append(this.bg,this.cloud,this.fg)
  this.panel=document.createElement('output')
  this.panel.style.cssText='position:fixed;bottom:15px;left:15px;padding:12px 16px;background:#071527df;color:white;font:13px/1.6 monospace;white-space:pre-line;border-radius:14px;pointer-events:none;direction:ltr;z-index:1000'
  this.panel.hidden=true
  ;(host.shadowRoot||host).append(this.panel)
  this.resolution=720
  this.measured=0
  this.count=0
  this.since=performance.now()
  ;(host.shadowRoot||host).prepend(layer)
  this.motion=matchMedia('(prefers-reduced-motion: reduce)')
  this.syncVideo()
  this.offset=this.fallOffset=this.time=0
  let last=0
  const frame=now=>{
   const limit=this.prefs?.quality==='battery'?15:this.prefs?.fps||30
   if(now-last>=1000/limit-1){
    this.count++
    if(now-this.since>1200){
     this.measured=Math.round(this.count*1000/(now-this.since))
     if(this.measured<limit*.7)this.resolution=Math.max(320,this.resolution-120)
     this.since=now;this.count=0
    }
    this.paint(Math.min(.1,(now-last)/1000));last=now
   }
   this.id=requestAnimationFrame(frame)
  }
  this.resume=()=>{
   this.since=performance.now();this.count=0;last=0
   cancelAnimationFrame(this.id)
   if(document.hidden||this.still){this.video?.pause();this.paint(0);this.syncToolbar?.();return}
   this.video?.play().catch(()=>{})
   this.id=requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',this.resume)
  window.addEventListener('resize',this.resume)
  this.motion.addEventListener('change',this.resume)
  this.syncRuntime()
  this.minuteTimer=setInterval(()=>{if(this.data&&!document.hidden)this.hass=this.data},60000)
  this.resume()
 }
 disconnectedCallback(){
  if(!this.layer)return
  cancelAnimationFrame(this.id)
  document.removeEventListener('visibilitychange',this.resume)
  window.removeEventListener('resize',this.resume)
  this.motion.removeEventListener('change',this.resume)
  clearInterval(this.minuteTimer)
  this.cleanupRuntime()
  this.cloud.removeEventListener('webglcontextlost',this.contextLost)
  this.cloud.removeEventListener('webglcontextrestored',this.contextRestored)
  this.hostView.style.isolation=this.prev
  this.layer.querySelectorAll('video').forEach(v=>v.pause())
  clearTimeout(this.retire)
  this.fading=null
  this.panel.remove()
  this.gpu?.destroy();this.gpu=null
  this.layer.remove()
  this.layer=this.active=this.video=null
 }
 paint(dt){
  if(!this.current)return
  this.advanceForecast(dt)
  const p=this.current,q=this.prefs
  const cap=({low:440,medium:760,high:1280,battery:320})[q.quality]||this.resolution||720
  if(this.layer){
   const filter='brightness('+((q.brightness??1)*(1-(q.dim??0)/100))+') contrast('+(q.contrast??1)+') saturate('+(q.style==='soft'?.72:1)+')'
   if(this.layer.style.filter!==filter)this.layer.style.filter=filter
  }
  for(const k in p){const f=dt?1-Math.exp(-dt/(this.prefs.transition_seconds||4)):1;p[k]=k==='azimuth'?p[k]+(((this.goal[k]-p[k]+540)%360)-180)*f:mix(p[k],this.goal[k],f)}
  const t=this.time+=dt
  this.offset+=p.drift*dt*(1+.15*Math.sin(t*.77))
  this.fallOffset+=p.wind*dt
  const vw=this.inline?this.hostView.clientWidth:innerWidth,vh=this.inline?this.hostView.clientHeight:innerHeight
  const scale=Math.min(1,Math.min(1800,cap*2.4)/Math.max(vw,vh))
  const W=Math.round(vw*scale),H=Math.round(vh*scale)
  if(!W||!H)return
  for(const c of [this.bg,this.fg]){
   if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  }
  const b=this.bg.getContext('2d'),f=this.fg.getContext('2d')
  f.clearRect(0,0,W,H)
  const e=p.elevation,day=clamp((e+10)/25),gold=clamp(1-Math.abs(e-1)/12)
  const color=(night,noon,sunset)=>'rgb('+night.map((v,i)=>mix(mix(v,noon[i],day),sunset[i],gold)).join(',')+')'
  const g=b.createLinearGradient(0,0,0,H)
  g.addColorStop(0,color([4,9,28],[12,76,153],[43,53,112]))
  g.addColorStop(.64,color([22,38,73],[95,185,235],[229,109,104]))
  g.addColorStop(1,color([55,69,95],[220,246,255],[255,206,122]))
  b.fillStyle=g;b.fillRect(0,0,W,H)
  const gloom=clamp((p.cover-.59)/.31)
  const grey=b.createLinearGradient(0,0,0,H)
  grey.addColorStop(0,day>.4?'#303f51':'#101828')
  grey.addColorStop(1,day>.4?'#a3b2bc':'#303d4c')
  b.globalAlpha=gloom;b.fillStyle=grey;b.fillRect(0,0,W,H)
  drawStars(b,W,H,q,this.displayTime||Date.now(),day,gloom,t)
  b.globalAlpha=1
  if(q.stars!==false&&q.shooting_stars!==false&&day<.15&&mod(t+31,137)<.9&&!this.still){
   const x=W*(.14+mod(t+31,137)*.4),y=H*(.11+mod(t+31,137)*.2)
   b.globalAlpha=(1-gloom)*.75;b.strokeStyle='#fff';b.beginPath();b.moveTo(x,y);b.lineTo(x-35,y-13);b.stroke();b.globalAlpha=1
  }
  const orb=(x,y,r,alpha)=>{
   const glow=b.createRadialGradient(x,y,0,x,y,12*r)
   for(const [stop,col] of [[0,'#fff'],[.081,'#fffce5'],[.087,'#ffe6a6cc'],[.22,'#ffda8755'],[1,'#ffca7100']])glow.addColorStop(stop,col)
   b.globalAlpha=alpha*(1-gloom)
   if(q.glow===false){b.fillStyle='#fff6df';b.beginPath();b.arc(x,y,r,0,7);b.fill()}
   else{b.fillStyle=glow;b.fillRect(0,0,W,H)}
   b.globalAlpha=1
  }
  const projected=projectSky(p.azimuth,e,finite(q.sky_bearing,180))
  const sx=projected.x,sy=projected.y
  const solar=q.sun===false||!projected.visible?0:clamp((e+5)/6)*(q.shortwave_radiation==null||this.preview?1:.62+.38*clamp(q.shortwave_radiation/480))
  if(q.glow!==false&&solar>.1&&gloom<1){
   b.save()
   b.translate(W*sx,H*sy)
   b.globalAlpha=(1-gloom)*solar*.06
   const rays=b.createLinearGradient(0,0,0,H*.55)
   rays.addColorStop(0,'#fff6cc');rays.addColorStop(1,'#fff6cc00')
   b.fillStyle=rays
   for(let i=0;i<12;i++){
    b.save();b.rotate((rand(i+33)-.5)*2+.035*Math.sin(t*.3+i))
    b.beginPath();b.moveTo(0,0);b.lineTo(-W*.026,H*.55);b.lineTo(W*.018,H*.55);b.fill();b.restore()
   }
   b.restore()
  }
  orb(W*sx,H*sy,Math.min(W,H)*.047,solar)
  if(this.astronomy&&!this.preview)drawMoon(b,W,H,q,this.astronomy,day,gloom)
  else if(q.moon!==false&&e< -5){
   const r=Math.min(W,H)*.028
   const phase=(q.moon_phase??.46)*2*Math.PI
   b.fillStyle='#fff6db';b.globalAlpha=clamp((-e-5)/10)*(1-gloom)
   for(let i=-r;i<=r;i++){
    const half=Math.sqrt(r*r-i*i),sign=phase<Math.PI?1:-1
    b.fillRect(W*.73+sign*half*Math.cos(phase),H*.24+i,sign*half*(1-Math.cos(phase)),1.1)
   }
   b.globalAlpha=1
  }
  const floor=q.clear_clouds===false||q.density===0?0:.34
  const deck=[p.high,p.mid,p.low].map(n=>Math.max(floor,n))
  const gpu=this.gpu?.draw(W,H,cap,this.offset*(q.depth??1),t,[day,gloom,gold,q.depth??1],[...deck,0],[sx,1-sy,solar,0])
  if(this.cloud){this.cloud.hidden=!gpu;this.cloud.style.opacity=this.video&&!this.video.paused?.65:1}
  if(this.panel){
   this.panel.hidden=!q.diagnostics
   if(q.diagnostics&&(!this.nextReport||t>=this.nextReport||!dt)){this.nextReport=t+.35;this.panel.textContent=[
    'CINEMATIC SKY   /   '+(gpu?'WebGL':'Canvas')+'   '+(this.still?'paused':this.measured+' fps')+(this.video&&!this.video.paused?' + MP4':''),
    this.scene+'   -   '+this.reason+'   -   '+(q.source||this.cfg.weather_entity),
    'Clouds '+Math.round(p.cover*100)+'%   Wind '+(q.wind_speed??'-')+' km/h   Rain '+(q.rain_rate_mmh==null||this.preview?'-':Number(q.rain_rate_mmh).toFixed(2)+' mm/h'),
    'Updated '+(q.source_updated||'-')+'   Model '+(q.model_condition||'-')
   ].join('\n')}
  }
  if(!gpu){
  texture??=clouds()
  if(gloom>0)stormTexture??=clouds(true)
  const density=Math.max(floor,clamp(p.cover*(q.density??1)))
  for(const speed of [.68,1.32,2.05]){
   const width=Math.max(W,H*1.6)*(.9+.2*speed)
   const x=mod(this.offset*speed*(q.depth??1)+speed*471,width)
   for(const [sheet,weight] of [[texture,1-gloom],[stormTexture,gloom]]){
   if(!weight)continue
   f.globalAlpha=weight*density*(.35+.43*day)*(speed>2?.56:1)
   for(const left of [x-width,x])f.drawImage(sheet,left,-H*.13*speed+H*.027*Math.sin(t*.23+speed*5),width,H*(.68+p.cover*.61))
  }
  }
  }
  f.globalAlpha=p.cover*.22;f.fillStyle='#182637';f.fillRect(0,0,W,H)
  if(q.temperature!=null){
   f.globalAlpha=Math.min(.1,Math.abs(q.temperature-18)*.004)
   f.fillStyle=q.temperature>18?'#ffb75e':'#94c8ff';f.fillRect(0,0,W,H)
  }
  f.globalAlpha=p.fog*.67;f.fillStyle='#c4ced4';f.fillRect(0,0,W,H)
  f.globalAlpha=1
  drawAtmosphere(f,W,H,p,q,t,sx,sy,solar,gloom)
  drawLandscape(f,W,H,q,day,t,this.landscapeImage)
  f.fillStyle=f.strokeStyle='#ecf7ff'
  // Tapered wind streaks move faster than the cloud deck.
  if(p.gust>.04){
   f.save()
   f.lineCap='round'
   for(let i=0;i<22;i++){
    const phase=mod(t*(.18+rand(i)*.19)+rand(i+35),1)
    const dx=(p.drift<0?-1:1)*(55+rand(i+50)*125)
    const x=mod(rand(i+12)*W+this.offset*(4+2*rand(i)),W+400)-200
    const y=H*(.06+.85*rand(i+89))+16*Math.sin(t+i)
    f.globalAlpha=.32*p.gust*Math.sin(Math.PI*phase)**2
    const streak=f.createLinearGradient(x,y,x+dx,y)
    streak.addColorStop(0,'#ffffff00');streak.addColorStop(.72,'#ffffff');streak.addColorStop(1,'#ffffff00')
    f.strokeStyle=streak;f.lineWidth=.8+rand(i)
    f.beginPath();f.moveTo(x,y);f.bezierCurveTo(x+dx*.45,y-13,x+dx*.66,y+10,x+dx,y-6);f.stroke()
   }
   f.restore()
  }
  for(let i=0;i<1000;i++){
   const z=.4+rand(i+98),snow=i%2===0
   f.globalAlpha=(snow?p.snow:p.rain)*.66
   if(f.globalAlpha<.01)continue
   const x=mod(rand(i)*W+this.fallOffset*z*8+(snow?25*Math.sin(t+i):0),W)
   const y=mod(rand(i+42)*H+t*z*(snow?(p.hail>.5?520:55):740),H)
   f.beginPath()
   if(snow){f.arc(x,y,z*2,0,7);f.fill()}
   else{f.lineWidth=.45+z*.68;f.moveTo(x,y);f.lineTo(x+p.wind*.24*z,y+z*23);f.stroke()}
  }
  f.globalAlpha=1;drawGlass(f,W,H,p,q,t)
  if(p.storm>.5&&!this.motion.matches&&!this.still&&this.flashes){
   f.globalAlpha=.32*Math.exp(-mod(t+3,11)*6);f.fillRect(0,0,W,H)
  }
  f.globalAlpha=1
  this.drawWallFrame(day)
  if(this.hasAttribute?.('data-capture'))this.dispatchEvent(new Event('sky-frame'))
 }
}
attachSkyRuntime(Sky)
if(!customElements.get('ha-cinematic-sky')){
 customElements.define('ha-cinematic-sky',Sky)
 ;(window.customCards??=[]).push({type:'ha-cinematic-sky',name:'Cinematic Sky',description:'Animated sky for this dashboard view'})
}

