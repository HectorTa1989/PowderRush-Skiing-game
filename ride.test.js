import {test} from 'node:test'
import assert from 'node:assert/strict'
import {courses,createCourse,newRun,stepRun} from './src/ride.js'

function rideUntil(run,goal,input=()=>({})){
  for(let i=0;i<120*240;i++){
    if(goal(run))return
    stepRun(run,input(run),1/120)
    assert.ok(Number.isFinite(run.score+run.x+run.alt+run.speed))
    assert.ok(run.alt>=0)
  }
  assert.fail('Run did not reach the requested location')
}
for(let i=0;i<3;i++){
  test(courses[i].name+' can be finished with aerial tricks',()=>{
    const run=newRun(createCourse(i))
    rideUntil(run,s=>s.done,s=>s.air?{up:true,grab:true}:{})
    assert.ok(run.landed>=2&&run.rings>=2)
    assert.equal(run.d,courses[i].length)
    const score=run.score
    stepRun(run,{jump:true},1/120)
    assert.equal(run.score,score)
  })
}
test('Combo increases after ring and trick, resets on a crash',()=>{
  const s=newRun(createCourse(0))
  rideUntil(s,r=>r.d>101,r=>r.air?{grab:true}:{})
  assert.equal(s.chain,2)
  rideUntil(s,r=>r.crash>0,()=>({left:true}))
  assert.equal(s.chain,0)
})
test('Jump lands and holding the key does not auto-repeat',()=>{
  const s=newRun(createCourse(0))
  stepRun(s,{jump:true},1/120)
  assert.ok(s.air)
  rideUntil(s,r=>r.time>=1.3,()=>({jump:true}))
  assert.equal(s.air,0)
})
test('Grind locks the board to the rail and awards points at the exit',()=>{
  const c=createCourse(0),s=newRun(c)
  const rail=c.features.find(f=>f.type==='rail')
  s.d=rail.d-1;s.x=rail.x+.6
  rideUntil(s,r=>r.rail)
  assert.equal(s.x,rail.x)
  rideUntil(s,r=>r.grinds)
  assert.ok(s.score>400&&s.air)
  assert.equal(s.rail,null)
})
