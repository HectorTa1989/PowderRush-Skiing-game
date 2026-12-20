export const courses = [
  {name:'Summit Ridge',difficulty:'Easy',length:1600,width:17,slope:.21,bend:13,period:83,pace:23},
  {name:'Ember Canyon',difficulty:'Medium',length:2000,width:14,slope:.26,bend:19,period:63,pace:26},
  {name:'Aurora Pass',difficulty:'Hard',length:2400,width:12,slope:.3,bend:17,period:49,pace:29}
]
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const mix=(a,b,t)=>a+(b-a)*t
const {sin,cos,abs,max,min,round,PI}=Math
export function createCourse(index){
  const c={...courses[index],index,features:[]}
  c.center=d=>c.bend*(sin(d/c.period)+.43*sin(d/37))
  c.height=(x,d)=>{
    const edge=max(0,abs(x)-c.width*.52)
    return -d*c.slope+sin(d/36)*2.4+sin(d/14)*.45+sin(d/27)*x*.035+
      edge*edge*(index===2?.049:.027) + .14*cos(x*.48+d*.095)
  }
  const add=(type,x,d,extra={})=>c.features.push({type,x,d,...extra})
  const spacing=[[145,176,119,180,130],[130,154,122,143],[126,112,148,120]][index]
  const lines=[[0,-.42,.44,0,.38,-.32,.24,0,-.4,.45],[0,.5,.36,-.39,0,.33,-.48],[0,-.4,.48,-.5,.45,.12,-.52,.36]][index]
  for(let n=0,d=49;d<c.length-80;d+=spacing[n++%spacing.length]){
    const x=lines[n%lines.length]*c.width
    const side=x<=0?1:-1
    const big=n%3===0||n%5===0
    add('jump',x,d,{size:big?3.3:2.3,w:big?5.2:4.1,len:14})
    add('ring',x,d+21,{h:big?8.7:6.4})
    if(n%4===2){
      add('rail',0,d+63,{len:29})
      add('rail',side*c.width*.54,d+60,{len:33})
    }else add('rail',side*c.width*.36,d+68,{len:n%3===1?22:32})
    add('boost',-side*c.width*.32,d+79)
    if(n>0 || index>0) add('rock',side*c.width*.7,d+8)
    if(index>0&&n%4!==2) add('rock',0,d+91)
    if(index===2) add('rock',-side*c.width*.63,d+61)
  }
  add('boost',0,19)
  c.features.sort((a,b)=>a.d-b.d)
  return c
}
export function newRun(c){
  return {c,d:0,x:0,speed:9,vx:0,lean:0,air:0,vy:0,alt:0,rail:null,score:0,
    tuck:0,slide:0,switchRide:false,spin:0,flip:0,grab:0,grabTime:0,chain:0,boost:0,impact:0,crash:0,
    time:0,timer:0,message:'',jumpHeld:false,rings:0,grinds:0,landed:0,done:false,passed:new Set()}
}
export const airTime=s=>(s.vy+Math.sqrt(s.vy*s.vy+36*s.alt))/18
export function trickName(s){
  const spin=round(abs(s.spin)*2)*180
  const flip=round(abs(s.flip))
  return [flip && ((flip>1?flip+'× ':'')+(s.flip>0?'Frontflip':'Backflip')),spin&&spin+'°',s.grabTime>.13&&'Indy'].filter(Boolean).join(' + ')
}
export function stepRun(s,k,dt,emit=()=>{}){
  if(s.done)return
  const c=s.c, dir=+!!k.right-!!k.left
  const jump=(k.jump&&!s.jumpHeld)||k.tap
  s.jumpHeld=!!k.jump
  s.time+=dt
  for(const key of ['boost','crash','timer'])s[key]=max(0,s[key]-dt)
  s.impact*=Math.exp(-dt*8)
  s.tuck=mix(s.tuck,k.up&&!s.air?1:0,dt*9)
  s.slide=mix(s.slide,s.rail?1.46:0,dt*15)
  const tell=(msg,event)=>{s.message=msg;s.timer=1.32;emit(event)}
  const award=(title,points,event)=>{
    const num=round(points*(1+.25*min(8,s.chain)))
    s.score+=num;s.chain++;tell(title+'  +'+num,event)
  }
  function launch(velocity){
    s.air=.001;s.vy=velocity;s.rail=null
    s.grabTime=s.spin=s.flip=0
    emit('jump')
  }
  function wipe(){
    s.speed*=.5;s.vx*=-.35;s.crash=.82;s.chain=0;s.boost=0
    tell('Wipeout!','crash')
  }
  const target=c.pace+(s.boost?9:0)+(s.air?0:k.up?5:k.down?-15:-abs(s.lean)*2)
  s.speed=mix(s.speed,target,dt*(k.down&&!s.air?2.4:.8))
  const prev=s.d,wasOnRamp=!s.air&&!s.rail&&s.alt>.15
  s.d+=s.speed*dt
  s.score+=s.speed*dt*.65
  if(!s.air&&!s.crash&&jump) launch(wasOnRamp?10.8:7.9)
  s.lean=mix(s.lean,s.rail||s.crash?0:dir,dt*(s.air?5:9))
  s.vx=mix(s.vx,(s.crash?0:dir)*(s.air?4.2:12),dt*(s.air?2:6))
  s.x+=s.vx*dt
  if(abs(s.x)>c.width){
    s.x=Math.sign(s.x)*c.width;s.vx*=-.6
    if(!s.crash&&!s.air)wipe()
  }
  if(s.rail){
    s.x=s.rail.x;s.vx=0
    s.score+=dt*140
    if(s.d>=s.rail.d+s.rail.len){
      s.grinds++;launch(4.7);award('Boardslide',400,'ring')
    }
  }
  if(s.air){
    s.air+=dt
    s.vy-=18*dt;s.alt=max(0,s.alt+s.vy*dt)
    const left=airTime(s)
    // Blend the last fraction of a turn into a clean, board-first landing.
    const rotate=(a,sign,rate,unit)=>{
      if(left>.235 && sign)return a+sign*rate*dt
      const end=round(a/unit)*unit
      return mix(a,end,min(1,dt*max(10,2/max(.01,left))))
    }
    s.spin=rotate(s.spin,dir,1.13,.5)
    s.flip=rotate(s.flip,+!!k.up-!!k.down,1.04,1)
    if(k.grab&&left>.14)s.grabTime+=dt
    if(!s.alt&&s.vy<0){
      const name=trickName(s)
      if(name){award(name,abs(s.spin)*360+abs(s.flip)*570+s.grabTime*260,'land');s.landed++}
      else emit('land')
      if(round(abs(s.spin)*2)%2)s.switchRide=!s.switchRide
      s.alt=s.air=s.vy=s.flip=s.spin=0;s.impact=1
    }
  }else if(!s.rail&&!wasOnRamp)s.alt=0
  let onRamp=false
  s.grab=mix(s.grab,k.grab&&s.air&&airTime(s)>.14?1:0,dt*16)
  for(const f of c.features){
    if(f.d>s.d+15)break
    if(f.d<s.d-5||s.passed.has(f))continue
    const dx=abs(s.x-f.x)
    if(f.type==='jump'&&!s.air&&!s.rail&&dx<f.w&&s.d<=f.d){
      onRamp=true;s.alt=f.size*max(0,1+(s.d-f.d)/f.len)**2
    }
    if(s.d<f.d||prev>=f.d)continue
    s.passed.add(f)
    if(f.type==='jump'&&dx<f.w&&!s.air){
      s.alt=f.size;launch(f.size>3?12.8:10.6)
    }else if(f.type==='rail'&&dx<1.65&&s.alt<1.3&&!s.air){
      s.rail=f;s.x=f.x;s.alt=.93;tell('Grind','grind')
    }else if(f.type==='ring'&&dx<3.1&&abs(s.alt+.9-f.h)<3.25){
      s.rings++;s.boost=2.3;award('Air gate',350,'ring')
    }else if(f.type==='boost'&&dx<2.6&&s.alt<1){
      s.boost=2.4;tell('Boost!','boost')
    }else if(f.type==='rock'&&dx<1.55&&s.alt<1.4&&!s.crash)wipe()
  }
  if(wasOnRamp&&!onRamp&&!s.air)launch(2.8)
  if(s.d>=c.length){
    s.d=c.length;s.done=true;s.score=round(s.score);emit('finish')
  }
}
