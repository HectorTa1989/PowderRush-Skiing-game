import * as T from 'three'
import skyline from '../art/terrain.png'
import {mix,clamp} from './ride.js'

const {sin,cos,PI,abs,max}=Math
const palette=[
 {fog:0xc2e1ff,snow:0xf4fcff,shade:0x9ab9e9,tree:0x104060,rock:0x536786,mark:0x0094e8,light:0xfff0d0},
 {fog:0xffaca2,snow:0xffded2,shade:0xbe8bb8,tree:0x582947,rock:0xbf5649,mark:0xff5626,light:0xffae71},
 {fog:0x285185,snow:0x93c7ed,shade:0x4163a3,tree:0x082144,rock:0x20325e,mark:0x00fddb,light:0x6bffe8}
]
const color=c=>c.isColor?c:new T.Color(c)
function tone(c,t){return color(c).clone().multiplyScalar(t)}
function blend(a,b,t){return color(a).clone().lerp(color(b),t)}
const tex=new T.TextureLoader().load(skyline)
tex.colorSpace=T.SRGBColorSpace
function sky(scene,index,p){
  const mat=new T.ShaderMaterial({
    uniforms:{art:{value:tex},idx:{value:index},fogTint:{value:color(p.fog)},basis:{value:new T.Matrix3()},scale:{value:new T.Vector2()}},
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`uniform sampler2D art;
    uniform float idx;uniform vec3 fogTint;uniform mat3 basis; uniform vec2 scale;
    varying vec2 v;
    void main(){
      vec3 ray=normalize(basis*vec3(v*scale,-1.));
      float x=atan(ray.x,-ray.z)*.358+.52;
      float y=ray.y*1.42+.69;
      vec3 c=texture2D(art,vec2(clamp(x,.005,.995),(2.-idx+clamp(y,.02,.97))/3.)).rgb;
      vec3 top=idx<.5?vec3(.003,.14,.79):idx<1.5?vec3(.66,.084,.142):vec3(.009,.075,.19);
      c=mix(c,top,smoothstep(.91,1.036,y));
      gl_FragColor=vec4(mix(fogTint,c,smoothstep(-.035,.34,y)),1.);
      #include <colorspace_fragment>
    }`,depthWrite:false,depthTest:false
  })
  const o=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  o.frustumCulled=false;o.renderOrder=-999
  scene.add(o)
  return camera=>{
    mat.uniforms.basis.value.setFromMatrix4(camera.matrixWorld)
    const t=Math.tan(camera.fov*PI/360)
    mat.uniforms.scale.value.set(t*camera.aspect,t)
  }
}
// Static scenery is baked into one colored triangle mesh per stretch of piste.
class Batch{
  pos=[];colors=[]
  tri(a,b,c,t,u=t,v=t){
    this.pos.push(...a,...b,...c)
    for(const q of [t,u,v]){const col=color(q);this.colors.push(col.r,col.g,col.b)}
  }
  quad(a,b,c,d,t,u=t,v=t,w=t){this.tri(a,b,c,t,u,v);this.tri(a,c,d,t,v,w)}
  bake(mat){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    return new T.Mesh(geo,mat)
  }
}
export function buildWorld(scene,c){
  const p=palette[c.index],chunks=[],rings=[]
  scene.background=color(p.fog)
  scene.fog=new T.FogExp2(p.fog,c.index===1?.0105:.0082)
  const drawSky=sky(scene,c.index,p)
  let seed=9123+c.index
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const white=0xffffff,lime=0xecff26,ink=0x122044
  function surface(x,d){
    const edge=max(0,abs(x)-c.width)
    if(edge<=3)return c.height(x,d)
    return c.height(Math.sign(x)*(c.width+3),d)+(edge-3)*(.52+.25*sin(d*.06+x*.07))
  }
  const at=(x,d,h=0)=>[c.center(d)+x,surface(x,d)+h,-d]
  let b
  function box([x,y,z],w,h,depth,col){
    const pt=(a,l,s)=>[x+w*a*.5,y+l*h*.5,z+s*depth*.5]
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1],[-1,1]]
    let top=[],bottom=[]
    for(const [a,s] of corners){top.push(pt(a,1,s));bottom.push(pt(a,-1,s))}
    for(let i=0;i<4;i++)b.quad(top[i],top[i+1],bottom[i+1],bottom[i],tone(col,[.8,.56,.52,1][i]))
    b.quad(...top.slice(0,4),col)
  }
  function tree(x,d,h){
    const [cx,y,cz]=at(x,d,-.85)
    box([cx,y+h*.21,cz],h*.052,h*.5,h*.052,0x3a3142)
    const turn=rand()*6
    for(let n=0;n<5;n++){
      let radius=h*(.183-n*.023)
      const top=y+h*(.55+n*.122), low=y+h*(.17+.147*n)
      const pt=(j,r,z)=>[cx+sin(j*PI/6+turn)*r,z,cz+cos(j*PI/6+turn)*r]
      const edge=j=>pt(j,radius*(j%2?.71:1),low+(j%2?.067:0)*h)
      const cap=j=>pt(j,radius*(j%2?.63:.98),low+(.07+(j%2?.072:0))*h)
      for(let j=0;j<12;j++){
        const sun=.5+.5*cos(turn+j*PI/6+.9)
        b.tri(edge(j),edge(j+1),[cx,top,cz],tone(p.tree,.48+sun*.84))
        if(n>0||c.index===0)b.tri(cap(j),cap(j+1),[cx,top+.02*h,cz],blend(p.shade,p.snow,sun*.92))
      }
    }
  }
  function rock(x,d,h,r,mesa=false){
    const [cx,y,cz]=at(x,d)
    const phase=rand()*4
    let last
    for(const [h1,k] of mesa?[[-.75,1.9],[.14,1.12],[.22,.83],[.34,.84],[.38,.79],[.61,.75],[.65,.69],[.8,.71],[.92,.69],[1,.62]]:
      [[-1,1.45],[.54,.97],[.91,.71],[1,.48]]){
      let row=[]
      for(let i=0;i<8;i++){
        const a=phase+i*PI/4,rad=r*k*(.85+.27*rand())
        row.push([cx+sin(a)*rad,y+(h1+.09*rand())*h,cz+cos(a)*rad])
      }
      row.push(row[0])
      for(let j=0;j<8;j++){
        const light=.64+.36*cos(phase+j*PI/4+1)
        if(last)b.quad(last[j],row[j],row[j+1],last[j+1],tone(h1===1&&!mesa?p.shade:p.rock,light*((mesa?.67:.79)+rand()*.43)*(mesa&&[.34,.65,.92].includes(h1)?.65:1)))
        if(h1===1)b.tri(row[j],row[j+1],[cx,y+h*1.05,cz],tone(p.snow,.84+.14*rand()))
      }
      last=row
    }
  }
  function flag(x,d,height,col){
    const [xx,y,z]=at(x,d),s=Math.sign(x)
    box([xx,y+height*.49,z],.085,height+.25,.085,ink)
    const pt=(a,v,offset=0)=>[xx+s*a*height*.24,y+height*v,z+a*.19+offset]
    b.quad(pt(0,1),pt(1,.94),pt(1,.24),pt(0,.16),col)
    for(let i=0;i<3;i++){
      const l=.35+i*.14
      b.quad(pt(0,l,.02),pt(1,l+.08,.02),pt(1,l+.145,.02),pt(0,l+.065,.02),ink)
    }
  }
  function tunnel(d,length,night){
    // Open-sided rock spans in the canyon, illuminated archways at night.
    const radius=c.width+2
    const point=(z,i,r)=>{
      const a=PI*i/12
      return [c.center(z)+r*cos(a),c.height(0,z)+r*sin(a),-z]
    }
    for(let z=d;z<d+length;z+=4){
      for(let j=night?0:2;j<(night?12:10);j++){
        const col=night?blend(0x0c2648,0x3366a1,rand()*.65):tone(p.rock,.45+.32*rand())
        const r=radius+rand()*.57
        const panel=(rad,from,to,tint)=>b.quad(point(from,j,rad),point(from,j+1,rad),point(to,j+1,rad),point(to,j,rad),tint)
        panel(radius,z,z+4,col)
        if(night){
          panel(radius-.15,z,z+.18,z%8<4?0x44fff3:0xa06aff)
          if(j===1||j===10)panel(radius-.13,z,z+4,0x2ee9ff)
        }
        if(z===d||z===d+length-4){
          const end=z===d?z:z+4
          b.quad(point(end,j,r-1),point(end,j+1,r-1),point(end,j+1,r+2),point(end,j,r+2),night?0x143257:tone(p.rock,.68+rand()*.45))
          if(night)panel(radius-1.14,z,z+.44,0x47ffff)
        }
      }
    }
    if(!night)for(const q of [-1,1])rock(q*(c.width+3),d+length/2,12,5,true)
  }
  function feature(f){
    const {type,x,d,w,len,size}=f
    if(type==='rock'){rock(x,d,1.55,1.48);flag(x-1.7,d,1.9,0xff5122)}
    if(type==='jump'){
      const ramp=(a,t,h=0)=>at(x+a,d+(t-1)*len,size*t*t+h)
      for(let j=0;j<16;j++){
        const t=j/16,u=t+1/16
        b.quad(ramp(-w,t),ramp(w,t),ramp(w,u),ramp(-w,u),j===15?p.mark:p.snow)
        for(const q of [-1,1]){
          b.quad(ramp(q*w,t),ramp(q*w,u),ramp(q*w,u,-size),ramp(q*w,t,-size),p.shade)
          b.quad(ramp(q*w,t,.025),ramp(q*w,u,.025),ramp(q*(w-.34),u,.025),ramp(q*(w-.34),t,.025),p.mark)
        }
      }
      for(let q of [-1,1])flag(x+q*(w+.13),d,size+2.3,lime)
    }
    if(type==='jump'||type==='boost'){
      const jump=type==='jump'
      for(let n=0;n<3;n++){
        const z=d-(jump?10:2)+n*1.82
        const pt=(a,l)=>at(x+a,z+l,(jump?.26:.07)+(jump?size*((z+l-d+len)/len)**2:0))
        for(let q of [-1,1])b.quad(pt(0,1.07),pt(q*2.45,0),pt(q*2.45,.75),pt(0,1.82),jump?p.mark:0x00b9bc)
      }
    }
    if(type==='rail'){
      if(c.index>0&&x!==0&&d>175&&Math.floor(d/135)%2===0)tunnel(d-2,c.index===2?36:8,c.index===2)
      for(let k=0;k<len;k++){
        const pt=(a,u,h)=>at(x+a,d+k+u,h)
        const w=.34
        for(const q of [-w,w])b.quad(pt(q,0,.56),pt(q,1,.56),pt(q,1,.92),pt(q,0,.92),ink)
        b.quad(pt(-w,0,.925),pt(w,0,.925),pt(w,1,.925),pt(-w,1,.925),lime)
        if(k%4===0)box(pt(0,0,.31),.33,.74,.32,p.mark)
      }
      flag(x-1.3,d,2.3,p.mark)
    }
    if(type==='ring'){
      const group=new T.Group()
      group.position.set(...at(x,d,f.h))
      for(const [r,thick,col] of [[3.3,.115,0xffa010],[3.19,.059,0xffff77],[3.62,.027,0xffc21c]]){
        group.add(new T.Mesh(new T.TorusGeometry(r,thick,6,56),new T.MeshBasicMaterial({color:col})))
      }
      rings.push({group,f});scene.add(group)
    }
  }
  function terrain(start){
    let last
    const offsets=[-60,-35,-27,-23]
    for(let x=-20;x<=20;x+=1.25)offsets.push(x)
    offsets.push(23,27,35,60)
    for(let d=start;d<=start+80;d+=1.25){
      const row=offsets.map(x=>{
        const edge=max(0,abs(x)-c.width)
        const pt=at(x,d)
        
        const wave=sin(x*.9+d*.22)*.025+.045*sin(d*.35+x*.2)+.02*sin(d*1.4+x*3)
        const shade=clamp(.1+.18*sin(d*.14)+wave+edge*.1+.39*max(0,sin(x*.24+d*.13)-.4),.025,.94)
        return {pt,col:blend(p.snow,p.shade,shade)}
      })
      if(last)for(let j=1;j<row.length;j++){
        const a=last[j-1],e=last[j],g=row[j],h=row[j-1]
        b.quad(a.pt,e.pt,g.pt,h.pt,a.col,e.col,g.col,h.col)
      }
      last=row
    }
    for(let j=0;j<500;j++){
      const x=(rand()-.5)*c.width*2,d=start+rand()*80
      b.tri(at(x,d,.025),at(x+.04+rand()*.11,d,.025),at(x+.11,d+rand()*2.8,.025),blend(p.snow,p.shade,rand()*.65))
    }
    for(const q of [-1,1]){
      for(let j=0;j<8;j++){
        const d=start+j*10,x=q*(c.width-.15)
        box(at(x,d,.51),.09,1.33,.09,ink)
        box(at(x,d,1.05),.11,.48,.11,lime)
        if(j%4===0)flag(x,d,3.75,p.mark)
        for(let n=0;n<5;n++){
          const z=d+n*2
          b.quad(at(x,z,.04),at(x,z+2,.04),at(x+q*.19,z+2,.04),at(x+q*.19,z,.04),p.mark)
        }
      }
      const canyon=c.index===1
      for(let j=0;j<(canyon?9:5);j++)rock(q*(c.width+10+rand()*7),start+80*rand(),canyon?9+rand()*28:3+rand()*8,3+rand()*4,canyon)
      for(let j=0;j<[32,5,57][c.index];j++)tree(q*(c.width+1.9+rand()*6),start+rand()*80,3.2+rand()*(c.index===2?15:10))
    }
    for(const f of c.features)if(f.d>=start&&f.d<start+80)feature(f)
    if(c.index===0&&start>=0&&start%240===0){
      // Chairlift crossing the piste, with suspended chairs and twin towers.
      const z=start+42
      for(const q of [-1,1])box(at(q*(c.width+1),z,7),.58,16,.58,ink)
      const [cx,cy,cz]=at(0,z,16)
      box([cx,cy,cz],2*c.width+5,.083,.083,ink)
      for(let i=-2;i<=2;i++){
        const x=cx+7*i
        box([x,cy-1.15,cz],.065,2.3,.07,ink)
        box([x,cy-2.3,cz],.85,.12,1.9,p.mark)
        box([x-.4,cy-1.97,cz],.08,.72,1.9,ink)
      }
    }
    if(c.length>=start&&c.length<start+80){
      const d=c.length,[x,y,z]=at(0,d)
      for(let q of [-1,1])box([x+q*c.width,y+4,z],.8,10,1,ink)
      for(let j=-c.width;j<c.width;j++)for(let k=0;k<2;k++)
        box([x+j+.5,y+8+k,z],1,1,.6,(j+k)%2?white:ink)
    }
    const mesh=b.bake(mat);scene.add(mesh);return mesh
  }
  // Generate and retire chunks outside the visible range in both directions.
  return (s,camera)=>{
    drawSky(camera)
    const lo=Math.floor((s.d-18)/80),hi=Math.floor((s.d+265)/80)
    for(let i=lo;i<=hi;i++)if(!chunks[i]){b=new Batch();chunks[i]=terrain(i*80);b=null}
    const old=chunks[lo-1]
    if(old){scene.remove(old);old.geometry.dispose();delete chunks[lo-1]}
    for(const {group,f} of rings)group.visible=f.d>=s.d-1&&f.d<s.d+220
  }
}
