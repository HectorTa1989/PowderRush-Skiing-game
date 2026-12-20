import {courses,createCourse,newRun,stepRun,trickName} from './ride.js'
import {createRenderer} from './renderer.js'
import {riders} from './rider.js'
import * as audio from './audio.js'

const $=s=>document.querySelector(s)
const panel=$('#panel'),menu=$('#menu'),hud=$('#hud'),content=$('#content')
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const num=x=>Math.floor(x).toLocaleString('en-US')
const touch=matchMedia('(pointer:coarse)').matches
let riderId=0,preview
try{riderId=Number(localStorage.getItem('powderRider'))||0;if(!riders[riderId])riderId=0}catch{}
let selected=0,state='menu',run,renderer,keys={},prev=0,acc=0
const records=courses.map((_,i)=>{try{return +localStorage.getItem('powderRush_'+i)||0}catch{return 0}})
function select(i,quiet=false){
  selected=(i+courses.length)%courses.length
  document.querySelectorAll('.course').forEach((el,i)=>el.setAttribute('aria-pressed',i===selected))
  if(!quiet){audio.enable();audio.sound('tap')}
}
courses.forEach(({name,difficulty,length},i)=>{
  const el=document.createElement('button')
  el.className='course';el.style.setProperty('--pos',[.28,50.05,99.8][i]+'%')
  el.innerHTML='<span class="label"><b>'+name+'</b><small><i></i>'+difficulty+'<span>/</span>'+(length/1000).toFixed(1)+' km</small></span><span class="tick">'+icon('check')+'</span>'
  el.onclick=()=>select(i);$('#choices').append(el)
})
select(0,true)
const canvas=$('#flakes'),pen=canvas.getContext('2d')
const particles=Array.from({length:120},()=>[Math.random(),Math.random(),.4+Math.random()*1.65])
function flakes(t){
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
  pen.clearRect(0,0,innerWidth,innerHeight);pen.fillStyle='#fff'
  for(const [x,y,r] of particles){
    pen.globalAlpha=.18+r*.21;pen.beginPath()
    pen.arc(((x+t*.000016*r)%1)*innerWidth,((y+t*.000055*r)%1)*innerHeight,r,0,Math.PI*2)
    pen.fill()
  }
}
window.addEventListener('pointermove',e=>{
  if(state==='menu'&&!touch)$('.art').style.translate=(.5-e.clientX/innerWidth)*.9+'% '+(.5-e.clientY/innerHeight)*.9+'%'
})
function audioButton(){
  document.querySelectorAll('.audio').forEach(b=>{
    b.innerHTML=icon(audio.muted?'mute':'sound')
    b.setAttribute('aria-label',audio.muted?'Enable sound':'Mute sound')
    b.onclick=()=>{audio.toggle();audioButton()}
  })
}
audioButton()
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()}catch{$('#full').hidden=true}
}
if(!document.fullscreenEnabled)$('#full').hidden=true
document.addEventListener('fullscreenchange',()=>{
  $('#full').innerHTML=icon(document.fullscreenElement?'shrink':'expand')
  $('#full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
})
function show(title,body,buttons){
  keys={};audio.rush(null)
  content.innerHTML='<h2>'+title+'</h2>'+body
  for(const [label,fn,cls] of buttons){
    const b=document.createElement('button')
    b.innerHTML=label;b.className=cls||'';b.onclick=fn;content.append(b)
  }
  if(!panel.open)panel.showModal()
  content.querySelector('button:not(#close)')?.focus()
}
const rows=items=>items.map(([k,v])=>'<div class="row">'+k+'<span>'+v+'</span></div>').join('')
const back=['Terrain select',home]
function locker(){
  state='locker'
  let candidate=riderId
  const close=()=>{preview=null;renderer?.dispose();panel.close();state='menu'}
  const save=()=>{
    riderId=candidate
    try{localStorage.setItem('powderRider',riderId)}catch{}
    close()
  }
  show('Choose rider','<button id="close" aria-label="Close">'+icon('cross')+'</button><div id="model"></div><div id="riders"></div>',[['Select rider',save,'primary']])
  $('#close').onclick=close
  function display(){
    document.querySelectorAll('#riders button').forEach((b,i)=>b.setAttribute('aria-pressed',i===candidate))
    try{
      renderer??=createRenderer()
      preview=renderer.preview($('#model'),candidate)
    }catch{$('#model').textContent='3D preview unavailable'}
  }
  riders.forEach((r,i)=>{
    const b=document.createElement('button')
    b.innerHTML='<i style="background:#'+r.jacket.toString(16).padStart(6,'0')+'"></i>'+r.name
    b.onclick=()=>{candidate=i;display();audio.enable();audio.sound('tap')}
    $('#riders').append(b)
  })
  display()
}
$('#locker').onclick=locker
function controls(){
  const was=state;state='help'
  const close=()=>{panel.close();if(was==='paused')pause();else state=was}
  const data=touch?[['Carve / spin','‹  ›'],['Tuck / frontflip','Tuck'],['Brake / backflip','Brake'],['Jump / grab','Jump / Grab']]:
    [['Carve / spin','A D  /  ← →'],['Tuck / frontflip','W  /  ↑'],['Brake / backflip','S  /  ↓'],['Jump off snow or rail','Space'],['Indy grab','Hold Shift'],['Pause / restart','Esc  /  R']]
  show('Controls','<button id="close" aria-label="Close">'+icon('cross')+'</button>'+rows(data)+
    '<p>Ride downhill automatically. Hit the striped ramps, steer through gold rings and line up with lime rails to grind. Hold a direction in the air to trick. Avoid rocks and the course edges to keep your multiplier.</p>',
    [['Got it',close,'primary']])
  $('#close').onclick=close
}
function home(){
  state='menu';panel.close();hud.hidden=true;menu.hidden=false;keys={}
  renderer?.dispose();run=null;audio.rush(null);prev=0
}
function pause(){
  state='paused'
  show('Paused','<p>'+run.c.name+' · '+num(run.score)+' points</p>',[['Resume',resume,'primary'],['Restart',start],['Controls',controls],['',null,'audio'],back])
  audioButton()
}
function resume(){state='ride';panel.close();prev=0;keys={};audio.enable()}
function finish(){
  state='finish'
  const best=run.score>records[selected]
  records[selected]=Math.max(records[selected],run.score)
  try{localStorage.setItem('powderRush_'+selected,records[selected])}catch{}
  show('Run complete','<p>'+run.c.name+' · '+run.time.toFixed(1)+' seconds</p>'+
    rows([['Score',num(run.score)],[best?'New best':'Best',num(records[selected])],['Air gates',run.rings],['Tricks landed',run.landed],['Rails cleared',run.grinds]]),
    [['Ride again',start,'primary'],['Next terrain',()=>{select(selected+1);start()}],back])
}
function start(){
  audio.enable()
  panel.close();keys={};run=newRun(createCourse(selected))
  try{
    renderer??=createRenderer()
    renderer.reset(run.c,riderId)
    renderer.draw(run,0)
  }catch(e){
    console.error(e);state='error';renderer?.dispose()
    show('3D unavailable','<p>Check WebGL 2 and hardware acceleration in your browser, then try again.</p>',[back]);return
  }
  audio.sound('boost')
  state='ride';acc=prev=0;hud.hidden=false;menu.hidden=true
  $('#route').textContent=run.c.name
  updateHUD()
}
function updateHUD(){
  const s=run
  $('#kmh').textContent=Math.round(s.speed*3.6)
  $('#points').textContent=num(s.score)
  $('#streak').textContent=s.chain?'×'+(1+.25*Math.min(8,s.chain)):''
  $('#remaining').textContent=num(s.c.length-s.d)+' m'
  $('#bar').style.width=(100*s.d/s.c.length)+'%'
  $('#trick').textContent=(s.air&&trickName(s))||(s.timer?s.message:s.rail?'Grind':'')
  $('#tips').textContent=touch?'':s.air?'A / D  Spin　 W / S  Flip　 Shift  Grab':s.rail?'Space  Jump off':s.time<6?'←  →  Carve　 Space  Jump　 ↑  Tuck　 ↓  Brake':''
}
$('#play').onclick=start;$('#help').onclick=controls;$('#stop').onclick=pause
panel.oncancel=e=>{
  e.preventDefault()
  if(state==='paused')resume()
  else if(state==='help'||state==='locker')$('#close').click()
  else home()
}
window.addEventListener('blur',()=>{keys={};if(state==='ride')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='ride')pause()})
window.addEventListener('powder-pause',()=>{if(state==='ride')pause()})
const actions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Space:'jump',ShiftLeft:'grab',ShiftRight:'grab'}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const code=e.code,act=actions[code]
  if(state==='menu'){
    if(act==='left'||act==='right'){e.preventDefault();if(!e.repeat)select(selected+(act==='left'?-1:1))}
    if((code==='Enter'||code==='Space')&&!e.repeat&&(!e.target.matches('button')||e.target.matches('.course'))){e.preventDefault();start()}
  }else if(state==='ride'){
    if(act){e.preventDefault();keys[act]=true;if(act==='jump'&&!e.repeat)keys.tap=true}
    if(e.repeat)return
    if(code==='Escape'||code==='KeyP'){e.preventDefault();pause()}
    if(code==='KeyR')start()
    if(code==='KeyM'){audio.toggle();audioButton()}
  }else if(state==='paused'&&code==='KeyP'&&!e.repeat)resume()
})
window.addEventListener('keyup',e=>{if(actions[e.code])keys[actions[e.code]]=false})
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true;if(b.dataset.key==='jump')keys.tap=true}
  b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
function loop(t){
  if(state==='ride'){
    const dt=prev?Math.min(.085,(t-prev)/1000):0;prev=t;acc+=dt
    while(acc>=1/120){stepRun(run,keys,1/120,audio.sound);keys.tap=false;acc-=1/120}
    renderer.draw(run,dt);updateHUD();audio.rush(run)
    if(run.done)finish()
  }else if(state==='locker')preview?.(t/1000)
  else if(!menu.hidden)flakes(t)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
