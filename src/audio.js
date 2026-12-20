let ctx,master,wind,filter
export let muted=false
export function enable(){
  if(!ctx){
    ctx=new AudioContext()
    master=ctx.createGain();master.connect(ctx.destination)
    const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=buffer.getChannelData(0)
    for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
    const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true
    wind=ctx.createGain();wind.gain.value=0
    filter=ctx.createBiquadFilter();filter.type='lowpass'
    noise.connect(filter).connect(wind).connect(master);noise.start()
  }
  master.gain.value=muted?0:.5
  if(ctx.state==='suspended')ctx.resume()
}
export function toggle(){muted=!muted;enable();sound('tap')}
export function rush(s){
  if(!wind)return
  const volume=s?(s.speed/120+(s.air?-.05:Math.abs(s.lean)*.15)+s.impact*.48):0
  wind.gain.setTargetAtTime(Math.max(0,volume),ctx.currentTime,.06)
  if(s)filter.frequency.setTargetAtTime(s.rail?4700:s.air?420:830+s.speed*19+Math.abs(s.lean)*1240,ctx.currentTime,.06)
}
const cues={tap:[600,920],jump:[250,410],land:[95,48],ring:[740,990,1480],boost:[330,494,659],grind:[740,565],crash:[141,78,42],finish:[392,494,587,784,988,1175]}
export function sound(name){
  if(!ctx||muted)return
  cues[name].forEach((hz,i)=>{
    const o=ctx.createOscillator(),gain=ctx.createGain()
    const at=ctx.currentTime+i*(name==='tap'?.035:.068)
    o.type=hz<180?'triangle':'sine';o.frequency.value=hz
    gain.gain.setValueAtTime(.001,at)
    gain.gain.exponentialRampToValueAtTime(hz<180?.6:.124,at+.009)
    gain.gain.exponentialRampToValueAtTime(.001,at+(name==='tap'?.09:.33))
    o.connect(gain).connect(master);o.start(at);o.stop(at+.4)
  })
}
