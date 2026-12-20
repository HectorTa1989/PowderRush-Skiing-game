// Deterministic capture from the playable build, rendered at 30 frames per second.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const encoder=spawn('ffmpeg',['-loglevel','error','-n','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','Powder Rush preview.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
try{
  const page=await browser.newPage({viewport:{width:1152,height:648}})
  await page.addInitScript(()=>{
    let callback,time=0
    window.requestAnimationFrame=fn=>{callback=fn}
    window.tick=()=>callback(time+=1000/30)
  })
  await page.goto(pathToFileURL('Powder Rush.html').href)
  const click=sel=>page.locator(sel).dispatchEvent('click')
  async function frame(){
    await page.evaluate(()=>window.tick())
    if(!encoder.stdin.write(await page.screenshot({type:'jpeg',quality:94})))await once(encoder.stdin,'drain')
  }
  for(let i=0;i<30;i++)await frame()
  for(let i=0;i<3;i++){
    await click('.course:nth-child('+(i+1)+')')
    await click('#locker')
    await click('#riders button:nth-child('+(i+1)+')')
    await click('#content .primary')
    await click('#play')
    const trick=[['ArrowRight','Shift'],['ArrowDown','Shift'],['ArrowLeft','ArrowUp']][i]
    const lip=[80,75,71][i]
    for(let j=0;j<[190,140,134][i];j++){
      if(j===12)await page.keyboard.down('ArrowLeft')
      if(j===19){await page.keyboard.up('ArrowLeft');await page.keyboard.down('ArrowRight')}
      if(j===26)await page.keyboard.up('ArrowRight')
      if(j===lip)for(const key of trick)await page.keyboard.down(key)
      if(j===lip+27)for(const key of trick)await page.keyboard.up(key)
      if(i===0&&j===130)await page.keyboard.down('ArrowRight')
      if(i===0&&j===138)await page.keyboard.up('ArrowRight')
      await frame()
    }
    console.log('Captured course',i)
    await click('#stop')
    await click('#content button:last-child')
  }
}finally{
  encoder.stdin.end()
  await browser.close()
}
