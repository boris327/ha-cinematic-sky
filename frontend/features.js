const PROFILES={
 custom:{},realistic:{style:'natural',density:.9,depth:1.2,glow:true,drops:true,rainbow:true},
 cinematic:{style:'natural',density:1.1,depth:1.6,contrast:1.12,glow:true,drops:true,rainbow:true},
 gentle:{style:'soft',density:.65,animation_speed:.5,rain_strength:.6,lightning:false,drops:false},
 tablet:{style:'natural',quality:'battery',fps:15,depth:.7,drops:false,glow:false,shooting_stars:false}
}
function safeLandscapeURL(value){
 if(typeof value!=='string')return ''
 if(/^\/local\/(?!\/)[^\s]+$/.test(value))return value
 if(value.length<450000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value))return value
 return ''
}
function forecastSamples(items,now=Date.now()){
 return (Array.isArray(items)?items:[]).filter(s=>s&&Number.isFinite(Date.parse(s.datetime))&&
  Date.parse(s.datetime)>=now-3600000&&Date.parse(s.datetime)<=now+86400000&&typeof s.condition==='string')
  .sort((a,b)=>Date.parse(a.datetime)-Date.parse(b.datetime)).slice(0,25)
}
function timeLabel(date,zone,locale='en'){
 try{return new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',timeZone:zone||'UTC'}).format(date)}
 catch{return new Date(date).toISOString().slice(11,16)}
}
function roundPanel(ctx,x,y,w,h,r=18){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawStars(ctx,W,H,q,date,day,gloom,time){
 if(q.stars===false||day>.7)return
 const alpha=(1-day)*(1-gloom),bearing=finite(q.sky_bearing,180)
 const located=Number.isFinite(q.latitude)&&Number.isFinite(q.longitude)
 const points=new Map()
 // Dim background stars use equatorial coordinates too, so the whole field rotates.
 for(let i=0;i<220;i++){
  let pt
  if(located){const h=horizon(rand(i)*TAU,Math.asin(rand(i+540)*2-1),date,q.latitude,q.longitude);pt=projectSky(h.azimuth,h.elevation,bearing)}
  else pt={x:rand(i),y:rand(i+540)*.82,visible:true}
  if(!pt.visible)continue
  ctx.globalAlpha=alpha*(.25+.3*rand(i+6))*(.88+.12*Math.sin(time*.7+i));ctx.fillStyle='#e1ecff'
  ctx.fillRect(pt.x*W,pt.y*H,1,1)
 }
 if(located)for(const [name,ra,dec,mag] of STAR_CATALOG){
  const h=horizon(ra*15*RAD,dec*RAD,date,q.latitude,q.longitude),p=projectSky(h.azimuth,h.elevation,bearing)
  points.set(name,p);if(!p.visible)continue
  ctx.globalAlpha=alpha;ctx.fillStyle='#f5f6ff';ctx.beginPath();ctx.arc(p.x*W,p.y*H,Math.max(.7,2-mag*.3),0,TAU);ctx.fill()
 }
 if(q.constellations&&located){ctx.strokeStyle='#a9caff';ctx.lineWidth=.7;ctx.globalAlpha=alpha*.28
  for(const line of CONSTELLATIONS)for(let i=1;i<line.length;i++){
   const a=points.get(line[i-1]),b=points.get(line[i]);if(!a?.visible||!b?.visible||Math.abs(a.x-b.x)>.4)continue
   ctx.beginPath();ctx.moveTo(a.x*W,a.y*H);ctx.lineTo(b.x*W,b.y*H);ctx.stroke()
  }
 }
 ctx.globalAlpha=1
}
function drawMoon(ctx,W,H,q,astro,day,gloom){
 if(q.moon===false||!astro)return
 const pos=projectSky(astro.moon.azimuth,astro.moon.elevation,finite(q.sky_bearing,180));if(!pos.visible)return
 const r=Math.min(W,H)*.025,x=pos.x*W,y=pos.y*H,phase=astro.phase*TAU
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=(1-gloom)*Math.max(.16,1-day)
 ctx.fillStyle='#818d9a';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()
 ctx.fillStyle='#fff3d2'
 for(let i=-r;i<=r;i++){
  const half=Math.sqrt(Math.max(0,r*r-i*i)),side=phase<Math.PI?1:-1
  ctx.fillRect(side*half*Math.cos(phase),i,side*half*(1-Math.cos(phase)),1.1)
 }
 ctx.restore()
}
function drawLandscape(ctx,W,H,q,day,t,image){
 const type=q.landscape||'none',height=Math.max(.08,Math.min(.5,finite(q.landscape_height,.22)))
 if(type==='none'&&!image)return
 const ground=H*(1-height),night=1-day
 ctx.save()
 if(image){const ratio=image.naturalWidth/image.naturalHeight;const h=Math.max(H*height,W/ratio);ctx.filter='brightness('+(0.3+.7*day)+')';ctx.drawImage(image,0,H-h,W,h);ctx.restore();return}
 const tint=day>.4?'#203d47':'#08121f';ctx.fillStyle=tint
 if(type==='sea'){
  const gradient=ctx.createLinearGradient(0,ground,0,H);gradient.addColorStop(0,day>.4?'#568b9c':'#172d49');gradient.addColorStop(1,'#0a2137');ctx.fillStyle=gradient;ctx.fillRect(0,ground,W,H-ground)
  for(let i=0;i<44;i++){const y=ground+rand(i+26)*(H-ground),x=rand(i+3)*W;ctx.strokeStyle='#d5ebff';ctx.globalAlpha=.04+.11*rand(i);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+W*(.01+.04*rand(i+8))*(1+.2*Math.sin(t+i)),y);ctx.stroke()}
 }else if(type==='mountains'){
  for(let layer=0;layer<3;layer++){ctx.fillStyle=layer===0?(day>.4?'#657c88':'#1b2b40'):layer===1?(day>.4?'#39515c':'#101f30'):tint;ctx.beginPath();ctx.moveTo(0,H)
   for(let i=0;i<=30;i++)ctx.lineTo(i*W/30,ground+layer*H*.045-(.025+rand(i+layer*19)*.12)*H)
   ctx.lineTo(W,H);ctx.closePath();ctx.fill()}
 }else if(type==='forest'){
  ctx.fillRect(0,ground+H*.08,W,H);for(let i=0;i<65;i++){const x=i*W/64,h=H*(.04+.14*rand(i+48)),base=ground+H*.13;ctx.fillStyle=i%2?tint:(day>.4?'#31564e':'#0d1c27');ctx.beginPath();ctx.moveTo(x,base-h);ctx.lineTo(x-W*.017,base);ctx.lineTo(x+W*.017,base);ctx.fill()}
 }else if(type==='city'){
  for(let i=0;i<52;i++){const x=i*W/51,w=W/49,h=H*(.035+.12*rand(i+99)),base=H*(1-height*.35);ctx.fillStyle=tint;ctx.fillRect(x,base-h,w,h+H)
   if(night>.1)for(let row=0;row<7;row++)for(let col=0;col<3;col++)if(rand(i*83+row*3+col)>.45){ctx.fillStyle='rgba(255,210,135,'+night*.7+')';ctx.fillRect(x+w*(.15+col*.25),base-h+row*h/8+4,Math.max(1,w*.1),Math.max(1,h*.035))}
  }
 }
 ctx.restore()
}
function drawAtmosphere(ctx,W,H,p,q,t,sx,sy,solar,gloom){
 ctx.save()
 // Occluded, slow light shafts through the low and middle decks.
 if(q.glow!==false&&q.quality!=='battery'&&solar>.1&&p.cover>.15&&p.cover<.9){
  ctx.globalCompositeOperation='screen'
  for(let i=0;i<7;i++){const x=W*sx+(i-3)*W*.065,open=Math.max(0,Math.sin(t*.11+i*2.3));const g=ctx.createLinearGradient(x,H*sy,x,H);g.addColorStop(0,'#ffeac800');g.addColorStop(.35,'rgba(255,234,200,'+open*.085*(1-gloom)+')');g.addColorStop(1,'#ffeac800');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,H*sy);ctx.lineTo(x+W*.16,H);ctx.lineTo(x-W*.035,H);ctx.fill()}
 }
 if(q.rainbow!==false&&p.rain>.04&&p.rain<.75&&solar>.2&&p.cover<.85&&p.elevation<42){
  const colors=['#ff6868','#ffae68','#f8e987','#8ce5ae','#8cc6ff','#b29aff'];ctx.lineWidth=H*.009;ctx.globalAlpha=.1*solar*(1-gloom)
  colors.forEach((color,i)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.arc(W*(1-sx),H*1.05,H*(.65-i*.009),Math.PI,TAU);ctx.stroke()})
 }
 if(p.fog>.03){const fog=ctx.createLinearGradient(0,H*.35,0,H);fog.addColorStop(0,'#ccd6de00');fog.addColorStop(1,'#ccd6de');ctx.globalAlpha=p.fog*.55;ctx.fillStyle=fog;ctx.fillRect(0,0,W,H)}
 ctx.restore()
}
function drawGlass(ctx,W,H,p,q,t){
 if(p.rain<.05||q.drops===false||q.quality==='battery')return
 ctx.save();const count=q.quality==='low'?22:58
 for(let i=0;i<count;i++){
  const r=(1.5+rand(i+88)*4.5)*W/1280,cycle=(t*(.018+rand(i)*.022)+rand(i+12))%1
  const slide=Math.max(0,cycle-.55)**2*H*1.3,x=rand(i+26)*W+p.wind*slide*.001,y=(rand(i)*H+slide)%H
  ctx.globalAlpha=p.rain*.5;ctx.lineWidth=Math.max(.6,r*.18);ctx.strokeStyle='#e0f2ff'
  if(cycle>.55){ctx.globalAlpha*=.24;ctx.beginPath();ctx.moveTo(x,y-slide*.12);ctx.lineTo(x,y);ctx.stroke();ctx.globalAlpha=p.rain*.5}
  const g=ctx.createRadialGradient(x-r*.25,y-r*.4,r*.05,x,y,r*1.3);g.addColorStop(0,'#ffffff90');g.addColorStop(.4,'#b5d6ee18');g.addColorStop(1,'#03142390');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,r,r*1.35,0,0,TAU);ctx.fill();ctx.stroke()
 }
 ctx.restore()
}
