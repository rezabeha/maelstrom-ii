// "Photon" • one glyph per 4 x 4 array of 8 x 8 pixel cells.
// These outlines occupy a 24 x 26 drawing grid. The remaining columns and
// rows in the 32 x 32 sprite hold the italic overhang, bevel and shadow.
const ScrollText=(()=>{
 const outlines={
 A:'M0 26V6L6 0H18L24 6V26H17V17H7V26Z M7 6V12H17V6Z',
 B:'M0 0H20L24 4V10L21 13 24 16V22L20 26H0Z M7 5V10H17V5Z M7 15V21H17V15Z',
 C:'M6 0H24V6H8L7 7V19L8 20H24V26H6L0 20V6Z',
 D:'M0 0H18L24 6V20L18 26H0Z M7 6V20H15L17 18V8L15 6Z',
 E:'M0 0H24V6H7V10H20V16H7V20H24V26H0Z',
 F:'M0 0H24V6H7V11H20V17H7V26H0Z',
 G:'M6 0H24V6H8L7 7V19L8 20H17V16H12V11H24V26H6L0 20V6Z',
 H:'M0 0H7V10H17V0H24V26H17V16H7V26H0Z',
 I:'M2 0H22V6H16V20H22V26H2V20H8V6H2Z',
 J:'M3 0H24V20L18 26H5L0 21V15H7V19L8 20H16L17 19V6H3Z',
 K:'M0 0H7V10H11L17 0H25L16 13 25 26H16L10 16H7V26H0Z',
 L:'M0 0H7V20H24V26H0Z',
 M:'M0 0H7L12 8 17 0H24V26H17V11L12 19 7 11V26H0Z',
 N:'M0 0H7L17 14V0H24V26H17L7 12V26H0Z',
 O:'M6 0H18L24 6V20L18 26H6L0 20V6Z M7 7V19L8 20H16L17 19V7L16 6H8Z',
 P:'M0 0H19L24 5V13L19 18H7V26H0Z M7 6V12H17V6Z',
 Q:'M6 0H18L24 6V19L22 21 25 26H6L0 20V6Z M7 7V19L8 20H14L11 15H17V7L16 6H8Z',
 R:'M0 0H19L24 5V12L19 17 25 26H17L11 17H7V26H0Z M7 6V12H17V6Z',
 S:'M5 0H24V6H7V10H19L24 15V21L19 26H0V20H17V16H5L0 11V5Z',
 T:'M0 0H24V6H16V26H8V6H0Z',
 U:'M0 0H7V19L8 20H16L17 19V0H24V20L18 26H6L0 20Z',
 V:'M0 0H7V14L12 20 17 14V0H24V16L15 26H9L0 16Z',
 W:'M0 0H7V15L12 8 17 15V0H24V26H17L12 19 7 26H0Z',
 X:'M0 0H8L12 8 17 0H25L17 13 25 26H17L12 18 8 26H0L8 13Z',
 Y:'M0 0H7V6L12 12 17 6V0H24V9L16 17V26H8V17L0 9Z',
 Z:'M0 0H24V6L10 20H24V26H0V20L14 6H0Z',
 0:'M6 0H18L24 6V20L18 26H6L0 20V6Z M7 6V16L17 6Z M17 20V10L7 20Z',
 1:'M10 0H16V20H23V26H2V20H9V8L2 11V5Z',
 2:'M0 0H19L24 5V12L19 17H7V20H24V26H0V15L5 11H17V6H0Z',
 3:'M0 0H19L24 5V10L21 13 24 16V21L19 26H0V20H17V16H8V10H17V6H0Z',
 4:'M0 0H7V12H15V5H22V12H25V18H22V26H15V18H0Z',
 5:'M0 0H24V6H7V10H19L24 15V21L19 26H0V20H17V16H0Z',
 6:'M5 0H24V6H7V10H20L24 14V22L20 26H5L0 21V5Z M7 15V21H17V15Z',
 7:'M0 0H24V6L12 26H4L16 6H0Z',
 8:'M5 0H19L24 5V10L21 13 24 16V21L19 26H5L0 21V16L3 13 0 10V5Z M7 5V10H17V5Z M7 16V21H17V16Z',
 9:'M5 0H19L24 5V21L19 26H0V20H17V16H5L0 11V5Z M7 5V11H17V5Z',
 '.':'M2 19H9V26H2Z',
 ',':'M2 19H9V26L5 30H1L4 26H2Z',
 ':':'M2 4H9V11H2Z M2 17H9V24H2Z',
 "'":'M2 0H9V7L5 11H1L4 7H2Z',
 '!':'M1 0H10L9 17H2Z M2 20H9V26H2Z',
 '?':'M0 5L5 0H19L24 5V12L19 17H14V18H7V14L10 11H17V6H7V9H0Z M7 20H14V26H7Z',
 '-':'M2 10H20V16H2Z',
 '*':'M12 0 16 9 25 13 16 17 12 26 8 17 0 13 8 9Z M11 10H14V16H11Z',
 '+':'M9 2H15V10H23V16H15V24H9V16H1V10H9Z'
 };
 const passages=[
  "MAELSTROM II   *   10 X 10 X 10   *   WE FOUND THE OTHER 900 CUBES HIDING BEHIND THE FIRST 100.   *   NOW WHERE DID WE PUT THE Z BUFFER?",
  "NINE LETTERS. EIGHT SPRITES.   *   WAIT FOR THE RASTER... NOW!   *   HELLO TO THE NIGHT SHIFT AND EVERYONE STILL WAITING FOR THE BLITTER.",
  "234 CHROME BOBS ON A SINGLE THREAD.   *   SECOND ORBIT - 128 BPM   *   GREETINGS TO THE SID, PAULA AND GRAVIS ULTRASOUND CREWS.",
  "ONE THOUSAND LITTLE WORLDS.   *   THE OLD TV ONLY HAD ONE GOOD SPEAKER. WE HAD TO SIT SIDEWAYS TO HEAR THE OTHER CHANNEL.",
  "THE 1541 IS CLICKING AGAIN.   *   SIDE A HAS THE INTRO. SIDE B HAS THE REST.   *   MOM, PLEASE DON'T PICK UP THE PHONE!",
  "WE LEFT A DISK IN A DRAWER IN 1993.   *   THIRTY THREE YEARS LATER, IT STILL BOOTS.   *   SEE YOU ON THE OTHER SIDE."
 ];
 const atlas={};
 for(const [key,cmd] of Object.entries(outlines)){
    const c=document.createElement('canvas');c.width=c.height=32;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.setTransform(1,0,-.15,1,5,1);g.fill(new Path2D(cmd),'evenodd');
    const px=g.getImageData(0,0,32,32).data;
    const mask=Uint8Array.from({length:1024},(_,i)=>px[4*i+3]>=110);
    const cells=new Uint8Array(1024);
    for(let i=0;i<1024;i++){
       if(mask[i]){
         if(!mask[i-32])cells[i]=5;
         else if(!mask[i+32])cells[i]=2;
         else if(!mask[i-1])cells[i]=4;
         else if(!mask[i+1])cells[i]=2;
         else cells[i]=3;
       } else if((i&31)<30&&(mask[i-63]||mask[i-95]||mask[i-94]||mask[i-31]))cells[i]=1;
    }
    // Preserve the C64's tile order in the charset, including 16 character cells per glyph.
    const tiles=new Uint8Array(1024);
    for(let t=0;t<16;t++)for(let y=0;y<8;y++)for(let x=0;x<8;x++)tiles[t*64+y*8+x]=cells[(t>>2)*256+(t&3)*8+y*32+x];
    atlas[key]={tiles,skip:".,:'!".includes(key)?16:key==='I'?29:31};
 }
 const paper=[
   ['fffdee','fff7a3','ffde5a','ffb72d','ff8042','ff5187','fc72bd'],
   ['fff8fb','fff3b1','ffbf88','ff7195','fe438c','dc35ac','f89ded'],
   ['ffefff','f4ceff','f0a1ff','df69ff','a83ef8','7855ff','c5acff'],
   ['ffffff','c7faff','85e1ff','54beff','489aff','5c6dfc','b995ff'],
   ['f4ffff','c6ffff','54ffff','3cebdb','00bfc4','349ff1','a5edff']
 ].map(set=>set.map(s=>s.match(/../g).map(h=>parseInt(h,16))));
 const blend=(a,b,k)=>a+(b-a)*k;
 const pack=([r,g,b],br=1)=> (255<<24)|(Math.min(255,b*br)<<16)|(Math.min(255,g*br)<<8)|Math.min(255,r*br);
 const pal=[];
 for(let i=0;i<256;i++){
   const z=(1-Math.cos(i*Math.PI/128))*2,lo=Math.min(3,Math.floor(z));
   const colors=paper[lo].map((rgb,j)=>rgb.map((v,k)=>blend(v,paper[lo+1][j][k],z-lo)));
   const steps=[0,3,9,13,15,21,26],ramp=[];
   for(let row=0;row<32;row++){
     let a=0;
     while(a<5&&row>steps[a+1])a++;
     const rgb=colors[a].map((v,k)=>blend(v,colors[a+1][k],Math.min(1,(row-steps[a])/(steps[a+1]-steps[a]))));
     ramp.push([0,0xff542045,pack(rgb,.62),pack(rgb),pack(rgb.map(v=>v*.84+61)),pack([255,253,241])]);
   }
   pal.push(ramp);
 }
 let length=0;
 const cue=[];
 const line=passages.flatMap(passage=>{
   cue.push(length);
   return [...('*  '+passage+'   ')].map(ch=>{
   const glyph=atlas[ch],start=length;
   length+=glyph?glyph.skip:17;
   return {start,glyph,ch};
   });
 });
 cue.push(length);
 const c=document.getElementById('scroll'),p=c.getContext('2d',{alpha:true});
 let img,data;
 function size(aspect){
   c.height=46;
   c.width=Math.max(16,Math.ceil((aspect||c.clientWidth/c.clientHeight)*c.height));
   img=p.createImageData(c.width,c.height);
   data=new Uint32Array(img.data.buffer);
 }
 function draw(clock){
   data.fill(0);
   const segment=Math.floor(clock/30)%passages.length;
   const left=blend(cue[segment],cue[segment+1],clock%30/30);
   let piece=line.findIndex(({start})=>start>=left-33);
   let pass=0;
   if(piece<0){piece=0;pass=length}
   const width=c.width;
   for(;;){
      const {glyph,start,ch}=line[piece];
      const x0=Math.round(start-left+pass);
      if(x0>=width)break;
      if(glyph){
        const y0=Math.round(8+Math.sin(x0*.014+clock*3.6)*3.3+Math.sin(x0*.024-clock*1.9)*1.45);
        const colors=pal[(Math.floor(x0*.193+clock*17))&255];
        for(let block=0;block<16;block++){
           const xx=x0+(block&3)*8,yy=(block>>2)*8;
           for(let y=0;y<8;y++){
              let idx=(y0+yy+y)*width+xx;
              const offset=64*block+8*y;
              for(let x=Math.max(0,-xx);x<8&&x+xx<width;x++){
                 const pixel=glyph.tiles[offset+x];
                 if(pixel)data[idx+x]=colors[yy+y][pixel];
              }
           }
        }
      }
      if(++piece>=line.length){piece=0;pass+=length}
   }
   p.putImageData(img,0,0);
 }
 return {size,draw};
})();
