// Saves the detail sheet as a picture: node draw_sheet.mjs <folder with puppeteer-core>
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)); const p=createRequire(path.resolve(process.argv[2],'x.js'))('puppeteer-core');
const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--allow-file-access-from-files']});
const g=await b.newPage(); for(const e of ['pageerror','requestfailed','console'])g.on(e,m=>console.log(e,m.message||m.text?.()||m.url?.())); await g.goto(pathToFileURL(path.join(here,'sheet.html')).href); await g.waitForFunction('window.sheet',{timeout:8000});
const {map,bottom,url}=await g.evaluate(()=>({...sheet,url:document.getElementById('c').toDataURL()}));
fs.writeFileSync(path.join(here,'sheet.png'),Buffer.from(url.split(',')[1],'base64'));fs.writeFileSync(path.join(here,'sheet.json'),JSON.stringify(map));console.log('used height',bottom);await b.close();
