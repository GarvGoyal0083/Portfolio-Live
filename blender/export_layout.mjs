// Writes the road, stops, letters and camera path of the website into layout.json: node export_layout.mjs layout.json
import fs from 'fs';
const R=new URL('../src/city/',import.meta.url).href; const im=f=>import(R+f);
const {getRoadPoint,getStopFrame,ROAD_LENGTH,isInsideLoop,distanceToRoad}=await im('road.js');
const {STOPS,getStop,isBehindText,getShot}=await im('stops.js'); const {makeCity}=await im('layout.js'); const {LETTERS,WORD_WIDTH,CAP_HEIGHT}=await im('letterShapes.js');
const v=p=>[p.x,p.y,p.z];
const road=[];for(let i=0;i<=1200;i++){const q=getRoadPoint(i/1200);road.push([...v(q.position),...v(q.outside)])}
const stops={};for(const s of STOPS){const f=getStopFrame(s.progress);stops[s.id]={progress:s.progress,clear:s.clear,desktop:s.desktop,phone:s.phone,position:v(f.position),forward:v(f.forward),outside:v(f.outside),angle:f.angle}}
const c=makeCity();
// where the camera flies between the start and the change to the simple city (see bake.py)
const path=[];for(const phone of [false,true])for(let p=0;p<=.56;p+=.0125){const k={};getShot(p,phone,k);const f=getStopFrame(p);path.push([p,phone?1:0,f.position.x+f.outside.x*k.distance+f.forward.x*k.sideways,k.height,f.position.z+f.outside.z*k.distance+f.forward.z*k.sideways])}
fs.writeFileSync(process.argv[2],JSON.stringify({road,ROAD_LENGTH,stops,path,inner:c.inner,lamps:c.lamps,LETTERS,WORD_WIDTH,CAP_HEIGHT}));
console.log('saved');
