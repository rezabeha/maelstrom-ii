'use strict';
// Run in a disposable working directory. Use the release's own modules so
// changes to the choreography, typography or shaders appear in both outputs.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createCanvas, Path2D} = require('@napi-rs/canvas');
const source = path.resolve(__dirname, '../dist');
const scroll = createCanvas(2, 2);
const document = {
  createElement: () => createCanvas(1, 1),
  getElementById: () => scroll
};
const code = ['sprites','charset','vectors','gl']
  .map(name => fs.readFileSync(path.join(source,name+'.js'),'utf8')).join('\n');
const {Chrome,Stage,Studio,ScrollText} = vm.runInNewContext(
  code+'\n;({Chrome,Stage,Studio,ScrollText})', {document,Path2D}
);
const W=1280, H=720, bar=74, fps=60, aspect=W/(H-bar);
const sample=process.argv.includes('--sample');
const frames=sample?fps:30*fps;
ScrollText.size(W/bar);
const base=Stage.baseline(aspect)*.5;
const names=['image','cube','ball','chrome','flare','crawl'];
fs.writeFileSync('vs.glsl',Studio.vs);
for(const name of names)fs.writeFileSync(name+'.glsl',Studio.shaders[name]);
const meta={
  names,quad:Studio.quadVerts,cube:Studio.faceVerts,
  planes:[0,1,2].map(s=>Array.from(Studio.background(s,aspect))),
  bar,W,H,sw:scroll.width,sh:scroll.height,frames,
  camera:[-base,base].map(x=>Array.from(Stage.camera(aspect,x))),
  crawl:Array.from(Studio.panel(aspect,1,0,0))
};
fs.writeFileSync('scene.json',JSON.stringify(meta));
Chrome.atlases().forEach((page,i)=>fs.writeFileSync('map'+i+'.png',page.toBuffer('image/png')));
const file=fs.openSync('takes.bin','w');
function write(a){
  const data=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  for(let n=0;n<data.length;)n+=fs.writeSync(file,data,n,data.length-n);
}
for(const [scene,name] of ['orbit','vesper','dusk'].entries()){
  fs.copyFileSync(path.join(source,'art',name+'.png'),'sky'+scene+'.png');
  for(let j=0;j<frames;j++){
    const t=j/fps+(sample?[3,8,1][scene]:0);
    ScrollText.draw(scene*30+t);
    const {count,nSky,nG,objects,glints}=Stage.arrange(scene,t,aspect);
    if(count!==[1000,9,234][scene])throw Error('Scene object count changed');
    const exposure=.36+.64*Math.min(1,(30-t)*3.1,t*3.1);
    write(new Float32Array([scene,count,nSky,nG,exposure]));
    write(objects.subarray(0,count*16));
    write(glints.subarray(0,nG*16));
    write(scroll.data());
  }
}
fs.closeSync(file);
