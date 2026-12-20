import * as T from 'three'
import {makeRider} from './rider.js'
import {buildWorld} from './world.js'
import {mix,clamp} from './ride.js'

const {sin,cos,abs,atan,random}=Math
function powder(scene){
  const count=330
  const v=new Float32Array(count*3).fill(-999),speed=new Float32Array(v.length)
  const geo=new T.BufferGeometry()
  const attr=new T.BufferAttribute(v,3)
  geo.setAttribute('position',attr)
  const mat=new T.PointsMaterial({color:0xffffff,size:.064,transparent:true,opacity:.79,depthWrite:false})
  const points=new T.Points(geo,mat)
  points.frustumCulled=false;scene.add(points)
  let next=0
  return (dt,s,pos)=>{
    const force=abs(s.lean)+s.impact*1.9+s.crash*3
    mat.color.set(s.rail?0xffdf58:0xffffff)
    if(!s.air)for(let n=0;n<dt*(175+force*620);n++){
      const j=next++%count*3
      v[j]=pos.x+random()*.27-.135;v[j+1]=pos.y+.1;v[j+2]=pos.z+.54
      speed[j]=(random()-.5)*2-s.lean*(random()*4+1)
      speed[j+1]=random()*(1.25+force*3);speed[j+2]=random()*4-5
    }
    for(let j=0;j<v.length;j+=3){
      speed[j+1]-=dt*13
      for(let a=0;a<3;a++)v[j+a]+=speed[j+a]*dt
    }
    attr.needsUpdate=true
  }
}
// A pair of short ribbons is sampled from the moving board tips, including
// the board's actual rotation through a grab, spin or flip.
function trails(scene,rider,id){
  const tracks=[]
  for(const sign of [-1,1]){
    const geo=new T.BufferGeometry(),max=22
    const positions=new T.BufferAttribute(new Float32Array(max*6),3)
    const colors=new T.BufferAttribute(new Float32Array(max*8),4)
    const faces=[]
    for(let i=0;i<max-1;i++){
      const k=i*2;faces.push(k,k+1,k+2,k+2,k+1,k+3)
    }
    geo.setIndex(faces);geo.setAttribute('position',positions);geo.setAttribute('color',colors)
    const mat=new T.MeshBasicMaterial({color:[0xffcb32,0xff5074,0x21fff3][id],vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false;scene.add(mesh)
    const path=[]
    tracks.push((s)=>{
      const active=s.air||s.rail||s.boost
      const v=rider.deck.localToWorld(new T.Vector3(0,.15,sign*.87))
      path.unshift({v,time:s.time,active})
      path.length=Math.min(max,path.length)
      let n=0
      for(const point of path){
        const age=(s.time-point.time)/.29
        if(age>=1)break
        const w=(point.active?.033:0)*(1-age)
        for(const k of [1,-1]){
          positions.setXYZ(n,point.v.x+w*k,point.v.y+w*k*.4,point.v.z)
          colors.setXYZW(n++,1,1,1,point.active?(1-age)*.8:0)
        }
      }
      mesh.visible=n>=4
      geo.setDrawRange(0,Math.max(0,(n/2-1)*6))
      positions.needsUpdate=colors.needsUpdate=true
    })
  }
  return s=>tracks.forEach(update=>update(s))
}
function groundShadow(scene){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#041a48dd');g.addColorStop(.65,'#06235688');g.addColorStop(1,'#05234a00')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false}))
  scene.add(m)
  return m
}
export function createRenderer(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(62,1,.08,365)
  function resize(){
    camera.aspect=innerWidth/innerHeight
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,1750/innerWidth))
    renderer.setSize(innerWidth,innerHeight)
    camera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize)
  let scene,world,rider,spray,shadow,snow,trail
  const flakes=new Float32Array(3*540)
  function dispose(){
    if(scene)scene.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})
    scene=null
    renderer.domElement.hidden=true
    renderer.renderLists.dispose()
  }
  function preview(host,id){
    dispose()
    scene=new T.Scene()
    scene.background=new T.Color(0x102852)
    rider=makeRider(id)
    const key=new T.DirectionalLight(0xffead4,2.9),rim=new T.DirectionalLight(0x72deff,4)
    key.position.set(3,4,-1);rim.position.set(-2,3,3)
    scene.add(rider.root,key,rim,new T.HemisphereLight(0xecf9ff,0x8daeeb,1.65))
    renderer.domElement.hidden=false
    host.append(renderer.domElement)
    return time=>{
      const w=host.clientWidth,h=host.clientHeight
      if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h)
      camera.aspect=w/h
      camera.fov=44;camera.updateProjectionMatrix()
      camera.position.set(2.78,1.45,-1.27);camera.lookAt(0,.80,0)
      rider.pose({air:0,spin:0,flip:0,grab:0,lean:.19*Math.sin(time*2.2),impact:0,time,crash:0},0,.12+.47*Math.sin(time),0)
      renderer.render(scene,camera)
    }
  }
  function reset(c,id){
    dispose()
    renderer.domElement.hidden=false
    document.body.append(renderer.domElement);resize()
    scene=new T.Scene()
    world=buildWorld(scene,c);rider=makeRider(id)
    scene.add(rider.root,new T.HemisphereLight(c.index===2?0xabcfff:0xeaf6ff,0xafbaff,1.91))
    const sun=new T.DirectionalLight(c.index===1?0xffbc82:0xfff3d9,2.1)
    sun.position.set(-9,10,3)
    const rim=new T.DirectionalLight(0x88ceff,1.9);rim.position.set(1,3,-6)
    scene.add(sun,rim);shadow=groundShadow(scene);spray=powder(scene);trail=trails(scene,rider,id)
    const geo=new T.BufferGeometry()
    for(let i=0;i<flakes.length;i++)flakes[i]=random()
    geo.setAttribute('position',new T.BufferAttribute(flakes,3))
    snow=new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.055,opacity:.79,transparent:true,depthWrite:false}))
    snow.frustumCulled=false;snow.visible=c.index!==1;scene.add(snow)
    camera.fov=60
  }
  function draw(s,dt){
    const {x,d,c,time}=s
    const height=c.height(x,d),worldX=c.center(d)+x
    const slope=(c.height(x,d+1)-c.height(x,d-1))*.5
    const cross=(c.height(x+.3,d)-c.height(x-.3,d))/.6
    const courseAngle=atan((c.center(d+3)-c.center(d-3))/6)
    let pitch=atan(slope)
    if(!s.air&&!s.rail&&s.alt>0)pitch+=Math.sqrt(s.alt)*.224
    if(s.air)pitch+=clamp(s.vy*.033,-.29,.42)
    const bank=atan(cross)
    const heading=courseAngle+s.lean*.68+.2*cos(time*1.65)
    rider.root.position.set(worldX,height+s.alt+.066,-d)
    rider.pose(s,pitch,heading,s.air?0:bank)
    shadow.position.set(worldX+.07,height+.055+(!s.air&&!s.rail?s.alt:0),-d)
    shadow.rotation.set(s.air?atan(slope):pitch,-courseAngle,bank,'YXZ')
    shadow.scale.set(.96+s.alt*.18,1,2.72+s.alt*.14)
    shadow.material.opacity=s.air?.36:.76
    spray(dt,s,rider.root.position);trail(s)
    const air=clamp(s.alt*.2,0,1)
    camera.fov=mix(camera.fov,56+s.speed*.275+air*5+(s.boost?4:0),clamp(dt*4,0,1))
    camera.updateProjectionMatrix()
    const dist=4.15+air*1.25+s.speed*.026+(camera.aspect<1?1.3:0)
    const yaw=courseAngle+s.lean*.145
    const tilt=atan(-slope)+.155+air*.082
    // A damped follow position absorbs the sharp change of velocity at takeoff.
    const cy=height+s.alt*.94+dist*(.485-slope)+.13-s.impact*.11
    const y=dt?mix(camera.position.y,cy,1-Math.exp(-dt*17)):cy
    camera.position.set(worldX-sin(yaw)*dist,y,-d+cos(yaw)*dist)
    camera.rotation.set(-tilt,-yaw,s.lean*.046+.035*s.crash*sin(time*51),'YXZ')
    camera.updateMatrixWorld()
    world(s,camera)
    if(snow.visible){
      for(let j=0;j<flakes.length;j+=3){
        if(flakes[j+2]>camera.position.z||flakes[j+1]<height-10||time<.08){
          flakes[j]=worldX+(random()-.5)*44;flakes[j+1]=height+random()*24-6
          flakes[j+2]=camera.position.z-random()*46
        }
        flakes[j]+=dt*.7;flakes[j+1]-=dt*1.2
      }
      snow.geometry.attributes.position.needsUpdate=true
    }
    renderer.render(scene,camera)
  }
  return {reset,draw,dispose,preview}
}
