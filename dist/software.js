// A Canvas 2D fallback for machines where hardware acceleration is disabled.
// It consumes exactly the same positions, local axes and eye offsets as WebGL.
const Software=(()=>{
 const {abs,max,min,round,sqrt}=Math,D=Stage.D;
 const rgb=(r,g,b)=>'rgb('+round(255*r)+','+round(255*g)+','+round(255*b)+')';
 function build(canvas){
   const out=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
   const temp=document.createElement('canvas'),aux=temp.getContext('2d',{alpha:false,willReadFrequently:true});
   const chromeBalls=Array.from({length:72},(_,k)=>{
     const c=document.createElement('canvas');c.width=c.height=84;
     const p=c.getContext('2d');
     const g=p.createLinearGradient(34,1,48,83);
     for(const [i,l] of [[0,89],[.08,56],[.28,83],[.46,31],[.5,14],[.53,90],[.62,60],[.86,32],[1,80]])g.addColorStop(i,'hsl('+k*5+',100%,'+l+'%)');
     p.beginPath();p.arc(42,42,41,0,Math.PI*2);p.clip();
     p.fillStyle=g;p.fillRect(0,0,84,84);
     const r=p.createRadialGradient(27,22,0,42,42,42);
     for(const [i,v] of [[0,'#ffffff'],[.3,'#ffffff40'],[.65,'#11003203'],[.91,'#0b00377a'],[1,'#eeffff']])r.addColorStop(i,v);
     p.fillStyle=r;p.fillRect(0,0,84,84);
     p.fillStyle='#fff';p.beginPath();p.ellipse(25,21,10,5,-.53,0,Math.PI*2);p.fill();
     return c;
   });
   const corner=Array.from({length:8},(_,k)=>[k&1?1:-1,k&2?1:-1,k&4?1:-1]);
   const faces=[[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]];
   function begin(){out.fillStyle='#010313';out.fillRect(0,0,canvas.width,canvas.height)}
   function eye(f,photo,view,rect,anaglyph,exposure){
     const {scene,A,objects:a,count,glints:b,nSky,nG}=f;
     const {x:left,width:W,height:H}=rect;
     const e=-view[8]*A*.5;
     const g=anaglyph===2?aux:out;
     if(g===aux&&(temp.width!==W||temp.height!==H)){temp.width=W;temp.height=H}
     const X=(x,z)=>W*.5+H*(D*x-e*z)/(D-z);
     const Y=(y,z)=>H*.5-H*D*y/(D-z);
     g.save();g.translate(left,0);g.beginPath();g.rect(0,0,W,H);g.clip();
     const bg=Studio.background(scene,A),scale=H*D/(D-bg[2]);
     if(photo&&photo.naturalWidth){
       g.drawImage(photo,X(bg[0],bg[2])-bg[4]*scale,H*.5-bg[9]*scale,2*bg[4]*scale,2*bg[9]*scale);
     }else{g.fillStyle='#070722';g.fillRect(0,0,W,H)}
     function flares(from,to){
       for(let i=from*16;i<to*16;i+=16){
         const x=X(b[i],b[i+2]),y=Y(b[i+1],b[i+2]),size=H*b[i+9]*D/(D-b[i+2]);
         g.globalAlpha=min(1,b[i+15]+b[i+7]*.27);
         if(b[i+3]===0)Chrome.flare(g,x,y,size*.83);
         else{
           g.fillStyle=b[i+7]<b[i+11]?'#b1fdff':'#fef3df';
           g.fillRect(x,y,max(1,size*(b[i+3]===2?2:.59)),max(1,size*.46));
         }
       }
       g.globalAlpha=1;
     }
     flares(0,nSky);
     if(scene===0){
       const order=Array.from({length:count},(_,i)=>16*i).sort((i,j)=>a[i+2]-a[j+2]);
       for(const i of order){
          const x=a[i],y=a[i+1],z=a[i+2];
          const points=corner.map(([u,v,w])=>{
            const depth=z+u*a[i+6]+v*a[i+10]+w*a[i+14];
            return [X(x+u*a[i+4]+v*a[i+8]+w*a[i+12],depth),Y(y+u*a[i+5]+v*a[i+9]+w*a[i+13],depth)];
          });
          const inv=1/Math.hypot(a[i+4],a[i+5],a[i+6]);
          for(let axis=0;axis<3;axis++){
            const k=i+4*(axis+1);
            const sign=((e-x)*a[k]-y*a[k+1]+(D-z)*a[k+2])>0?1:-1;
            const f0=faces[axis*2+(sign>0?1:0)];
            const dot=sign*inv*(-.46*a[k]+.72*a[k+1]+.58*a[k+2]);
            const l=max(0,dot),v=.36+.61*l+.17*abs(a[k+2]*inv),fog=.73+.88*z,shine=.04+.19*l*l+.41*l**16;
            const R=(a[i+7]*v+shine)*fog,G=(a[i+11]*v+shine)*fog,B=(a[i+15]*v+shine+.094)*fog+.031;
            g.fillStyle=rgb(R,G,B);g.strokeStyle=rgb(.24+.77*R,.29+.77*G,.47+.6*B);
            g.lineWidth=max(.52,H/inv*.148);
            g.beginPath();
            for(const j of f0)g.lineTo(...points[j]);
            g.closePath();g.fill();g.stroke();
          }
       }
     }else for(let i=0;i<count*16;i+=16){
       const z=a[i+2],x=X(a[i],z),y=Y(a[i+1],z),s=H*D/(D-z);
       if(scene===2){
         const r=s*a[i+4],R=a[i+7],G=a[i+11],B=a[i+15];
         const hue=round(Math.atan2(sqrt(3)*(G-B),2*R-G-B)*36/Math.PI);
         g.drawImage(chromeBalls[(hue+72)%72],x-r,y-r,r*2,r*2);
       }else{
         const l=Chrome.letters[a[i+3]];
         if(anaglyph!==2&&!left)Chrome.ink(l,f.t,a[i+7],a[i+11],a[i+15]);
         g.save();g.translate(x,y);g.transform(a[i+4]*s/112,-a[i+5]*s/112,-a[i+8]*s/97,a[i+9]*s/97,0,0);
         for(const src of [l.strokeLayer,l.faceLayer,l.shading])g.drawImage(src,-112,-97,l.w,194);
         g.restore();
       }
     }
     flares(nSky,nG);
     if(exposure<1){g.fillStyle='rgba(4,3,17,'+(1-exposure)+')';g.fillRect(0,0,W,H)}
     g.restore();
     if(anaglyph===2){
       const left=out.getImageData(0,0,W,H),right=aux.getImageData(0,0,W,H),l=left.data,r=right.data;
       for(let i=0;i<l.length;i+=4){
         const y=.299*r[i]+.587*r[i+1]+.114*r[i+2];
         l[i]=.299*l[i]+.587*l[i+1]+.114*l[i+2];l[i+1]=.78*y+.22*r[i+1];l[i+2]=.7*y+.3*r[i+2];
       }
       out.putImageData(left,0,0);
     }
   }
   return {eye,begin};
 }
 return {build};
})();
