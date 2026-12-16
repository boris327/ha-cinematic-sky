(() => {
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,f)=>a+(b-a)*f
const mod=(a,b)=>((a%b)+b)%b
const rand=i=>mod(Math.sin(i*137.23+19)*43758,1)

// Periodic fractal noise so both drifting cloud layers wrap seamlessly.
function clouds(){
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
  img.data.set([light-10,light-4,light,255*clamp((v+.12)*3.6)],4*i)
 })
 ctx.putImageData(img,0,0)
 return c
}
let texture
class Sky extends HTMLElement {
 setConfig(config){
  config={...config,weather_entity:config.sky_entity||config.weather_entity||'sensor.cinematic_sky'}
  this.cfg=config
  if(this.data)this.hass=this.data
 }
 static getStubConfig(){return {sky_entity:'sensor.cinematic_sky'}}
 getCardSize(){return 0}
 getGridOptions(){return {columns:1,rows:1}}
 set hass(data){
  this.data=data
  if(!this.cfg)return
  const w=data.states[this.cfg.weather_entity],s=(this.cfg.sky_entity||this.cfg.weather_entity==='sensor.cinematic_sky')?w:data.states[this.cfg.sun_entity||'sun.sun']
  const a=w?.attributes||{}, state=w?.state||'sunny'
  const rain=/rain|pouring/.test(state), snow=/snow|hail/.test(state)
  const heavy=rain||snow||state==='lightning'
  this.goal={
   elevation:s?.attributes?.elevation??(s?.state==='below_horizon'||state==='clear-night'?-22:42),
   azimuth:s?.attributes?.azimuth??180,
   cover:heavy?1:clamp((a.cloud_coverage??({cloudy:95,partlycloudy:55,fog:88,'windy-variant':65}[state]??10))/100),
   rain:rain?(state==='pouring'?1:.57):0,snow:+snow,fog:+(state==='fog'),
   wind:Math.min(45,Number(a.wind_speed)||4)*-Math.sin((a.wind_bearing??270)*Math.PI/180),
   storm:+state.includes('lightning')
  }
  this.current??={...this.goal}
  const phase=this.goal.elevation < -5?'night':this.goal.elevation<8?(this.goal.azimuth<180?'sunrise':'sunset'):'day'
  const clips=this.cfg.videos||{}
  this.url=clips[state+'_'+phase]||clips[state]||clips[phase]||''
  const previous=this.paused
  this.paused=a.animations===false
  this.flashes=this.cfg.lightning??a.lightning??true
  this.syncVideo()
  if(this.layer&&previous!==this.paused)this.resume()
  if(this.layer&&this.still)this.paint(0)
 }
 get still(){return this.motion.matches||this.paused}
 syncVideo(){
  if(!this.layer||this.url===this.active)return
  this.active=this.url
  const old=this.video
  if(old){old.style.opacity=0;setTimeout(()=>{old.pause();old.remove()},12000)}
  this.video=null
  if(!/^\/local\//.test(this.url))return
  const v=this.video=document.createElement('video')
  v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 12s'
  v.loop=v.muted=v.playsInline=true
  v.onplaying=()=>{if(this.video===v)v.style.opacity=.76}
  v.onerror=()=>v.style.opacity=0
  v.src=this.url
  this.layer.insertBefore(v,this.fg)
  if(!document.hidden&&!this.still)v.play().catch(()=>{})
 }
 connectedCallback(){
  this.style.display='none'
  let host=this
  while(host&&!['HUI-VIEW','HUI-MASONRY-VIEW','HUI-SECTIONS-VIEW','HUI-PANEL-VIEW','HUI-SIDEBAR-VIEW','SKY-DEMO'].includes(host.tagName))
   host=host.parentElement||host.getRootNode().host
  if(!host)return
  this.hostView=host
  this.prev=host.style.isolation
  host.style.isolation='isolate'
  const layer=this.layer=document.createElement('div')
  layer.style.cssText='position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden'
  layer.setAttribute('aria-hidden','true')
  this.bg=document.createElement('canvas')
  this.fg=document.createElement('canvas')
  for(const c of [this.bg,this.fg])c.style.cssText='position:absolute;inset:0;width:100%;height:100%'
  layer.append(this.bg,this.fg)
  ;(host.shadowRoot||host).prepend(layer)
  this.motion=matchMedia('(prefers-reduced-motion: reduce)')
  this.syncVideo()
  this.offset=this.time=0
  let last=0
  const frame=now=>{
   if(now-last>=40){
    this.paint(Math.min(.1,(now-last)/1000));last=now
   }
   this.id=requestAnimationFrame(frame)
  }
  this.resume=()=>{
   cancelAnimationFrame(this.id)
   if(document.hidden||this.still){this.video?.pause();this.paint(0);return}
   this.video?.play().catch(()=>{})
   this.id=requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',this.resume)
  this.motion.addEventListener('change',this.resume)
  this.resume()
 }
 disconnectedCallback(){
  if(!this.layer)return
  cancelAnimationFrame(this.id)
  document.removeEventListener('visibilitychange',this.resume)
  this.motion.removeEventListener('change',this.resume)
  this.hostView.style.isolation=this.prev
  this.layer.querySelectorAll('video').forEach(v=>v.pause())
  this.layer.remove()
  this.layer=this.active=this.video=null
 }
 paint(dt){
  if(!this.current)return
  const p=this.current
  for(const k in p)p[k]=mix(p[k],this.goal[k],dt?1-Math.exp(-dt/4):1)
  const t=this.time+=dt
  this.offset+=p.wind*dt
  const scale=Math.min(1,1600/Math.max(innerWidth,innerHeight))
  const W=Math.round(innerWidth*scale),H=Math.round(innerHeight*scale)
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
  b.fillStyle='white'
  for(let i=0;i<260;i++){
   b.globalAlpha=(1-day)*(1-gold)*(.6+.35*Math.sin(i+t))
   b.fillRect(rand(i)*W,rand(i+540)*H*.82,1+rand(i),1.5)
  }
  b.globalAlpha=1
  const orb=(x,y,r,alpha)=>{
   const glow=f.createRadialGradient(x,y,0,x,y,12*r)
   for(const [stop,col] of [[0,'#fff'],[.081,'#fffce5'],[.087,'#ffe6a6cc'],[.22,'#ffda8755'],[1,'#ffca7100']])glow.addColorStop(stop,col)
   f.globalAlpha=alpha;f.fillStyle=glow;f.fillRect(0,0,W,H)
  }
  orb(W*(.1+.8*clamp((p.azimuth-60)/240)),H*(.94-.8*Math.sin(e*Math.PI/180)),Math.min(W,H)*.047,clamp((e+5)/6))
  orb(.73*W,.24*H,Math.min(W,H)*.024,clamp((-e-5)/10))
  texture??=clouds()
  for(const speed of [1,2]){
   const width=Math.max(W,H*1.6)*(.9+.2*speed)
   const x=mod(this.offset*speed*.65+speed*471,width)
   f.globalAlpha=p.cover*(.45+.48*day)
   for(const left of [x-width,x])f.drawImage(texture,left,-H*.13*speed,width,H*(.68+p.cover*.61))
  }
  f.globalAlpha=p.cover*.62;f.fillStyle='#182637';f.fillRect(0,0,W,H)
  f.globalAlpha=p.fog*.67;f.fillStyle='#c4ced4';f.fillRect(0,0,W,H)
  f.fillStyle=f.strokeStyle='#ecf7ff'
  for(let i=0;i<650;i++){
   const z=.4+rand(i+98),snow=i%2===0
   f.globalAlpha=(snow?p.snow:p.rain)*.48
   if(f.globalAlpha<.01)continue
   const x=mod(rand(i)*W+this.offset*z*6+(snow?25*Math.sin(t+i):0),W)
   const y=mod(rand(i+42)*H+t*z*(snow?55:740),H)
   f.beginPath()
   if(snow){f.arc(x,y,z*2,0,7);f.fill()}
   else{f.moveTo(x,y);f.lineTo(x+p.wind*.15,y+z*18);f.stroke()}
  }
  if(p.storm>.5&&!this.still&&this.flashes){
   f.globalAlpha=.32*Math.exp(-mod(t+3,11)*6);f.fillRect(0,0,W,H)
  }
  f.globalAlpha=1
 }
}
if(!customElements.get('ha-cinematic-sky')){
 customElements.define('ha-cinematic-sky',Sky)
 ;(window.customCards??=[]).push({type:'ha-cinematic-sky',name:'Cinematic Sky',description:'Animated sky for this dashboard view'})
}
})()



