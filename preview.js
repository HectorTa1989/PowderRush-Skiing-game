import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
await mkdir('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const errors=[]
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1000))})
await page.addInitScript(()=>{
  let callback,time=0
  window.requestAnimationFrame=fn=>{callback=fn}
  window.advance=(frames=1)=>{for(let n=0;n<frames;n++)callback(time+=80)}
})
await page.goto(pathToFileURL('Powder Rush.html').href)
const advance=n=>page.evaluate(n=>window.advance(n),n)
const shot=async name=>{await page.waitForTimeout(150);await page.screenshot({path:'qa/'+name+'.jpg',quality:90})}
const click=sel=>page.locator(sel).dispatchEvent('click')
await advance(1)
await shot('menu')
await click('#help')
await click('#close')
assert.equal(await page.locator('#panel').isVisible(),false)
await click('#locker')
for(let i=0;i<3;i++){
  await click('#riders button:nth-child('+(i+1)+')')
  await advance(4)
  await shot('model'+i)
}
await click('#close')
await page.setViewportSize({width:390,height:844})
await shot('mobile')
await page.setViewportSize({width:1200,height:720})
for(let i=0;i<3;i++){
  await click('.course:nth-child('+(i+1)+')')
  await click('#locker')
  await click('#riders button:nth-child('+(i+1)+')')
  await click('#content .primary')
  await click('#play')
  await advance(2)
  await shot('run'+i)
  if(i===0){
    await advance(23)
    await shot('ramp')
    await advance(10)
    await page.keyboard.down('ArrowLeft')
    await page.keyboard.down('Shift')
    await advance(11)
    await shot('air')
    await page.keyboard.up('ArrowLeft');await page.keyboard.up('Shift');await advance(15);await shot('land')
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('h2').textContent(),'Paused')
  await click('#content button:first-of-type')
  await advance(3)
  await page.keyboard.press('r')
  await advance(2)
  assert.equal(await page.locator('#points').textContent(),'0')
  await click('#stop')
  console.log('Rider, course, pause, resume and restart OK:',i)
  await click('#content button:last-child')
}
if(process.argv.includes('--finish')){
  await page.setViewportSize({width:480,height:270})
  await click('#play')
  for(let i=0;i<3;i++){
    await page.keyboard.down('ArrowUp')
    for(let j=0;j<80&&!await page.locator('#panel').isVisible();j++)await advance(20)
    await page.keyboard.up('ArrowUp')
    assert.equal(await page.locator('h2').textContent(),'Run complete')
    console.log(await page.locator('#panel').innerText())
    if(i<2)await click('#content button:nth-of-type(2)')
  }
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
