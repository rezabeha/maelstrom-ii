// Each letter is a separate sprite. The outlines are in 100-unit cap-height space.
const Chrome=(()=>{
 const {sin,cos,PI,max,min,floor,abs}=Math;
 const raw=[
 [129,'M-8 -17 L39 -4 64 43 88 0 126 0 126 100 94 106 94 46 64 91 34 40 34 112 -2 136 3 1Z'],
 [105,'M0 100 30 0 75 0 106 100 72 100 68 81 36 81 31 100Z M41 59 63 59 52 21Z'],
 [90,'M1 0H91L84 24H33V38H80L75 60H33V76H91L84 100H1Z'],
 [77,'M1 0H34V74H81L75 100H1Z'],
 [96,'M19 0H98L91 24H34V38H76L94 52V83L76 100H-2L5 75H62V61H19L1 46V17Z'],
 [94,'M3 0H99L92 26H62V100H29V26H-3Z'],
 [98,'M1 0H75L94 16V47L78 62 103 100H66L46 66H33V100H1Z M33 23V44H62V23Z'],
 [102,'M19 0H82L100 18V82L82 100H19L1 82V18Z M36 25 33 29V71L37 75H64L68 71V29L64 25Z'],
 [129,'M0 0H39L63 43 91 -4 136 -17 126 2 132 133 95 112 94 40 63 91 32 46 32 106 0 100Z']
 ];
 const reflect=[
 [-.50,'#470494'],[-.25,'#da92ff'],[-.14,'#786cf5'],[-.035,'#bffbff'],
 [.006,'#fbffff'],[.07,'#dafdff'],[.14,'#8eedff'],[.27,'#539fff'],[.38,'#2857d3'],
 [.45,'#121967'],[.473,'#080c51'],[.49,'#4545a5'],[.5,'#ffe8ff'],[.523,'#ffffff'],
 [.551,'#ffecdb'],[.60,'#ffb2ea'],[.69,'#ff67ce'],[.79,'#d01bae'],
 [.865,'#770886'],[.925,'#5d138f'],[.975,'#ba64fe'],[1.02,'#ffedff'],
 [1.10,'#7760ff'],[1.24,'#3b298c'],[1.42,'#fc4dcb'],[1.7,'#fff']
 ];
 const alternateColors=['#6c1064','#eee498','#75dfff','#bcffff','#ffffff','#f0ffff','#8affec','#28c7de','#086aa4','#013459','#0f0a58','#2c3c7e','#fff1cf','#ffffff','#fff8d7','#ffe984','#ffa841','#f5495a','#9c1762','#681171','#fd67ad','#fff7ef','#fd67ab','#531a92','#f775dd','#ffffff'];
 const interpolate=(s,t,f)=>{
   if(s.length<7)return s;
   let a=parseInt(s.slice(1),16),b=parseInt(t.slice(1),16);
   return 'rgb('+[16,8,0].map(k=>Math.round((a>>k&255)*(1-f)+(b>>k&255)*f)).join(',')+')';
 };
 const buffer=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const quality=2, left=39, up=33, em=194;
 function model([advance,outline],index){
    const w=(advance+85)*quality,h=em*quality;
    const strokeLayer=buffer(w,h),faceLayer=buffer(w,h),shading=buffer(w,h);
    const s=strokeLayer.getContext('2d'),c=faceLayer.getContext('2d',{willReadFrequently:true});
    const path=new Path2D(outline);
    const position=ctx=>ctx.setTransform(quality,0,-.205*quality,quality,(left+11)*quality,up*quality);
    position(s);position(c);s.lineJoin='round';
    function stroke(width,color,dx=0,dy=0){
      s.save();s.translate(dx,dy);s.strokeStyle=color;s.lineWidth=width;s.stroke(path);
      s.fillStyle=color;s.fill(path,'evenodd');s.restore();
    }
    // Layered dark chrome extrusion, a cobalt pinstripe and a silver lip.
    stroke(12.4,'#100934',2,9.8);
    stroke(10,'#8728dc',2,9);
    stroke(9.2,'#180951',2,8);
    stroke(8,'#3e1379',1.6,6.6);
    stroke(9.3,'#070b37',.5,1);
    const edge=s.createLinearGradient(0,-8,5,120);
    [[0,'#6d66eb'],[.07,'#c3faff'],[.19,'white'],[.4,'#69baff'],[.5,'#ba90fc'],[.53,'white'],[.79,'#ff89d2'],[1,'#7473ff']].forEach(([a,b])=>edge.addColorStop(a,b));
    stroke(5.3,edge);stroke(2.1,'#272476');
    // Compute a chamfer distance field to carve the beveled edges once.
    c.fill(path,'evenodd');
    const bitmap=c.getImageData(0,0,w,h),data=bitmap.data;
    const d=new Float32Array(w*h);
    for(let k=0;k<d.length;k++)d[k]=data[k*4+3]>127?1000:0;
    for(let k=w+1;k<d.length-w-1;k++)if(d[k]) d[k]=min(d[k],d[k-1]+1,d[k-w]+1,d[k-w-1]+1.414,d[k-w+1]+1.414);
    for(let k=d.length-w-2;k>w;k--)if(d[k]) d[k]=min(d[k],d[k+1]+1,d[k+w]+1,d[k+w+1]+1.414,d[k+w-1]+1.414);
    for(let k=0;k<d.length;k++){
      const j=k*4,r=d[k]/quality;
      if(r>6.8||!r){data[j+3]=0;continue}
      const u=d[k+3]-d[k-3],v=d[k+3*w]-d[k-3*w],light=(u*.54+v*.842)/max(1,Math.hypot(u,v));
      const b=(floor(k/w)/quality-up)*.105+index*.26;
      let shade;
      if(r<1.1)shade=.74+light*.24;
      else if(r<5.5)shade=.84*light+.16*sin(b)+.14*sin(b*2.3+.8);
      else if(r<6.25)shade=-.43*light;
      else shade=.14;
      data[j]=shade>0?239:13;data[j+1]=shade>0?253:4;data[j+2]=shade>0?255:76;
      data[j+3]=min(255,abs(shade)*250);
    }
    shading.getContext('2d').putImageData(bitmap,0,0);
    return {advance,strokeLayer,faceLayer,shading,path,c,w:w/quality};
 }
 const letters=raw.map(model);
 let width=0;
 for(const a of letters){a.x=width;width+=a.advance+10}
 width-=10;
 const shines=[[0,0,-14],[2,90,0],[3,74,76],[6,70,1],[8,131,-13],[1,57,6],[7,16,3],[4,54,54],[5,4,4],[8,96,105],[0,19,109]];
 function flare(ctx,x,y,r,hue='#a9eeff'){
    if(r<.3)return;
    ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
    let spark=ctx.createRadialGradient(0,0,0,0,0,r);
    spark.addColorStop(0,'#fffffff0');spark.addColorStop(.18,hue+'7c');spark.addColorStop(.54,hue+'20');spark.addColorStop(1,hue+'00');
    ctx.fillStyle=spark;ctx.fillRect(-r,-r,r*2,r*2);
    ctx.fillStyle='#eaffff';ctx.beginPath();
    for(let i=0;i<16;i++){
       const rad=i%2?r*.076:(i%4?r*.42:r*(i%8?1.1:1.55));
       ctx.lineTo(cos(i*PI/8)*rad,sin(i*PI/8)*rad);
    }
    ctx.closePath();ctx.fill();ctx.restore();
 }
 // The immutable pages are shared by both eyes. One holds the outline and
 // extrusion. The other encodes face coverage, bright chamfer and dark chamfer.
 const tile=448, height=em*quality;
 function atlases(){
    const base=buffer(tile*3,height*3),light=buffer(tile*3,height*3),ramp=buffer(512,2);
    const bg=base.getContext('2d'),lg=light.getContext('2d');
    letters.forEach((a,i)=>{
       const x=(i%3)*tile,y=Math.floor(i/3)*height;
       bg.drawImage(a.strokeLayer,x,y);
       const mask=a.c.getImageData(0,0,a.w*quality,height);
       const px=mask.data,shade=a.shading.getContext('2d').getImageData(0,0,a.w*quality,height).data;
       for(let j=0;j<px.length;j+=4){
          px[j]=px[j+3];px[j+1]=shade[j]>150?shade[j+3]:0;
          px[j+2]=shade[j]<150?shade[j+3]:0;px[j+3]=255;
       }
       lg.putImageData(mask,x,y);
    });
    const g=ramp.getContext('2d');
    for(let j=0;j<2;j++){
       const grad=g.createLinearGradient(0,0,512,0);
       reflect.forEach(([at,col],i)=>grad.addColorStop((at+.5)/2.2,j?alternateColors[i]:col));
       g.fillStyle=grad;g.fillRect(0,j,512,1);
    }
    return [base,light,ramp];
 }
 // CPU edition for devices without WebGL.
 function ink(a,clock,phase,blend,beam){
    const c=a.c,grad=c.createLinearGradient(0,-50+phase*100,0,170+phase*100);
    reflect.forEach(([at,col],n)=>grad.addColorStop((at+.50)/2.2,blend ? interpolate(col,alternateColors[n],blend) : col));
    c.clearRect(-80,-up,a.w+130,em);c.fillStyle=grad;c.fill(a.path,'evenodd');
    if(beam>-92&&beam<a.advance+92){
        const g=c.createLinearGradient(beam-37,0,beam+46,15);
        ['#fff0','#fff1','#fffd','#fff1','#fff0'].forEach((s,i)=>g.addColorStop(i/4,s));
        c.fillStyle=g;c.fill(a.path,'evenodd');
    }
 }
 return {letters,width,atlases,ink,flare,shines,left,up,em,tile,height};
})();
