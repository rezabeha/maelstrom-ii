'use strict';
const Studio=(()=>{
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec2 face;
 layout(location=3) in vec4 C;
 layout(location=4) in vec4 X;
 layout(location=5) in vec4 Y;
 layout(location=6) in vec4 Z;
 uniform mat4 camera;
 uniform float layer;
 out vec2 uv;
 out vec3 n, ink;
 out float z, tag;
 void main(){
   mat3 model=mat3(X.xyz,Y.xyz,Z.xyz);
   vec3 p=C.xyz+model*(point+vec3(0.,0.,layer));
   gl_Position=camera*vec4(p,1.);
   n=normalize(model*normal);
   uv=face;
   ink=vec3(X.w,Y.w,Z.w);
   z=p.z;tag=C.w;
 }`;
 const head=`#version 300 es
 precision highp float;
 in vec2 uv;
 in vec3 n, ink;
 in float z, tag;
 uniform float filter3D,layer,exposure;
 uniform sampler2D tex,lightMap,ramp;
 out vec4 result;
 vec4 finish(vec3 c,float a){
    float y=dot(c,vec3(.299,.587,.114));
    vec3 tint=vec3(y, .78*y+.22*c.g, .7*y+.3*c.b);
    return vec4(mix(c,tint,filter3D)*exposure,a);
 }
 `;
 const shaders={
   image:head+`
   void main(){
     vec3 c=texture(tex,uv).rgb;
     result=finish(c*ink,1.);
   }`,
   crawl:head+`
   void main(){
     vec4 c=texture(tex,uv);
     vec3 band=mix(vec3(.04,.037,.16),vec3(.007,.014,.06),abs(uv.y-.5)*2.);
     band+=vec3(.37,.27,.70)*(1.-smoothstep(.0,.028,abs(uv.y-.027)));
     result=finish(mix(band,c.rgb,c.a),1.);
   }`,
   cube:head+`
   void main(){
     // Jewel enamel, four lit bevels, a silver keyline and an indigo undercoat.
     vec2 f=uv*2.-1.;
     float r=max(abs(f.x),abs(f.y));
     vec3 L=normalize(vec3(-.46,.72,.65));
     float diff=dot(n,L);
     float key=max(0.,diff);
     float shine=pow(max(0.,dot(n,normalize(vec3(-.38,.49,.91)))),24.);
     float side=pow(max(0.,dot(n,normalize(vec3(.81,-.28,.43)))),10.);
     vec3 pigment=mix(ink,ink.gbr, .08+.09*n.x)+vec3(.022,.026,.072);
     float v=.34+.53*key+.20*max(0.,n.z)+.135*(-f.y-.43*f.x);
     vec3 c=pigment*v+vec3(.045,.05,.15);
     c+=vec3(.24,.27,.32)*key*key+vec3(.57,.64,.66)*shine;
     c+=vec3(.27,.07,.29)*side+.05*tag;
     float w=clamp(.55*fwidth(r),.015,.15);
     float bevel=smoothstep(.765-w,.785+w,r);
     float shineEdge=abs(f.x)>abs(f.y)?(-f.x*.53):(-f.y*.93);
     vec3 edge=mix(pigment*.24+vec3(.028,.014,.09),mix(pigment,vec3(1.),.65),.46+.54*shineEdge);
     c=mix(c,edge,bevel);
     float line=smoothstep(.945-w,.975+w,r);
     c=mix(c,vec3(.68,.82,1.)+.35*pigment,line*.78);
     float fog=clamp(.72+z*1.02,.31,1.12);
     c=mix(vec3(.046,.038,.144),c,fog);
     result=finish(c,1.);
   }`,
   ball:head+`
   void main(){
     vec2 p=(uv*2.-1.)*vec2(1.,-1.);
     float r2=dot(p,p);
     float aa=max(.014,fwidth(r2));
     if(r2>1.)discard;
     float w=sqrt(1.-r2);
     float h=.5+.5*(p.y-.18*p.x)*w*1.38;
     float t=.21+.49*smoothstep(.14,.46,h)+.23*smoothstep(.74,.88,h);
     float bar=smoothstep(.4,.48,h)*(1.-smoothstep(.49,.515,h));
     float bounce=1.-smoothstep(.015,.18,abs(h-.66));
     vec3 c=(ink+.10)*(t+.54*bounce-.48*bar)+vec3(.02,.018,.09);
     c+=vec3(.47,.51,.53)*bounce*.78;
     c+=vec3(.96,.92,.99)*(1.-smoothstep(.01,.045,abs(h-.534)))*.69;
     float rim=pow(1.-w,1.8);
     c=mix(c,vec3(.86,.95,1.),rim);
     vec2 f=p-vec2(-.37,.41);
     float spec=dot(f,vec2(.74,-.67)),b=dot(f,vec2(.67,.74));
     c+=vec3(.95)*exp(-8.*dot(f,f))*.48+vec3(.92)*(1.-smoothstep(.034,.076,spec*spec+3.6*b*b));
     c+=vec3(.78)*max(0.,1.-length(p-vec2(.42,-.39))*9.);
     c*=clamp(.95+.47*z,.65,1.11);
     result=finish(c,1.-smoothstep(1.-aa,1.,r2));
   }`,
   chrome:head+`
   void main(){
     vec2 tile=vec2(mod(floor(tag+.5),3.),floor((tag+.5)/3.));
     vec2 st=(tile+uv)/3.;
     vec4 base=texture(tex,st);
     vec3 light=texture(lightMap,st).rgb;
     float a=max(base.a,light.r);
     if(a<.055)discard;
     float y=(uv.y*194.-33.)*.01;
     vec3 paint=texture(ramp,vec2((y+.5-ink.x)/2.20,.25+.5*ink.y)).rgb;
     float x=uv.x*224.-50.+20.5*y-ink.z;
     float h=x*.011+(.17*y);
     paint+=vec3(.50,.54,.58)*(1.-smoothstep(.015,.20,abs(h)))+
            vec3(.23)*(1.-smoothstep(.0,.05,abs(h-.237)));
     vec3 c=mix(base.rgb,paint,light.r);
     c=mix(c,vec3(.94,.99,1.),light.g);
     c=mix(c,vec3(.046,.016,.25),light.b);
     if(layer<-.01)c=mix(vec3(.075,.027,.256),vec3(.57,.21,.95),.24+.21*sin(y*24.));
     result=finish(c*clamp(1.+.19*z,.85,1.08),a);
   }`,
   flare:head+`
   void main(){
     vec2 p=abs(uv*2.-1.);
     float r=length(p);
     float i=0.;
     if(tag>1.5)i=exp(-4.*p.x*p.x-19.*p.y*p.y);
     else if(tag>.5)i=exp(-6.*r*r);
     else {
       float crossGlow=max(0.,1.-min(p.x,p.y)*26.);
       float diag=max(0.,1.-abs(p.x-p.y)*35.);
       i=.55*exp(-15.*r*r)+crossGlow*pow(max(0.,1.-r),1.4)+diag*max(0.,.56-r)+.97*exp(-75.*r*r);
     }
     result=finish(ink*i,1.);
   }`
 };
 const faceVerts=[];
 const quadVerts=[];
 const pattern=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 for(const [a,b] of pattern){
   const uv=[(a+1)*.5,(1-b)*.5];
   quadVerts.push(a,b,0,0,0,1,...uv);
 }
 for(let axis=0;axis<3;axis++)for(let dir of [-1,1]){
   const n=[0,0,0];n[axis]=dir;
   for(const [x,y] of pattern){
      const p=n.slice();p[(axis+1)%3]=x*dir;p[(axis+2)%3]=y;
      faceVerts.push(...p,...n,(1+x)*.5,(1-y)*.5);
   }
 }
 function panel(w,h,z,y=0,l=1){
   return new Float32Array([0,y,z,0,w*.5,0,0,l,0,h*.5,0,l,0,0,1,l]);
 }
 function background(scene,A,vr=false){
   const z=-1.27,f=(1-z/Stage.D)*(vr?1.21:1.04);
   const w=Math.max(A,(scene===1||scene===-1)?(A<.94?.48:1.36):1.27);
   const back=panel(f*w,f,z,0,scene===1?.88:scene===2?.85:1);
   // Keep the planet just in frame when the phone is upright.
   if(scene===0&&A<1.22)back[0]=-.357*f*(1.22-A);
   return back;
 }
 function build(canvas){
   const g=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
   if(!g)return null;
   function compile(type,source){
      const s=g.createShader(type);
      g.shaderSource(s,source);g.compileShader(s);
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      return s;
   }
   const vertex=compile(g.VERTEX_SHADER,vs),programs={};
   for(const [name,frag] of Object.entries(shaders)){
      const p=g.createProgram();
      const s=compile(g.FRAGMENT_SHADER,frag);
      g.attachShader(p,vertex);g.attachShader(p,s);g.linkProgram(p);g.deleteShader(s);
      if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
      const u={p};g.useProgram(p);
      for(const k of ['camera','layer','filter3D','tex','lightMap','ramp','exposure'])u[k]=g.getUniformLocation(p,k);
      g.uniform1i(u.tex,0);g.uniform1i(u.lightMap,1);g.uniform1i(u.ramp,2);
      programs[name]=u;
   }
   g.deleteShader(vertex);
   const buf=g.createBuffer();
   function model(vertices){
     const vao=g.createVertexArray();g.bindVertexArray(vao);
     g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
     g.bufferData(g.ARRAY_BUFFER,new Float32Array(vertices),g.STATIC_DRAW);
     for(let i=0;i<3;i++){
       g.enableVertexAttribArray(i);
       g.vertexAttribPointer(i,i===2?2:3,g.FLOAT,false,32,12*i);
     }
     g.bindBuffer(g.ARRAY_BUFFER,buf);
     for(let i=0;i<4;i++){
       g.enableVertexAttribArray(3+i);g.vertexAttribPointer(3+i,4,g.FLOAT,false,64,i*16);g.vertexAttribDivisor(3+i,1);
     }
     return vao;
   }
   const cube=model(faceVerts),quad=model(quadVerts);
   const maps=new Map();
   function texture(src,unit,dynamic=false){
     g.activeTexture(g.TEXTURE0+unit);
     const img=maps.get(src);
     if(!img){
       const v=g.createTexture();maps.set(src,v);g.bindTexture(g.TEXTURE_2D,v);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,dynamic?g.NEAREST:g.LINEAR_MIPMAP_LINEAR);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,dynamic?g.NEAREST:g.LINEAR);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
     }else g.bindTexture(g.TEXTURE_2D,img);
     if(!img||dynamic){
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);
        if(!dynamic)g.generateMipmap(g.TEXTURE_2D);
     }
   }
   const pages=Chrome.atlases();
   const plain=document.createElement('canvas');plain.width=plain.height=2;
   function begin(target=null){
     g.bindFramebuffer(g.FRAMEBUFFER,target);g.colorMask(true,true,true,true);
     g.clearColor(.008,.009,.034,1);g.depthMask(true);
     g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
   }
   function eye(f,photo,view,rect,anaglyph=0,exposure=1,crawl=null){
     const {scene,A,objects,count,glints,nSky,nG}=f;
     const {x,y,width,height}=rect;
     g.viewport(x,y,width,height);g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);
     g.colorMask(anaglyph!==2,anaglyph!==1,anaglyph!==1,true);
     function use(name,instances,first,end,opaque=false){
       const program=programs[name];
       g.useProgram(program.p);
       g.uniformMatrix4fv(program.camera,false,view);
       g.uniform1f(program.filter3D,anaglyph?1:0);g.uniform1f(program.exposure,exposure);
       g.bindVertexArray(name==='cube'?cube:quad);
       g.bindBuffer(g.ARRAY_BUFFER,buf);
       g.bufferData(g.ARRAY_BUFFER,instances.subarray(first*16,end*16),g.STREAM_DRAW);
       if(opaque)g.disable(g.BLEND);
       else{
          g.enable(g.BLEND);
          if(name==='flare')g.blendFunc(g.ONE,g.ONE);
          else g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
       }
       return layer=>{
         g.uniform1f(program.layer,layer);
         g.drawArraysInstanced(g.TRIANGLES,0,name==='cube'?36:6,end-first);
       };
     }
     g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);
     texture(photo&&photo.naturalWidth?photo:plain,0);
     use('image',background(scene,A,!!crawl),0,1,true)(0);
     use('flare',glints,0,nSky)(0);
     if(scene===0){
       g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);
       use('cube',objects,0,count,true)(0);
       g.disable(g.CULL_FACE);
     }else if(scene===2){
       use('ball',objects,0,count)(0);
     }else{
       g.enable(g.DEPTH_TEST);
       for(let i=0;i<3;i++)texture(pages[i],i);
       const draw=use('chrome',objects,0,count);
       if(scene===1){draw(-1);draw(-.5)}
       draw(0);
     }
     if(nG>nSky)use('flare',glints,nSky,nG)(0);
     g.disable(g.DEPTH_TEST);
     if(crawl){
       texture(crawl,0,true);
       const h=A*crawl.height/crawl.width;
       use('crawl',panel(A,h,0,-.5-h*.5),0,1,true)(0);
     }
     g.disable(g.BLEND);
   }
   return {g,begin,eye};
 }
 return {build,vs,shaders,faceVerts,quadVerts,background,panel};
})();
