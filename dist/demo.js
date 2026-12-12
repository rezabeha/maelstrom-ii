'use strict';
(()=>{
const $=s=>document.getElementById(s), {min,max,sin,cos,PI}=Math;
const player=$('player'),screen=$('screen'),stage=$('stage');
let show=$('show'),renderer;
function createRenderer(){
 try{renderer=Studio.build(show)}catch(error){
    console.warn('Falling back to Canvas',error);
    const copy=show.cloneNode();show.replaceWith(copy);show=copy;
 }
 if(!renderer)renderer=Software.build(show);
}
createRenderer();
show.addEventListener('webglcontextlost',event=>{event.preventDefault()});
show.addEventListener('webglcontextrestored',()=>{createRenderer();resize()});
let mode='mono',depth=1,session=null,referenceSpace,origin,xrBusy=false;
const paired=()=>mode==='sbs'||mode==='cross';
const twin=$('twin').getContext('2d');
const views=$('views');
const gl=renderer.g;
const tabs=[...document.querySelectorAll('button.scene')];
const {floor,round}=Math;
const captions=[
 'Cube Matrix. Ten layers of a hundred spinning cubes orbit a blue planet.',
 'Sprite Sinus. Nine chrome letters sweep toward and away from you over a fjord.',
 'Vector Bloom. A thread of 234 chrome spheres weaves five rotating shapes above the city.'
];
const duration=90,section=30;
let idle=true,running=false,position=0,startedAt=0,selected=0;
let clockTime=0,previousPosition=0,turn=0,lastTick=0,lastTime=-1;
let W,H,aspect,tall,paintNext=true;
function announce(message){
  $('status').textContent=message;
  clearTimeout(announce.timer);
  announce.timer=setTimeout(()=>$('status').textContent='',2300);
}
function art(name){
 const img=new Image();
 img.onload=()=>paintNext=true;
 img.src='art/'+name+'.png';
 return img;
}
const images={};
function photo(scene,A){
   const name=scene===0?'orbit':scene===2?'dusk':A<.94?'vesper-tall':'vesper';
   return images[name]||(images[name]=art(name));
}
function resize(){
   const ww=screen.clientWidth,hh=screen.clientHeight;
   if(!ww||!hh)return;
   player.classList.toggle('twins',paired());
   if(paired()){
      const sh=round(min(hh*.112,ww*.033));
      player.style.setProperty('--sh',sh+'px');
      player.style.setProperty('--stageH',round(min(hh-sh,ww*.5/1.23))+'px');
   }else{
      player.style.removeProperty('--sh');player.style.removeProperty('--stageH');
   }
   const h=stage.clientHeight;
   const maxPixels=renderer.g?(mode==='glasses'?2030000:3320000):(mode==='glasses'?770000:1600000);
   const r=min(devicePixelRatio||1,2.4,Math.sqrt(maxPixels/(ww*h)));
   W=max(2,2*round(ww*r*.5));H=max(1,round(h*r));
   if(show.width!==W||show.height!==H){show.width=W;show.height=H}
   aspect=W/H/(paired()?2:1);tall=aspect<.94;
   if(!session)ScrollText.size();
   $('twin').width=$('scroll').width;$('twin').height=$('scroll').height;
   paintNext=true;
}
new ResizeObserver(resize).observe(screen);
resize();
photo(-1,aspect);photo(0,aspect);
// Audio is decoded ahead of time. A buffer source is recreated on transport
// changes so that even quick scene jumps line up with the proper bar.
const AC=window.AudioContext||window.webkitAudioContext;
let ac,master,buffer,node,decoding,html,meter,frequencies;
let lastLevel=-1;
let vol=.70,muted=false,backendFailed=false;
const audioFile='second-orbit.mp3';
const compressed=fetch(audioFile).then(response=>{
  if(!response.ok)throw new Error('Audio fetch failed');return response.arrayBuffer();
}).catch(()=>null);
function makeAudio(){
 if(!ac&&!html){
   try{
      ac=new AC();
      master=ac.createGain();master.gain.value=muted?0:vol;
      meter=ac.createAnalyser();
      meter.fftSize=512;
      meter.smoothingTimeConstant=.57;
      meter.minDecibels=-75;
      meter.maxDecibels=-10;
      frequencies=new Uint8Array(meter.frequencyBinCount);
      master.connect(meter);meter.connect(ac.destination);
   }catch(error){ac=null;initFallback()}
 }
 if(ac){
   if(ac.state!=='running')ac.resume().catch(()=>announce('Tap play to enable audio.'));
   if(!decoding){
     decoding=compressed.then(bytes=>ac.decodeAudioData(bytes)).then(decoded=>{
       buffer=decoded;
       if(running)playSound(nowPosition());
     }).catch(()=>{
       const at=nowPosition();
       ac=null;initFallback();
       if(running)playSound(at);
     });
   }
 }
}
function initFallback(){
 html=new Audio(audioFile);html.loop=true;html.preload='auto';html.volume=muted?0:vol;
 html.onerror=()=>{backendFailed=true;announce('Sound unavailable. Visual playback continues.')};
}
const reference=()=>ac&&buffer&&node ? ac.currentTime : performance.now()*.001;
function nowPosition(){
 if(!running)return position;
 if(html&&!html.paused&&!backendFailed)return html.currentTime%duration;
 return (position+max(0,reference()-startedAt))%duration;
}
function stopSound(){
 if(node){
   const old=node;node=null;
   const t=ac.currentTime;
   old.trim.gain.cancelScheduledValues(t);
   old.trim.gain.setTargetAtTime(0,t,.006);
   old.src.stop(t+.035);
 }
 if(html)html.pause();
}
function playSound(at){
 stopSound();
 position=at;
 if(ac&&buffer){
   const src=ac.createBufferSource(),trim=ac.createGain();
   src.buffer=buffer;src.loop=true;src.loopStart=0;src.loopEnd=min(duration,buffer.duration);
   src.connect(trim);trim.connect(master);
   const t=ac.currentTime;
   trim.gain.setValueAtTime(0,t);trim.gain.linearRampToValueAtTime(1,t+.012);
   src.onended=()=>{src.disconnect();trim.disconnect()};
   node={src,trim};startedAt=t;
   src.start(t,at);
 }else{
   startedAt=reference();
   if(html){html.currentTime=at;html.play().catch(()=>{if(running)announce('Press play for audio.')})}
 }
}
function updateUI(){
 player.classList.toggle('run',running);
 $('start').classList.toggle('gone',!idle);
 $('start').disabled=!idle;
 $('numeral').classList.toggle('gone',!idle);
 if(mode==='mono')$('viewNote').textContent=idle?'Choose a 3D mode to start playback.':'Select a mode to switch views during playback.';
 $('toggle').title=running?'Pause (Space)':'Play (Space)';
 $('toggle').setAttribute('aria-label',running?'Pause':'Play');
}
function go(at){
 menu(false);makeAudio();
 idle=false;running=true;
 previousPosition=at;
 playSound(at);
 updateUI();paintNext=true;
}
function pause(){
 if(!running)return;
 position=nowPosition();running=false;stopSound();updateUI();paintNext=true;
}
const toggle=()=>running?pause():go(position);
$('start').onclick=toggle;
$('toggle').onclick=toggle;
tabs.forEach((button,i)=>button.onclick=()=>go(section*i));
$('seek').addEventListener('input',event=>{
 const at=+event.target.value;
 if(idle||running)go(at);
 else{position=previousPosition=at;paintNext=true}
});
const levels=[];
for(let k=0;k<10;k++){
 const bar=document.createElement('i');bar.style.height=(26+k*8)+'%';
 $('level').appendChild(bar);levels.push(bar);
}
function gain(){
 const amount=muted?0:vol;
 if(master&&ac)master.gain.setTargetAtTime(amount,ac.currentTime,.018);
 if(html)html.volume=amount;
 $('volume').value=round(amount*100);
 $('mute').title=(amount?'Mute':'Unmute')+' (M)';
 $('mute').setAttribute('aria-label',amount?'Mute':'Unmute');
 player.classList.toggle('muted',!amount);
 levels.forEach((element,i)=>element.classList.toggle('lit',i<round(amount*10)));
 if($('startAction').textContent==='Start demo')$('start').title=amount?'Start demo with music (Space)':'Start muted (Space)';
}
function mute(){muted=!muted;if(!vol){vol=.7;muted=false}gain()}
$('mute').onclick=mute;
$('volume').oninput=()=>{vol=+$('volume').value/100;muted=!vol;gain()};
gain();
function fullUI(isFull){
 const native=!!(document.fullscreenElement||document.webkitFullscreenElement);
 player.classList.toggle('cinema',native&&isFull);
 if(native&&isFull&&!paired())announce('Tap the picture to show controls.');
 player.classList.toggle('full',isFull);
 $('fullscreen').title=isFull?'Exit fullscreen (F)':'Fullscreen (F)';
 $('fullscreen').setAttribute('aria-label',isFull?'Exit fullscreen':'Fullscreen');
 resize();
}
function focusMode(){
 const v=player.classList.toggle('focusmode');
 fullUI(v);
 if(v&&!paired())announce('Tap the picture to show controls.');
}
async function fullscreen(){
 if(player.classList.contains('focusmode'))return focusMode();
 try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
   else if(player.requestFullscreen&&document.fullscreenEnabled)await player.requestFullscreen({navigationUI:'hide'});
   else if(player.webkitRequestFullscreen)player.webkitRequestFullscreen();
   else focusMode();
 }catch(error){focusMode()}
}
document.addEventListener('fullscreenchange',()=>fullUI(!!document.fullscreenElement));
document.addEventListener('webkitfullscreenchange',()=>fullUI(!!document.webkitFullscreenElement));
$('fullscreen').onclick=fullscreen;
window.addEventListener('keydown',event=>{
 if(event.ctrlKey||event.metaKey||event.altKey)return;
 const code=event.code,range=event.target.matches('input[type=range]');
 if(code==='KeyD'){if(!event.repeat)menu(views.hidden,true)}
 else if(code==='Escape'&&!views.hidden){menu(false);$('viewMode').focus()}
 else if(code==='Space'&&views.contains(event.target))return;
 else if(code==='Space'){
   if(!event.repeat)toggle();
 }else if(code==='KeyM')mute();
 else if(code==='KeyF')fullscreen();
 else if(code==='Escape'&&player.classList.contains('focusmode'))focusMode();
 else if(code==='ArrowLeft'&&!range)go(((selected+2)%3)*section);
 else if(code==='ArrowRight'&&!range)go(((selected+1)%3)*section);
 else if(/^[123]$/.test(event.key))go((+event.key-1)*section);
 else return;
 event.preventDefault();
});
let swipeX=0,swipeY=0;
screen.addEventListener('pointerdown',e=>{swipeX=e.clientX;swipeY=e.clientY});
screen.addEventListener('pointerup',e=>{
 const x=e.clientX-swipeX,y=e.clientY-swipeY;
 if(Math.abs(x)>56&&Math.abs(x)>Math.abs(y)*1.35)go(((selected+(x>0?2:1))%3)*section);
 else if(!e.target.closest('button')){
   if(!views.hidden){menu(false);return}
   if(player.classList.contains('focusmode'))focusMode();
   else if(player.classList.contains('full'))player.classList.toggle('cinema');
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&running&&!session&&!xrBusy)pause();
 if(!document.hidden){lastTick=0;paintNext=true}
});
function updateTime(at){
 const sec=floor(at);
 if(lastTime!==sec){
   $('elapsed').textContent=floor(sec/60)+':'+String(sec%60).padStart(2,'0');
   $('seek').setAttribute('aria-valuetext',sec+' seconds');
   lastTime=sec;
 }
 if(!idle){
   $('seek').value=at;$('seek').style.setProperty('--value',(at/90*100)+'%');
 }
}
// Read the soundtrack itself for the ten bands in the volume display.
function spectrum(){
 if(!meter||!running||muted)return;
 meter.getByteFrequencyData(frequencies);
 const bins=[1,2,3,5,8,13,22,36,60,96,155];
 for(let i=0;i<10;i++){
   let amplitude=0;
   for(let j=bins[i];j<bins[i+1];j++)amplitude=max(amplitude,frequencies[j]);
   levels[i].style.setProperty('--energy',String(Math.min(1,amplitude/224).toFixed(2)));
 }
}
function menu(open,focus=false){
 views.hidden=!open;$('viewMode').setAttribute('aria-expanded',String(open));
 if(open&&focus)views.querySelector('[aria-pressed=true]').focus();
}
$('viewMode').onclick=()=>menu(views.hidden);
$('dismiss').onclick=()=>{menu(false);$('viewMode').focus()};
document.addEventListener('click',e=>{
 if(!views.contains(e.target)&&!$('viewMode').contains(e.target))menu(false);
});
const viewModes=[...views.querySelectorAll('[data-mode]')];
const notes={
 mono:'Single view for a standard screen.',
 sbs:'Parallel pair. The left image goes to the left eye.',
 cross:'Cross your eyes gently to fuse the middle image.',
 glasses:'Wear red over your left eye and cyan over your right.'
};
function setView(next){
 mode=next;
 viewModes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
 $('viewNote').textContent=notes[mode];
 $('modeText').textContent=({mono:'3D',sbs:'SBS',cross:'R/L',glasses:'3D'})[mode];
 player.classList.toggle('stereo',mode!=='mono');
 $('viewMode').title='3D view options (D) — '+notes[mode];
 menu(false);resize();
 if(idle&&mode!=='mono')go(0);
}
viewModes.forEach(button=>button.onclick=()=>setView(button.dataset.mode));
$('depth').oninput=e=>{
 depth=Number(e.target.value)*.01;$('power').value=e.target.value+'%';paintNext=true;
};
let lastProgress=-1;
function timeline(ms){
 const ts=ms*.001,dt=lastTick?min(.09,ts-lastTick):0;
 lastTick=ts;
 if(idle||running)clockTime+=dt;
 if(ts-lastLevel>.043){spectrum();lastLevel=ts}
 const at=nowPosition(),scene=idle?-1:floor(at/section)%3,part=idle?clockTime:at%section;
 if(ts-lastProgress>.08||paintNext){updateTime(at);lastProgress=ts}
 if(!idle&&selected!==scene){
   selected=scene;
   tabs.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===scene)));
 }
 if(!idle&&show.getAttribute('aria-label')!==captions[scene])show.setAttribute('aria-label',captions[scene]);
 if(!idle&&previousPosition>88&&at<2)turn=1-turn;
 previousPosition=at;
 ScrollText.draw(idle?clockTime%180:turn*duration+at);
 // Short ramps at bar boundaries prevent a hard stereo jump.
 const exposure=idle?1:.36+.64*min(1,(30-part)*3.1,part*3.1);
 paintNext=false;
 return {scene,part,exposure};
}
function flatFrame(ms){
 requestAnimationFrame(flatFrame);
 if(session||(document.hidden&&!paintNext)||(!idle&&!running&&!paintNext))return;
 const {scene,part,exposure}=timeline(ms);
 const f=Stage.arrange(scene,part,aspect),artwork=photo(scene,aspect);
 const half=Stage.baseline(aspect,depth)*.5,split=paired();
 renderer.begin();
 const rect={x:0,y:0,width:split?W/2:W,height:H};
 if(split){
   const eye=mode==='sbs'?-half:half;
   renderer.eye(f,artwork,Stage.camera(aspect,eye),rect,0,exposure);
   rect.x=W*.5;
   renderer.eye(f,artwork,Stage.camera(aspect,-eye),rect,0,exposure);
   twin.clearRect(0,0,twin.canvas.width,twin.canvas.height);
   twin.drawImage($('scroll'),0,0);
 }else if(mode==='glasses'){
   renderer.eye(f,artwork,Stage.camera(aspect,-half),rect,1,exposure);
   renderer.eye(f,artwork,Stage.camera(aspect,half),rect,2,exposure);
 }else renderer.eye(f,artwork,Stage.camera(aspect,0),rect,0,exposure);
}
requestAnimationFrame(flatFrame);
setTimeout(()=>{photo(1,aspect);photo(2,aspect)},480);

// The stage is anchored once, in metres, in front of the viewer. Head motion
// updates only the eye transforms. XR never uses the desktop stereo baseline.
const xrAspect=1.92;
function multiply(a,b){
 const m=new Float32Array(16);
 for(let i=0;i<16;i++){
   const row=i%4,col=i-row;
   for(let k=0;k<4;k++)m[i]+=a[4*k+row]*b[col+k];
 }
 return m;
}
function anchor(pose){
 const p=pose.transform.position,m=pose.transform.matrix;
 const yaw=Math.atan2(m[8],m[10]),s=Math.sin(yaw),c=Math.cos(yaw);
 const h=1.16,d=Stage.D*h;
 return new Float32Array([h*c,0,-h*s,0,0,h,0,0,h*s,0,h*c,0,p.x-d*s,p.y+.052,p.z-d*c,1]);
}
function immersiveFrame(ms,frame){
 const xr=frame.session;if(xr!==session)return;
 xr.requestAnimationFrame(immersiveFrame);
 const pose=frame.getViewerPose(referenceSpace);if(!pose)return;
 if(!origin)origin=anchor(pose);
 const layer=xr.renderState.baseLayer;
 const {scene,part,exposure}=timeline(ms);
 const f=Stage.arrange(scene,part,xrAspect),image=photo(scene,xrAspect);
 renderer.begin(layer.framebuffer);
 for(const v of pose.views){
   const matrix=multiply(v.projectionMatrix,multiply(v.transform.inverse.matrix,origin));
   renderer.eye(f,image,matrix,layer.getViewport(v),0,exposure,$('scroll'));
 }
}
async function enterVR(){
 if(xrBusy||session)return;
 xrBusy=true;menu(false);
 let xr;
 try{
   makeAudio();
   xr=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
   xr.addEventListener('end',()=>{session=null;origin=null;lastTick=0;resize()},{once:true});
   await renderer.g.makeXRCompatible();
   const layer=new XRWebGLLayer(xr,renderer.g,{alpha:false,antialias:true,framebufferScaleFactor:1});
   xr.updateRenderState({baseLayer:layer,depthNear:.07,depthFar:40});
   referenceSpace=await xr.requestReferenceSpace('local');origin=null;
   referenceSpace.addEventListener('reset',()=>origin=null);
   xr.addEventListener('select',event=>go(((selected+(event.inputSource.handedness==='left'?2:1))%3)*section));
   xr.addEventListener('squeeze',toggle);
   session=xr;ScrollText.size(16.5);
   if(!running)go(position);
   xr.requestAnimationFrame(immersiveFrame);
 }catch(error){
   if(xr)await xr.end().catch(()=>{});
   if(idle){$('startAction').textContent='Start demo';$('start').onclick=toggle}
   announce('VR could not start. Try Side by side in the 3D menu.');
 }finally{xrBusy=false}
}
if(gl&&navigator.xr&&navigator.xr.isSessionSupported){
 navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
    if(ok){
      $('vr').hidden=$('vrQuick').hidden=false;
      if(idle){
        $('startAction').textContent='Enter VR';
        $('start').title='Start the demo in VR';
        $('start').onclick=enterVR;
      }
      $('vr').onclick=$('vrQuick').onclick=enterVR;
    }
 }).catch(()=>{});
}
})();
