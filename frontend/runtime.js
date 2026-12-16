function attachSkyRuntime(Sky){
 Object.assign(Sky.prototype,{
  syncRuntime(){
   if(!this.layer||!this.prefs)return
   const q=this.prefs
   const imageURL=safeLandscapeURL(q.landscape_image)
   if(this.imageURL!==imageURL){
    this.imageURL=imageURL;this.landscapeImage=null;this.imageError=false
    if(imageURL){const image=new Image();image.onload=()=>{if(this.imageURL===imageURL&&this.layer){this.landscapeImage=image;if(this.still)this.paint(0)}};image.onerror=()=>{this.imageError=true};image.src=imageURL}
   }
   if(this.inline)return
   this.syncTheme()
   this.syncToolbar()
   if(q.wall_mode&&!this.wallActivity){
    this.wallActivity=()=>{if(this.wallCanvas)return;clearTimeout(this.wallTimer);this.wallTimer=setTimeout(()=>{if(!document.hidden&&this.prefs.wall_mode)this.enterWall()},Math.max(15,Math.min(600,finite(this.prefs.wall_idle,120)))*1000)}
    for(const name of ['pointerdown','pointermove','keydown','scroll'])window.addEventListener(name,this.wallActivity,{passive:true})
    this.wallActivity()
   }else if(!q.wall_mode&&this.wallActivity)this.stopWall()
   if(this.wallActivity&&this.lastWallIdle!==q.wall_idle){this.lastWallIdle=q.wall_idle;this.wallActivity()}
  },
  syncTheme(){
   if(!this.hostView)return
   const style=this.hostView.style,keys=['--ha-card-background','--card-background-color','--primary-text-color','--secondary-text-color','--primary-color','--ha-card-border-color']
   if(!this.prefs.adaptive_theme){if(this.themeBefore){for(const [key,[value,priority]] of this.themeBefore)if(value)style.setProperty(key,value,priority);else style.removeProperty(key);this.themeBefore=null}return}
   if(!this.themeBefore)this.themeBefore=new Map(keys.map(key=>[key,[style.getPropertyValue(key),style.getPropertyPriority(key)]]))
   const e=this.goal.elevation,warm=e> -6&&e<12
   const values=['rgba(9,24,42,.84)','rgba(9,24,42,.84)','#f4f8ff','#d0deed',warm?'#ffce97':'#b4e2ff','rgba(220,237,255,.24)']
   keys.forEach((key,i)=>style.setProperty(key,values[i]))
  },
  setForecast(index){
   if(index==null){this.forecastStamp=null;this.forecastPlaying=false}
   else{const sample=this.forecastItems?.[Math.max(0,Math.min(this.forecastItems.length-1,index))];if(!sample)return;this.forecastStamp=sample.datetime}
   this.forecastElapsed=0;if(this.data)this.hass=this.data
   if(this.still)this.paint(0)
  },
  advanceForecast(dt){
   if(!this.forecastPlaying||!dt||document.hidden||this.still)return
   this.forecastElapsed=(this.forecastElapsed||0)+dt
   if(this.forecastElapsed<1.5)return
   const i=this.forecastItems.findIndex(s=>s.datetime===this.forecastStamp)
   if(i>=this.forecastItems.length-1){this.forecastPlaying=false;this.syncToolbar();return}
   this.setForecast(i+1)
  },
  syncToolbar(){
   const q=this.prefs,tr=STUDIO_TEXT[language(this.data)]
   if(!q.forecast_controls&&!q.studio_controls){this.toolbar?.remove();this.toolbar=null;return}
   if(!this.toolbar){
    const bar=this.toolbar=document.createElement('div');bar.style.cssText='position:fixed;bottom:18px;right:18px;z-index:8;max-width:calc(100vw - 36px)'
    const root=bar.attachShadow({mode:'open'});root.innerHTML=`<style>${studioStyle()}section{padding:12px;max-width:500px}footer{margin:0}input[type=range]{width:100%}output{margin-top:5px}</style><section><footer><button class="studio"></button><button class="play"></button><button class="live"></button></footer><label><span></span><input type="range" min="0" value="0" step="1" aria-label="Forecast hour"></label><output role="status" aria-live="polite"></output></section>`
    root.querySelector('.studio').onclick=()=>this.openStudio()
    root.querySelector('.play').onclick=()=>{if(!this.forecastItems.length||this.still)return;if(this.forecastPlaying)this.forecastPlaying=false;else{if(!this.forecastStamp||this.forecastStamp===this.forecastItems.at(-1)?.datetime)this.setForecast(0);this.forecastPlaying=true}this.syncToolbar()}
    root.querySelector('.live').onclick=()=>this.setForecast(null)
    root.querySelector('input').oninput=e=>{this.forecastPlaying=false;this.setForecast(Number(e.target.value))}
    ;(this.hostView.shadowRoot||this.hostView).append(bar)
   }
   const root=this.toolbar.shadowRoot;root.querySelector('section').dir=language(this.data)==='he'?'rtl':'ltr'
   const studio=root.querySelector('.studio');studio.textContent=tr.title;studio.hidden=!q.studio_controls
   for(const selector of ['.play','.live','label','output'])root.querySelector(selector).hidden=!q.forecast_controls
   const play=root.querySelector('.play');play.textContent=this.forecastPlaying?tr.stop:tr.play;play.disabled=!this.forecastItems.length||this.still
   root.querySelector('.live').textContent=tr.live;root.querySelector('label span').textContent=tr.forecast
   const slider=root.querySelector('input');slider.max=Math.max(0,this.forecastItems.length-1);slider.disabled=!this.forecastItems.length;slider.setAttribute('aria-label',tr.forecast)
   const i=this.forecastItems.findIndex(s=>s.datetime===this.forecastStamp);slider.value=Math.max(0,i)
   root.querySelector('output').textContent=this.forecastStamp?tr.source+' · '+timeLabel(Date.parse(this.forecastStamp),q.time_zone,language(this.data))+(this.prefs.precipitation_probability==null?'':' · '+this.prefs.precipitation_probability+'%'):this.forecastItems.length?tr.live+' · '+(q.source||'—')+' · '+(q.source_updated||'—'):tr.empty
  },
  openStudio(){
   if(this.studioDialog)return
   const dialog=this.studioDialog=document.createElement('dialog');dialog.style.cssText='width:min(760px,95vw);max-height:92vh;border:1px solid #45617a;border-radius:20px;padding:16px;background:#0e2033;color:white'
   const close=document.createElement('button');close.textContent='×';close.setAttribute('aria-label',language(this.data)==='he'?'סגירה':'Close');close.style.cssText='float:right;font-size:28px;background:none;border:0;color:white;cursor:pointer'
   const studio=document.createElement('ha-cinematic-sky-editor');studio.setConfig(this.cfg);studio.hass=this.data
   studio.addEventListener('config-changed',e=>this.setConfig(e.detail.config));close.onclick=()=>dialog.close()
   dialog.append(close,studio);document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();this.studioDialog=null;this.toolbar?.shadowRoot.querySelector('.studio').focus()},{once:true});dialog.showModal()
  },
  enterWall(){
   if(this.wallCanvas||this.inline||!this.prefs.wall_mode)return
   const canvas=this.wallCanvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;z-index:20;touch-action:none;cursor:pointer;background:#0b1930'
   canvas.tabIndex=0;canvas.setAttribute('role','button');canvas.setAttribute('aria-label',language(this.data)==='he'?'נגיעה לחזרה לדשבורד':'Touch to return to dashboard')
   const exit=e=>{e.preventDefault();e.stopPropagation();this.exitWall();this.wallActivity?.()}
   canvas.addEventListener('pointerdown',exit);canvas.addEventListener('keydown',e=>{if(['Escape','Enter',' '].includes(e.key))exit(e)})
   ;(this.hostView.shadowRoot||this.hostView).append(canvas);canvas.focus();this.drawWallFrame()
  },
  exitWall(){this.wallCanvas?.remove();this.wallCanvas=null},
  stopWall(){
   clearTimeout(this.wallTimer);this.exitWall()
   if(this.wallActivity)for(const name of ['pointerdown','pointermove','keydown','scroll'])window.removeEventListener(name,this.wallActivity)
   this.wallActivity=null
  },
  drawWallFrame(){
   const canvas=this.wallCanvas;if(!canvas)return
   const W=Math.min(1920,innerWidth),H=Math.round(innerHeight*W/innerWidth);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   const ctx=canvas.getContext('2d');composeSky(this,ctx,W,H);ctx.fillStyle='rgba(2,13,28,.28)';ctx.fillRect(0,0,W,H)
   ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='300 '+H*.15+'px Arial';ctx.fillText(timeLabel(Date.now(),this.prefs.time_zone,language(this.data)),W*.5,H*.46)
   ctx.font=H*.035+'px Arial';ctx.fillText((this.prefs.temperature==null?'':Math.round(this.prefs.temperature)+'° · ')+this.scene,W*.5,H*.54)
   const forecast=this.forecastItems?.find(s=>Date.parse(s.datetime)>Date.now()+2*3600000);if(forecast){ctx.font=H*.025+'px Arial';ctx.fillText(timeLabel(Date.parse(forecast.datetime),this.prefs.time_zone,language(this.data))+' · '+forecast.condition+' · '+Math.round(forecast.temperature??0)+'°',W*.5,H*.61)}
   ctx.font=H*.02+'px Arial';ctx.fillText('Cinematic Sky · '+(this.forecastStamp?'FORECAST':this.preview?'SIMULATION':'LIVE'),W*.5,H*.92)
  },
  cleanupRuntime(){
   this.stopWall();this.toolbar?.remove();this.toolbar=null;this.studioDialog?.close();this.studioDialog?.remove();this.studioDialog=null
   this.forecastPlaying=false;this.forecastStamp=null;this.imageURL=null;this.landscapeImage=null
   if(this.prefs){const enabled=this.prefs.adaptive_theme;this.prefs.adaptive_theme=false;this.syncTheme();this.prefs.adaptive_theme=enabled}
  }
 })
}
