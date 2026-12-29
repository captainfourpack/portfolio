// The swirl: thin lines drawn on the graphics card.  Shared by the home page and every case study.
export const PHI=.74,SP=Math.sin(PHI),CP=Math.cos(PHI),D=6;
export const ACCENT=[1,.68,.18];
const VS=`
precision highp float;
attribute vec3 a;
uniform float px,lw,t,spin,S,hill,stir,mOn;uniform vec2 res,ctr,foc,mou;uniform vec3 acc,base;uniform float ink;
varying vec4 col;varying float e;
const float D=6.0;
float g_f2,g_m2,g_r,g_dep;
vec2 at(vec2 a){
  float r=.13*exp(a.y*3.85);
  float th=a.x+2.15*log(r)+spin;
  vec2 p=r*vec2(cos(th),sin(th));
  float w=smoothstep(.2,1.6,r);
  p+=w*.25*vec2(sin(p.y*1.45+t*.31)+.5*sin(p.x*2.3-t*.22),cos(p.x*1.25-t*.27)+.5*sin(p.y*2.1+t*.19));
  vec2 dm=p-mou;float m2=dot(dm,dm);
  float an=stir*exp(-m2*1.5);
  p=mou+mat2(cos(an),sin(an),-sin(an),cos(an))*dm;
  vec2 df=foc-p;float f2=dot(df,df);
  p+=df*.34*hill*exp(-f2*2.4);
  float y=-1.25/(1.+r*r*3.4)+w*.18*sin(p.x*1.5+t*.4)*sin(p.y*1.3-t*.33);
  y+=.62*hill*exp(-f2*6.);
  float md=sqrt(m2);
  y+=mOn*(.16*exp(-m2*2.6)+.055*sin(md*13.-t*4.6)*exp(-md*1.5));
  float up=y*${CP.toFixed(5)}-p.y*${SP.toFixed(5)},dep=y*${SP.toFixed(5)}+p.y*${CP.toFixed(5)};
  float dist=D-dep;
  vec2 s=ctr+vec2(p.x,-up)*S*D/dist;
  g_f2=f2;g_m2=m2;g_r=r;g_dep=dep;
  return s;
}
void main(){
  vec2 s2=at(a.xy+vec2(0.,.0015)),s=at(a.xy);
  float r=g_r,f2=g_f2,m2=g_m2,dep=g_dep;
  vec2 dir=s2-s;dir/=max(length(dir),1e-5);
  float hw=lw*.5+.7;                       /* half width in real pixels, with a soft edge */
  e=a.z*hw;s+=vec2(-dir.y,dir.x)*e/px;
  gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,0.,1.);
  float pulse=.5+.5*sin(a.y*15.+a.x*3.+t*.75);
  float al=(.26+.46*pulse)*smoothstep(.13,.62,r)*smoothstep(6.1,3.0,r);
  al*=mix(.55,1.25,clamp((dep+3.)/5.,0.,1.));
  float glow=hill*exp(-f2*1.8),mg=mOn*exp(-m2*2.1);
  vec3 c=mix(base,acc,clamp(glow*1.3+mg*.95,0.,1.));
  col=vec4(c,clamp(al*ink+glow*.42+mg*.34,0.,.95));
}`;
const FS=`precision mediump float;varying vec4 col;varying float e;uniform mediump float lwf;void main(){gl_FragColor=vec4(col.rgb,col.a*clamp(lwf*.5+.5-abs(e),0.,1.));}`;

export const funnel=r=>-1.25/(1+r*r*3.4);

export function swirl(cv){
  let gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'}),count=0;
  const U={},v={W:1,H:1,dpr:1,cx:0,cy:0,S:1};
  if(gl)try{init();}catch(e){console.error(e);gl=null;}
  if(!gl)cv.hidden=true;                       // the page still works without it
  cv.addEventListener('webglcontextlost',()=>{gl=null;cv.hidden=true;});
  function init(){
    const pr=gl.createProgram();
    for(const [ty,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
      const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(pr,s);
    }
    const small=innerWidth<=760,N=small?112:172,M=small?230:380,a=new Float32Array(N*((M+1)*2+2)*3);let k=0;
    const put=(an,u,d)=>{a[k++]=an;a[k++]=u;a[k++]=d;};
    for(let i=0;i<N;i++){const an=i/N*Math.PI*2;put(an,0,-1);for(let j=0;j<=M;j++){put(an,j/M,-1);put(an,j/M,1);}put(an,1,1);}
    count=k/3;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    for(const n of ['px','lw','lwf','t','spin','S','hill','stir','mOn','res','ctr','foc','mou','acc','base','ink'])U[n]=gl.getUniformLocation(pr,n);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  }
  v.size=(W,H)=>{v.W=W;v.H=H;v.dpr=Math.min(devicePixelRatio||1,2);cv.width=W*v.dpr;cv.height=H*v.dpr;gl&&gl.viewport(0,0,cv.width,cv.height);};
  v.project=(x,y,z)=>{const up=y*CP-z*SP,d=D-(y*SP+z*CP);return[v.cx+x*v.S*D/d,v.cy-up*v.S*D/d];};
  v.ground=(sx,sy)=>{const u=(sx-v.cx)/(v.S*D),w=(v.cy-sy)/(v.S*D),z=w*D/(w*CP-SP);return[u*(D-z*CP),z];};
  v.draw=({bg,line,t,spin,hill=0,stir=0,mOn=0,focus=[1,0],mouse=[2,0]})=>{
    if(!gl)return;
    gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3fv(U.base,line);gl.uniform1f(U.ink,1);gl.uniform1f(U.t,t);gl.uniform1f(U.spin,spin);gl.uniform1f(U.S,v.S);
    gl.uniform1f(U.hill,hill);gl.uniform1f(U.stir,stir);gl.uniform1f(U.mOn,mOn);
    gl.uniform2f(U.res,v.W,v.H);gl.uniform2f(U.ctr,v.cx,v.cy);gl.uniform2f(U.foc,...focus);gl.uniform2f(U.mou,...mouse);gl.uniform3fv(U.acc,ACCENT);
    const lw=v.dpr>1.4?1.35:1;gl.uniform1f(U.px,v.dpr);gl.uniform1f(U.lw,lw);gl.uniform1f(U.lwf,lw);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,count);
  };
  return v;
}

// One pause choice for the whole site, kept between visits.
const KEY='motion-paused';
export const motion={paused:false,reduced:matchMedia('(prefers-reduced-motion: reduce)')};
try{motion.paused=localStorage.getItem(KEY)==='1';}catch{}
export function pauseButton(b,onChange){
  const show=()=>{
    const l=motion.paused?b.dataset.play:b.dataset.pause;
    b.setAttribute('aria-label',l);b.querySelector('span').textContent=l;
    b.querySelector('path').setAttribute('d',motion.paused?'M4 2.5 13 8l-9 5.5z':'M4 3h3v10H4zM9 3h3v10H9z');
    document.body.classList.toggle('paused',motion.paused);
  };
  b.onclick=()=>{motion.paused=!motion.paused;try{localStorage.setItem(KEY,motion.paused?'1':'0');}catch{}show();onChange();};
  show();
}
// The card's picture grows into the case study's picture, unless motion is off.
export const skipIfStill=e=>{if(e.viewTransition&&(motion.paused||motion.reduced.matches))e.viewTransition.skipTransition();};
