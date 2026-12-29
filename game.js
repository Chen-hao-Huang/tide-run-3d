import {layout,draw,burst,inlet,outlet,radius,ballPoint} from './park.js?v=exits1'
const $=id=>document.getElementById(id)
const ui={level:$('level'),score:$('score'),timer:$('timer'),tip:$('tip'),progress:document.querySelector('#stats i')}
const courses=Array.from($('course').options,option=>option.value)
let course=Math.max(0,courses.indexOf(new URLSearchParams(location.search).get('track')))
let tower=course===1||course===3
let state='menu',points=0,level=1,seconds=0,balls=[],best=0,last=0,notice='',until=0
let sound=true,audio
try{best=Number(localStorage.tide3DBest)||0;sound=localStorage.tide3DMute!=='true'}catch{}
function sfx(type){
  if(!sound||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime
  let [start,end,len]=({tap:[420,680,.085],ready:[800,450,.17],good:[320,1190,.2],over:[330,78,.48],level:[520,1500,.26]})[type]
  osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
  vol.gain.setValueAtTime(.001,t);vol.gain.linearRampToValueAtTime(.09,t+.01);vol.gain.exponentialRampToValueAtTime(.001,t+len)
  osc.connect(vol).connect(audio.destination);osc.start();osc.stop(t+len)
}
function audioButton(){
  $('audio').querySelector('use').setAttribute('href',sound?'#sound':'#mute')
  $('audio').setAttribute('aria-label',sound?'Mute sound':'Enable sound')
}
$('audio').onclick=()=>{
  sound=!sound;audioButton();sfx('tap')
  try{localStorage.tide3DMute=String(!sound)}catch{}
}
function add(lane,progress=0){balls.push({lane,progress,wait:0,drag:null})}
function setState(mode){
  state=mode
  document.body.dataset.mode=mode
  $('hud').hidden=mode==='menu'||mode==='help'
  $('home').hidden=mode!=='menu'&&mode!=='help'
  $('controls').hidden=mode!=='menu'&&mode!=='play'
  $('shade').hidden=!$('controls').hidden
  $('pause').hidden=mode!=='play'
  $('best').textContent=best
}
function home(){
  $('course').selectedIndex=course
  document.title='Tide Run 3D • '+$('course').selectedOptions[0].text
  balls=[];add(0,course===3?.32:tower?.067:course===2?.41:.332);add(1,course===3?.68:tower?.704:course===2?.62:.581)
  setState('menu');layout(true,tower,course===2,course===3);draw(balls,0,0)
}
$('course').onchange=()=>{
  course=$('course').selectedIndex
  tower=course===1||course===3
  sfx('tap')
  const url=new URL(location.href)
  url.searchParams.set('track',courses[course])
  history.replaceState(null,'',url)
  home()
}
function start(){
  sfx('tap');seconds=points=until=0;level=1;balls=[];add(0,course===3?.18:.26);add(1)
  if(state==='menu'||state==='help')layout(false)
  setState('play');last=performance.now();hud();draw(balls,0,last)
}
function modal(mode){
  for(const b of balls)b.drag=null
  draw(balls,0,last)
  setState(mode)
  $('back').hidden=mode==='help'
  $('title').textContent={paused:'Paused',over:'Ball lost!',help:'How to play'}[mode]
  $('message').innerHTML={
    paused:'Grab a ball within 3 seconds of landing. Drag it back to the top of its slide.',
    over:'<b>'+points+'</b>returns · level '+level+' · '+Math.floor(seconds)+'s<br>Best: '+best+' returns',
    help:'<p><i>1</i>Wait for a ball to reach the bottom of its slide.</p><p><i>2</i>Grab it within 3 seconds. Drag it up and release it on the matching arrow.</p><p><i>3</i>Earn a point per return. Every 30 seconds the slides speed up and another ball joins, up to eight.</p>'
  }[mode]
  if(tower)$('message').innerHTML=$('message').innerHTML.replace('bottom of its slide','left or right gold cup').replace('matching arrow','top gold ring').replace('slides speed up','balls speed up').replace('top of its slide','top gold ring')
  $('continue').textContent={paused:'Resume',over:'Try again',help:'Got it'}[mode]
  $('continue').focus({preventScroll:true})
}
$('continue').onclick=()=>{
  if(state==='paused'){last=performance.now();setState('play');sfx('tap')}
  else if(state==='help'){setState('menu');$('help').focus();sfx('tap')}
  else start()
}
$('back').onclick=()=>{sfx('tap');home()}
$('start').onclick=start
$('help').onclick=()=>{sfx('tap');modal('help')}
$('pause').onclick=()=>{sfx('tap');modal('paused')}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')modal('paused')})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(state==='play')modal('paused')
    else if(state==='paused'||state==='help')$('continue').click()
  }
})
const near=(e,p,k=1)=>Math.hypot(e.clientX-p.x,e.clientY-p.y)<=radius()*k
const area=document.querySelector('main')
area.onpointerdown=e=>{
  if(state!=='play'||e.target.closest('button')||e.button!==0)return
  const b=balls.find(b=>!b.drag&&b.progress>=(tower?.979:.92)&&(near(e,ballPoint(b))||near(e,outlet(b.lane))))
  if(!b)return
  area.setPointerCapture(e.pointerId)
  b.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  sfx('tap')
}
area.onpointermove=e=>{
  const b=balls.find(b=>b.drag?.id===e.pointerId)
  if(b){b.drag.x=e.clientX;b.drag.y=e.clientY}
  if(state==='play'&&e.pointerType==='mouse')area.style.cursor=b?'grabbing':balls.some(p=>p.progress>=(tower?.979:.92)&&near(e,ballPoint(p)))?'grab':'default'
}
function release(e){
  const b=balls.find(b=>b.drag?.id===e.pointerId)
  if(!b)return
  b.drag=null;area.style.cursor=''
  if(e.type!=='pointerup')return
  if(near(e,inlet(b.lane),1.44)){
    b.progress=0;b.wait=0;points++;burst(b.lane);sfx('good')
    if(points>best){best=points;try{localStorage.tide3DBest=best}catch{}}
    notice='+1   Nice return!';until=seconds+.85
  }else{notice=tower?'Aim for the top gold ring':'Aim for the matching arrow';until=seconds+1}
}
area.onpointerup=area.onpointercancel=area.onlostpointercapture=release
function update(el,val){if(el.textContent!==String(val))el.textContent=val}
function hud(){
  update(ui.level,level);update(ui.score,points)
  update(ui.timer,'0:'+String(30-Math.floor(seconds)%30).padStart(2,'0'))
  update($('next'),level<7?'NEXT BALL':'SPEED UP')
  ui.progress.style.transform='scaleX('+(1-seconds%30/30)+')'
  const held=balls.find(b=>b.drag),waiting=balls.filter(b=>!b.drag&&b.progress>=(tower?.979:.92))
  if(tower){
    const catchTip=waiting.length>1?'Catch both balls!':waiting[0]?.lane?'Catch right!':'Catch left!'
    update(ui.tip,held?'Drop in the top gold ring':waiting.length?catchTip:seconds<until?notice:'Watch both gold cups')
    return
  }
  const ready=waiting.length>0
  update(ui.tip,held?'Drop on the '+(held.lane?'purple':'orange')+' arrow':ready?'Grab now! Drag to the top':seconds<until?notice:points?'Best  '+best+'   ·   '+balls.length+' balls':'Catch the balls at the bottom')
}
function advance(dt){
  seconds+=dt
  if(seconds>=level*30){
    if(level<7)add((level-1)%2)
    level++;sfx('level');notice='Level '+level+'  ·  '+(level<=7?'New ball!':'Faster!');until=seconds+2
  }
  const front=[Infinity,Infinity]
  let sharedEntry=Infinity
  const speed=(tower?.078:.11)+.145*(1-Math.exp(-(level-1)/12))
  for(const b of [...balls].sort((a,b)=>b.progress-a.progress)){
    if(b.drag)continue
    const line=b.lane
    if(b.progress<1){
      b.progress=Math.max(b.progress,Math.min(1,sharedEntry,front[line]-(tower?.057:.093),b.progress+dt*speed*(course===1&&b.lane===1&&b.progress>=.53?1.22:1)))
      if(b.progress===1)sfx('ready')
    }else if((b.wait+=dt)>=3){sfx('over');modal('over');return}
    front[line]=b.progress
    if(tower&&b.progress<(course===3?.06:.55))sharedEntry=Math.max(0,b.progress-.027)
  }
}
function frame(now){
  requestAnimationFrame(frame)
  if(state!=='play')return
  const dt=Math.min(.25,Math.max(0,(now-last)*.001));last=now
  advance(dt);hud();draw(balls,dt,now)
}
let changing
window.addEventListener('resize',()=>{
  clearTimeout(changing)
  changing=setTimeout(()=>{
    if(state==='play')modal('paused')
    layout(state==='menu'||state==='help');draw(balls,0,last)
  },90)
})
$('motion').addEventListener('webglcontextrestored',()=>location.reload())
audioButton();home();$('loading').hidden=true;requestAnimationFrame(frame)
