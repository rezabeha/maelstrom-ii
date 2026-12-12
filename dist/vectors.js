'use strict';
// All geometry lives in the same right-handed stage. One unit equals the height
// of the proscenium. The eyes look along -Z and converge at the picture plane.
const Stage=(()=>{
 const {PI,sin,cos,hypot,min,max,abs,floor}=Math,TAU=PI*2,D=1.46;
 const mix=(a,b,w)=>a+(b-a)*w;
 function smooth(a,b,t){t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)}
 function rotation(x,y,z){
   const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
   return [e*c,e*d*b-f*a,e*d*a+f*b, f*c,f*d*b+e*a,f*d*a-e*b, -d,c*b,c*a];
 }
 function apply(m,x,y,z){
   return [m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];
 }
 function mult(a,b){
   return [0,1,2,3,4,5,6,7,8].map(i=>{
     const j=i-i%3,k=i%3;
     return a[j]*b[k]+a[j+1]*b[k+3]+a[j+2]*b[k+6];
   });
 }
 function color(h){
   const channel=n=>max(0,min(1,abs(((h+n+6)%6)-3)-1));
   return [channel(0),channel(4),channel(2)];
 }
 // Instance format: center and a parameter, then three basis vectors
 // with RGB (or three chrome lookup controls) in the spare components.
 const objects=new Float32Array(16*1000),glints=new Float32Array(16*600);
 const still=rotation(0,0,0);
 function instance(out,i,x,y,z,p,m,sx,sy,sz,red,green,blue){
   let k=i*16;
   out[k++]=x;out[k++]=y;out[k++]=z;out[k++]=p;
   out[k++]=m[0]*sx;out[k++]=m[3]*sx;out[k++]=m[6]*sx;out[k++]=red;
   out[k++]=m[1]*sy;out[k++]=m[4]*sy;out[k++]=m[7]*sy;out[k++]=green;
   out[k++]=m[2]*sz;out[k++]=m[5]*sz;out[k++]=m[8]*sz;out[k]=blue;
 }
 let nG=0;
 function spark(x,y,z,r,p,col,type=0){
   if(r*p<.00008||nG>=600)return;
   instance(glints,nG++,x,y,z,type,still,r*(type===2?3:1.4),r,r,col[0]*p,col[1]*p,col[2]*p);
 }
 const ice=[.56,.92,1],rose=[1,.62,.95],warm=[1,.87,.5],snow=[1,1,1];
 let seed=628;
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const stars=Array.from({length:340},()=>[random(),random(),random(),random()*TAU]);
 const drops=Array.from({length:95},()=>[random(),random(),random(),random()]);
 function sky(scene,A,t){
   const space=scene===0,city=scene===2;
   const count=space?340:115;
   for(let j=0;j<count;j++){
      const [a,b,c,d]=stars[j];
      const phase=sin(t*(.65+c*2.3)+d);
      const z=space?(-1.05+.84*c):(-1.1+.20*c),s=1-z/D;
      let x=space?(a+.0019*t*(1+3*c))%1:a;
      let y=b*(space?1:city?.44:A<.95?.465:.28);
      if(!space&&x>.685&&x<.985&&b<.89)continue;
      const r=.0013+.003*c*c;
      spark((x-.5)*A*s,(.5-y)*s,z,r*s,.38+.30*phase,c>.7?ice:snow,1);
      if(c>.86&&phase>.6)spark((x-.5)*A*s,(.5-y)*s,z,.016*s,(phase-.6)*2.25,c>.94?rose:ice);
   }
   if(!space){
      const horizon=city?.728:.736;
      for(const [a,b,c,d] of drops){
         const z=-.93+.53*b,s=1-z/D;
         const y=horizon+b*(1-horizon),x=city?.12+a*.76:.501+(a-.5)*(.085+.23*b);
         const q=max(0,sin(t*(2+c*4)+d*24+b*5))**5;
         spark((x-.5)*A*s,(.5-y)*s,z,s*(.0017+.0027*b)*(.45+.68*c),q*.82,city?(a>.64?ice:rose):warm,2);
      }
   }
 }
 const cells=Array.from({length:1000},(_,i)=>{
    const u=i%10-4.5,v=floor(i/10)%10-4.5,w=floor(i/100)-4.5;
    return {u,v,w,a:u*.41+v*.24+w*.28,b:v*.3-u*.33+w*.415,c:w*.46+v*.31-u*.23,
       speed:.88+.18*random(),tilt:.89+.24*random()};
 });
 function matrix(A,t,kick){
   // Rigid lattice rotation is independent of all 1,000 local turns.
   // Twice each phrase the rows briefly sight down an axis.
   const theta=.61+t*.345+.155*sin(.58*t);
   const view=rotation(-.405*cos(.49*t-.12)+.095*sin(t*.93),theta,.23*sin(.453*t-.25)+.109*sin(t*.64));
   let extent=0;
   for(const x of [-4.91,4.91])for(const y of [-4.91,4.91])for(const z of [-4.91,4.91]){
      const [u,v,w]=apply(view,x,y,z);
      extent=max(extent,abs(u)/A+.435*w/D,abs(v)+.435*w/D);
   }
   const scale=(.443+.0045*kick+.009*sin(t*1.675))/(extent+.03);
   const beat=t*128/60,shift=t*.123;
   for(let i=0;i<cells.length;i++){
      const {u,v,w,a,b,c,speed,tilt}=cells[i],q=apply(view,u,v,w);
      const x=q[0]*scale,y=q[1]*scale,z=q[2]*scale;
      const m=mult(view,rotation(a+1.42*t*speed,b+t*1.06*tilt,c+.65*t*speed));
      const ripple=cos(a+.23*c-beat*PI/4);
      const r=scale*(.218+.018*ripple+.006*kick+.019*sin(t*.74));
      const hue=3.91+.92*sin(shift*3.4)+1.36*sin(.248*u+.278*v+.171*w-.68*t)+.205*cos(b+t*.7);
      const [cr,cg,cb]=color(hue);
      const l= .86+.10*ripple+.115*kick;
      instance(objects,i,x,y,z,.5+.5*ripple,m,r,r,r,cr*l,cg*l,cb*l);
      if((i%11===0)&&z>.10){
         const strength=max(0,cos(i*2.2+t*2.8))**32;
         if(strength>.085)spark(x-r*.72,y+r*.83,z+r*1.2,scale*.64,strength*.94,ice);
      }
   }
   return 1000;
 }
 function morph(z,k){
   const s=sin(z),c=cos(z);
   if(k===0)return [(2+.9*cos(3*z))*cos(2*z),(2+.9*cos(3*z))*sin(2*z),1.29*sin(3*z)];
   if(k===1)return [2.7*c,1.6*sin(3*z),1.62*sin(2*z)];
   if(k===2)return [1.58*c+1.13*cos(5*z),1.58*s-1.13*sin(5*z),1.14*sin(4*z)];
   if(k===3)return [(1.85+cos(11*z))*c,(1.85+cos(11*z))*s,1.26*sin(11*z)];
   return [2.38*s,2.33*sin(2*z),1.06*cos(3*z)];
 }
 function bloom(A,t,kick){
   const phase=t/6,k=floor(phase)%5,dt=smooth(.54,.92,phase%1);
   const swing=rotation(.52*sin(.7*t),.64*cos(t*.4),t*.39+.4*sin(t*.46));
   const zoom=min(A*.95,1)*(.13+.005*kick),dots=[];
   for(let j=0;j<234;j++){
     const u=j/234*TAU+t*.181,p=morph(u,k),q=morph(u,(k+1)%5);
     const pos=apply(swing,...p.map((v,i)=>mix(v,q[i],dt)));
     const x=pos[0]*zoom,y=.02+pos[1]*zoom,z=pos[2]*zoom*1.26;
     const r=zoom*(.141+.046*sin(u*9+t*3.1)+.018*sin(u*3-t)+.055*z);
     const tint=color(3.47+1.64*sin(u*2-.68*t)+.95*cos(u*3+.4*t));
     dots.push({x,y,z,r,tint});
     if(j%21===4&&z>0)spark(x-r*.32,y+r*.43,z+r,r*1.86,max(0,sin(.34*j+t*4))**5,snow);
   }
   dots.sort((a,b)=>a.z-b.z);
   dots.forEach(({x,y,z,r,tint},i)=>instance(objects,i,x,y,z,0,still,r,r,r,...tint));
   return dots.length;
 }
 function sinus(A,t,kick,title){
   const {letters,width,shines}=Chrome, poses=[];
   const active=title?0:smooth(.25,2.45,t)*(1-smooth(27.4,29.85,t));
   const orbit=active*(smooth(6.3,8.7,t)-smooth(13.1,15.2,t)+smooth(20.1,22.2,t)-smooth(25,27,t));
   const turn=t<18?1:-1;
   const tall=A<.94;
   const base=min(A*(tall?.861:.803),1.665)/width;
   const amplitude=min(.020,base*45);
   const beam=(t*.42%1.65-.305)*width;
   for(let i=0;i<9;i++){
     const a=letters[i],u=(a.x+a.advance*.5-width*.5)/width*2;
     const phase=t*1.63-i*.81+.24;
     const phi=t*turn*.835-.685*i+.17;
     // A traveling sine, a banked ellipse and a counter-rotating figure eight.
     const helixX=.362*sin(phi),helixY=turn>0?.316*cos(phi):.305*sin(2*phi+.34);
     let sx=.5*u*width*base/A;
     let sy=(title?(tall?.173:.155):.043)+.011*sin(t*1.3)+amplitude*sin(phase);
     const snakeX=.353*u+.061*sin(t*.77+.26*i)+.029*cos(phase*.72);
     const snakeY=.035+.225*sin(phase)+.091*cos(t*.69+i*.31);
     sx=mix(mix(sx,snakeX,active),helixX,orbit);
     sy=mix(mix(sy,snakeY,active),helixY,orbit);
     const z=mix(.026+.014*sin(phase-.5),mix(.391*cos(phase*.92+.7)+.082*sin(t*.87),.46*sin(phi+.9)*cos(phi*.52)+.054*cos(phase),orbit),active);
     const perspective=1-z/D;
     const size=base*mix(1,1.016+.173*orbit+.022*kick+.063*sin(t*.65+i*.35),active)*(1+.44*z*active);
     const h=size*(tall?1.35:1.10);
     const m=rotation(active*.29*sin(phase+.23),active*.45*cos(phase*.75+i*.035),active*(.19*cos(phase)+orbit*.14*sin(phi))+.011*sin(phase));
     // Reserve room for the skewed cap, the extended feet of the two M's,
     // the bevel and both frusta. Ease the curve into this safe rectangle.
     const rw=(a.advance*.5+(i%8===0?24:17))*size,rh=(i%8===0?102:68)*h;
     const inv=1/(perspective-(abs(m[6])*rw+abs(m[7])*rh)/D);
     const edge=.471-(abs(m[0])*rw+abs(m[1])*rh)*inv/A;
     const limit=.489-(abs(m[3])*rw+abs(m[4])*rh)*inv;
     const ease=(u,hi)=>{
        const r=max(0,hi-.063),x=abs(u);
        return x<r?u:Math.sign(u)*(r+.063*Math.tanh((x-r)/.063));
     };
     if(active>0){sx=mix(sx,ease(sx,edge),active);sy=mix(sy,ease(sy,limit),active)}
     const x=sx*A*perspective,y=sy*perspective;
     const [dx,dy,dz]=apply(m,(112-40-a.advance*.5)*size,-14*h,0);
     const offset=sin(t*1.74-i*.51)*(.051+.13*active)+.024*cos(i*.74+t*2.84);
     const blend=active*(.5-.5*cos(t*128/60*PI/8-i*.29));
     poses.push({i,x:x+dx,y:y+dy,z:z+dz,m,size,h,offset,blend,beam:beam-a.x});
     for(let s=0;s<shines.length;s++){
       const [no,b,c]=shines[s];if(no!==i)continue;
       const amount=max(0,sin(t*2.5+s*1.814+.6))**9;
       if(amount>.05){
          const q=apply(m,(b+10-c*.205-a.advance*.5)*size,(50-c)*h,1.5*size);
          spark(x+q[0],y+q[1],z+q[2],size*(5+amount*35),amount*1.4,s%2?ice:rose);
       }
     }
   }
   poses.sort((a,b)=>a.z-b.z);
   poses.forEach(({i,x,y,z,m,size,h,offset,blend,beam},j)=>instance(objects,j,x,y,z,i,m,112*size,97*h,10*size,offset,blend,beam));
   return poses.length;
 }
 function arrange(scene,t,A){
    nG=0;
    const kick=(1-(t*128/60)%1)**4;
    sky(scene,A,t);
    const nSky=nG;
    const count=scene===0?matrix(A,t,kick):scene===2?bloom(A,t,kick):sinus(A,t,kick,scene===-1);
    return {scene,A,t,objects,count,glints,nSky,nG};
 }
 // Off-axis frusta. At z = 0 horizontal disparity is exactly zero.
 function camera(A,eye){
   return new Float32Array([2*D/A,0,0,0, 0,2*D,0,0, -2*eye/A,0,-.5,-1, 0,0,0,D]);
 }
 function baseline(A,strength=1){return .061*min(1,A/1.25)*strength}
 return {arrange,camera,baseline,D,apply,rotation};
})();
