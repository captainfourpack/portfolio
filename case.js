// Every case study: the swirl in the header, the pause button, and the demo.
import {swirl,motion,pauseButton,skipIfStill} from './swirl.js';
const $=s=>document.querySelector(s),band=$('.band'),view=swirl($('#c')),top=$('.top');
const css=getComputedStyle(document.body),hex=css.getPropertyValue('--band').trim(),line=css.getPropertyValue('--lines').split(',').map(Number);
const bg=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)/255);
let t=20,spin=0,last=0;
const draw=()=>view.draw({bg,line,t,spin});
function layout(){
  const b=band.getBoundingClientRect();view.size(b.width,b.height);
  view.cx=b.width*.72;view.cy=Math.min(b.height*.6,330);view.S=Math.max(b.width*.17,150);draw();
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(motion.paused||motion.reduced.matches||scrollY>band.offsetHeight)return;
  t+=dt*1.18;spin-=dt*.046;draw();
}
function onScroll(){top.classList.toggle('over',scrollY>40);top.classList.toggle('past',scrollY>band.offsetHeight-50);}
const setStill=()=>{document.body.classList.toggle('still',motion.reduced.matches);draw();};
motion.reduced.addEventListener('change',setStill);
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',layout);
addEventListener('pageswap',skipIfStill);addEventListener('pagereveal',skipIfStill);
pauseButton($('.hold'),draw);setStill();layout();onScroll();requestAnimationFrame(frame);

/* The demo in the page says how tall it is.  The frame grows to fit and never shrinks, so the page doesn't jump. */
const inline=$('.demo iframe.inline');
if(inline)addEventListener('message',e=>{
  const h=e.source===inline.contentWindow&&Number(e.data&&e.data.ironTriangleHeight);
  if(h>0&&h<2000&&h+2>inline.offsetHeight)inline.style.height=h+2+'px';
});

/* The button opens the full tool, which only loads when asked for.  On a phone it is the only way in. */
const dlg=$('#demo'),open=$('#openDemo');
if(dlg&&open){
  const f=dlg.querySelector('iframe');
  open.addEventListener('click',e=>{e.preventDefault();if(!f.src)f.src=open.href;dlg.showModal();f.focus();});
  dlg.querySelector('button').onclick=()=>dlg.close();
}
