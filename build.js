import { build } from 'vite'
import { readFile,writeFile } from 'node:fs/promises'
const {output}=await build({base:'./',build:{assetsInlineLimit:10000000,write:false,chunkSizeWarningLimit:10000}})
const js=output.find(o=>o.type==='chunk').code
const css=output.find(o=>o.fileName.endsWith('.css')).source
const page=(await readFile('index.html','utf8'))
  .replace('<link rel="stylesheet" href="./src/style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./src/main.js"></script>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
const notices=await Promise.all(['three','@fontsource/anton','@fontsource/barlow'].map(dep=>readFile('node_modules/'+dep+'/LICENSE','utf8')))
await writeFile('Powder Rush.html',page+'<!--'+notices.join('\n')+'-->')
