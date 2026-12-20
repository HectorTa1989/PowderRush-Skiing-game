import * as T from 'three'
import {clamp} from './ride.js'
const {sin,cos,PI}=Math
const up=new T.Vector3(0,1,0)
export const riders=[
  {name:'Blaze',jacket:0xff4a08,arms:0xff7711,stripe:0xecff20,pants:0x243252,helmet:0x172139,lens:0xff6a15},
  {name:'Kite',jacket:0x01bcbf,arms:0xeaffff,stripe:0xff3671,pants:0x29325f,helmet:0xeb245b,lens:0x15deff},
  {name:'Nova',jacket:0xae32fe,arms:0xf542be,stripe:0x43fff5,pants:0x171936,helmet:0xfafaff,lens:0xa440e9}
]
export function makeRider(id=0){
  const {jacket:orange,pants,arms:sun,stripe:gold,helmet,lens:tint}=riders[id]
  const ink=0x10182e,trim=0x414e68
  const materials=new Map()
  function mat(color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.72}))
    return materials.get(color)
  }
  function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
  const group=(p,...pos)=>add(p,new T.Group(),...pos)
  const mesh=(p,geo,color,...pos)=>add(p,new T.Mesh(geo,mat(color)),...pos)
  const box=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)
  function round(p,c,x,y,z,w,h,d){
    const m=mesh(p,new T.SphereGeometry(1,18,12),c,x,y,z)
    m.scale.set(w,h,d);return m
  }
  // Each ring gives the height and radius of a seam in a garment.
  function cloth(p,c,profile,zScale=1){
    const g=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),16)
    const m=mesh(p,g,c);m.scale.z=zScale;return m
  }
  function sleeve(p,c,r,boot=false){
    const limb=group(p)
    cloth(limb,c,[[0,0],[0,r*.78],[.09,r],[.24,r*1.02],[.3,r*.91],[.35,r],
      [.75,r*1.1],[.84,r*.98],[.88,r*1.04],[1,r*.73],[1,0]])
    if(boot)cloth(limb,ink,[[.06,r],[.14,r*1.03]])
    return (a,b)=>{
      const v=b.clone().sub(a)
      limb.position.copy(a);limb.scale.y=v.length()
      limb.quaternion.setFromUnitVectors(up,v.normalize())
    }
  }
  const root=new T.Group(),pivot=group(root,0,.79),body=group(pivot,0,-.79),deck=group(body)
  // Cambered twin-tip board with a contrasting base, edge and top graphic.
  const shape=new T.Shape()
  shape.moveTo(-.188,-.82);shape.bezierCurveTo(-.188,-1.12,.188,-1.12,.188,-.82)
  shape.quadraticCurveTo(.143,0,.188,.82);shape.bezierCurveTo(.188,1.12,-.188,1.12,-.188,.82)
  shape.quadraticCurveTo(-.143,0,-.188,-.82)
  function layer(c,h){
    const geo=new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false,curveSegments:16})
    geo.rotateX(-PI/2)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Math.max(0,Math.abs(p.getZ(i))-.76)**2*1.7)
    geo.computeVertexNormals();mesh(deck,geo,c,0,h)
  }
  layer(ink,.015);layer(gold,.032);layer(0x273265,.047)
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const stripe=box(deck,i===1?0xffffff:gold,0,.068,side*(.5+i*.095),.37,.008,.055)
      stripe.rotation.y=.32
      box(deck,gold,0,.013,side*(.2+i*.15),.34,.006,.082).rotation.y=.36
    }
    const foot=group(deck,0,.067,.358*side)
    foot.rotation.y=.25-side*.23
    box(foot,ink,0,.04,0,.342,.085,.174)
    round(foot,trim,.031,.101,0,.17,.083,.087)
    box(foot,ink,-.087,.144,0,.135,.225,.16)
    box(foot,0xf5faff,.077,.16,0,.053,.032,.176).rotation.z=-.22
    box(foot,gold,-.131,.17,0,.065,.038,.18)
  }
  const torso=group(body)
  round(torso,pants,0,0,0,.203,.167,.259)
  cloth(torso,ink,[[-.095,0],[-.095,.22],[0,.23]],1.26)
  cloth(torso,orange,[[-.055,.195],[-.03,.232],[.05,.235],[.085,.21],[.135,.22],[.3,.199],[.48,.225],[.55,.204],[.605,.13],[.61,0]],1.29)
  box(torso,ink,.21,.27,0,.018,.56,.018)
  round(torso,id?ink:0xc72d08,-.125,.486,0,.208,.164,.265)
  round(torso,sun,-.145,.548,0,.193,.135,.266)
  round(torso,ink,0,.61,0,.195,.13,.217)
  // Low profile hydration pack and harness.
  const pack=group(torso,-.22,.26,0)
  round(pack,ink,0,0,0,.104,.251,.184)
  box(pack,pants,-.069,-.02,0,.075,.31,.258)
  box(pack,ink,-.109,-.025,0,.012,.11,.263)
  for(let j=0;j<3;j++)box(pack,j===0?0xffffff:gold,-.117,-.025,(j-1)*.043,.008,.064,.025).rotation.x=.45
  for(const side of [-1,1]){
    round(torso,ink,.01,.39,.185*side,.174,.23,.037)
    box(pack,trim,-.052,.11,.13*side,.076,.22,.04).rotation.x=side*.24
  }
  const head=group(torso,0,.709,0)
  round(head,ink,.04,.016,0,.178,.18,.171)
  round(head,helmet,-.007,.087,0,.205,.203,.193)
  round(head,trim,-.013,.046,0,.204,.049,.198)
  round(head,ink,.14,.052,0,.119,.116,.193)
  const lens=round(head,0xff6600,.154,.058,0,.113,.095,.184)
  lens.material=new T.MeshStandardMaterial({color:tint,roughness:.15,emissive:tint,emissiveIntensity:.52})
  round(head,id?0xfffaff:0xffcc51,.222,.088,0,.045,.034,.139)
  for(let j=0;j<3;j++)box(head,j===0?gold:0xffffff,-.207,.1,(j-1)*.028,.008,.044,.014).rotation.x=.45
  if(id===1){
    round(head,0xffe6f3,-.068,.295,0,.089,.089,.089)
    round(head,0x961549,-.019,.139,0,.212,.065,.201)
    round(head,0xffe6f3,-.024,.178,0,.19,.042,.181)
    pack.visible=false
    cloth(torso,0xf6fbff,[[.115,.229],[.184,.224]],1.29)
  }
  if(id===2){
    for(let q of [-1,1]){
      round(head,ink,0,.016,q*.189,.082,.085,.027)
      round(head,gold,0,.016,q*.209,.058,.059,.017)
      const ear=mesh(head,new T.ConeGeometry(.085,.167,4),helmet,-.04,.272,q*.123)
      ear.rotation.x=q*.35
    }
    pack.visible=false
    cloth(torso,gold,[[.024,.24],[.06,.24]],1.3)
  }
  const tails=[]
  if(id){
    const scarf=group(torso,-.176,.65,.132)
    round(torso,gold,0,.612,0,.216,.073,.236)
    let parent=scarf
    for(let j=0;j<9;j++){
      const link=group(parent,0,0,j?.083:0)
      box(link,j===7?0xffffff:gold,0,0,.042,.127,.024,.091)
      parent=link;tails.push(link)
    }
  }
  const point=(...v)=>new T.Vector3(...v)
  const sides=[-1,1].map(side=>{
    const shin=sleeve(body,pants,.127,true),thigh=sleeve(body,pants,.139)
    const knee=round(body,pants,0,0,0,.137,.142,.131)
    const arm=sleeve(torso,orange,.108),fore=sleeve(torso,sun,.091,true)
    const elbow=round(torso,orange,0,0,0,.112,.115,.104)
    const hand=group(torso)
    round(hand,ink,0,-.028,0,.081,.109,.082)
    round(hand,trim,.065,-.014,0,.042,.059,.04)
    box(hand,gold,-.066,-.01,0,.02,.024,.085)
    return (bend,lean,air,grab,t)=>{
      const hip=torso.position.clone().add(point(0,0,.153*side))
      const k=point(.154+bend*.162+lean*.09,.502-.098*bend,side*(.346+.045*bend)-.025)
      knee.position.copy(k);thigh(k,hip);shin(point(-.045,.19,.358*side),k)
      const a=point(0,.464,side*.252)
      const reach=side===1?grab:0
      const wave=.034*sin(t*4+side*2)
      const e=point(.044+.073*side,.287+.12*air+lean*side*.18+wave-.29*reach,side*(.52-.165*bend+.06*air))
      const w=point(.178+.075*side+.14*bend,.14+.25*air+lean*side*.29+wave-.13*bend,side*(.76-.21*bend))
      if(reach)w.lerp(body.localToWorld(point(.155,.112,.24)).applyMatrix4(torso.matrixWorld.clone().invert()),reach)
      elbow.position.copy(e);hand.position.copy(w)
      arm(a,e);fore(w,e)
    }
  })
  function pose(s,slope,heading,bank){
    const t=s.time, lean=s.lean, air=clamp(s.air*6,0,1)
    const bend=clamp(.22+Math.abs(lean)*.21+s.impact*.68+air*.39+s.grab*.34+.05*sin(t*6)+s.crash+(s.tuck||0)*.49,0,1)
    root.rotation.set(slope,-heading,bank,'YXZ')
    pivot.rotation.set(-s.flip*PI*2+.15*air*sin(s.air*5),-(s.spin*2*PI)+(s.slide||0)+(s.switchRide?PI:0),-.2*lean-.62*s.grab+s.crash*1.9,'XYZ')
    torso.position.set(-.11-.122*bend+lean*.082,.839-.285*bend,-.044)
    torso.rotation.set(-.085+.043*sin(t*3),(s.switchRide?-.57:.57)-.19*lean,-.26-bend*.36-lean*.15,'YXZ')
    head.rotation.set(0,(s.switchRide?-.87:.87)-lean*.3,.18+bend*.21)
    tails.forEach((link,i)=>{
      link.rotation.set(.15*sin(t*13-i*.8)+(i?0:.06),i?.05*cos(t*8-i*.5):(s.switchRide?-2.1:-.23)-lean*.5,.05*sin(t*10+i))
    })
    if(s.grab)torso.updateWorldMatrix(true,false)
    for(const fn of sides)fn(bend,lean,air,s.grab,t)
  }
  return {root,pose,deck}
}
