// The home page: projects come from the list in the page itself, so the list works without this file.
import {swirl,funnel,motion,pauseButton,skipIfStill} from './swirl.js';
const $=s=>document.querySelector(s),stage=$('#stage'),stalk=$('#stalk'),view=swirl($('#c'));
const BG=[10/255,15/255,44/255],LINE=[.66,.73,.97];
// Where the dots rest on screen, as fractions of the desktop stage.  The first eight were searched for, so no card covers another dot's name.
// A ninth project uses the spare last place: check its card, because it hasn't been tested.
const SPOTS=[[.819,.81],[.609,.778],[.092,.742],[.928,.223],[.521,.405],[.918,.541],[.447,.675],[.609,.16],[.27,.82]];
const SHORT=[[.526,.73],[.142,.694],[.718,.80],[.907,.632],[.799,.16],[.94,.293],[.321,.767],[.792,.418],[.60,.45]]; // laptop screens under 800 pixels high
const ARROW='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 14 14 6M7 6h7v7"/></svg>';
const LIFT=.62; // how far the lines rise under the chosen dot
// The lines dip towards the middle, so step to the point that lands on the spot once the dip is counted.
function rest(i){
  const [a,b]=(view.H<800?SHORT:SPOTS)[i],x=view.W*a,y=view.H*b;let u=x,v=y,g;
  for(let k=0;k<40;k++){g=view.ground(u,v);const s=view.project(g[0],funnel(Math.hypot(...g)),g[1]);u+=(x-s[0])*.5;v+=(y-s[1])*.5;}
  return g;
}
const phone=()=>innerWidth<=760,found=new Set();
let still=motion.reduced.matches,active=-1,t=20,spin=0,vel=0,turn=0,turnTo=0,hill=0,stir=0,mOn=0,mOnTo=0,last=0,visible=true;
const mouse=[2,0],mouseTo=[2,0],focus=[1,0];

/* ---------- Build a dot and a card for each project in the list ---------- */
const P=[...document.querySelectorAll('#rows .tile')].map((tile,i)=>{
  const name=tile.querySelector('h3').textContent,line=tile.querySelector('.meta p').textContent,img=tile.querySelector('img');
  const mark=document.createElement('a'),slot=document.createElement('a');
  mark.className='marker';slot.className='slot';mark.href=slot.href=tile.href;mark.draggable=slot.draggable=false;
  mark.setAttribute('aria-label',`${name}. ${line}`);
  mark.innerHTML='<b></b><span></span>';mark.lastChild.textContent=phone()&&tile.dataset.short||name;
  slot.innerHTML=`<span class="card"><span class="shot"></span><span class="info"><strong><span></span>${ARROW}</strong><em></em><span class="tags"></span></span></span>`;
  const pic=img.cloneNode();pic.loading='eager';pic.alt='';slot.querySelector('.shot').append(pic);
  slot.querySelector('strong span').textContent=name;slot.querySelector('em').textContent=line;slot.querySelector('.tags').textContent=tile.dataset.tags;
  let was=false;
  mark.addEventListener('pointerdown',()=>was=active===i);
  mark.addEventListener('click',e=>{if(e.detail&&!was&&phone()){e.preventDefault();select(i);}});
  mark.addEventListener('focus',()=>select(i));
  slot.addEventListener('click',e=>{if(swiped)e.preventDefault();});
  $('#markers').append(mark);$('#cards').append(slot);
  return{tile,mark,slot,name};
});
document.body.classList.toggle('solo',P.length<2);

function layout(){
  const box=stage.getBoundingClientRect();
  view.size(box.width,still?Math.min(innerHeight,box.height):box.height);
  const {W,H}=view;
  if(phone()){view.cx=W*.5;view.cy=H*.62;view.S=Math.min(W*.365,150);}
  else{view.cx=W*.645;view.cy=H*.6;view.S=Math.max(W*.185,H*.27);}
  const cw=phone()?Math.round(P.length>3?Math.min(184,W*.47):Math.min(200,W*.51)):P.length>3?Math.max(230,Math.min(290,Math.round(W*.2))):Math.min(350,W*.25,H*.45);
  stage.style.setProperty('--cw',cw+'px');
  stage.classList.toggle('short',!phone()&&H<800); /* short laptop screens get a smaller card */
  P.forEach((p,i)=>{p.lift=1;if(phone())return;
    p.g=rest(i);const f=funnel(Math.hypot(...p.g)),y=view.project(p.g[0],f,p.g[1])[1],up=y-view.project(p.g[0],f+LIFT,p.g[1])[1];
    p.lift=Math.max(.3,Math.min(1,(y-100)/up));}); /* dots near the top rise less, so they stay below the menu */
  P.forEach(p=>{p.w=p.slot.offsetWidth;p.h=p.slot.offsetHeight;p.nw=p.mark.lastChild.offsetWidth;p.place=null;});
  if(phone()&&!still){ /* keep the card clear of the title on short screens */
    const T=$('#title').getBoundingClientRect().bottom-box.top+16,top=view.project(0,funnel(1.1)+.62,1.1)[1]-32-Math.max(...P.map(p=>p.h));
    view.cy+=Math.max(0,Math.min(H*.11,T-top));
  }
  draw();
}
function anchor(p,i){
  let x,z;
  if(phone()){ /* a ring that opens at the back, so no marker hides behind the card */
    let a=(i/P.length*Math.PI*2-turn)%(Math.PI*2);if(a>Math.PI)a-=Math.PI*2;if(a<-Math.PI)a+=Math.PI*2;
    if(P.length%2<1){a+=.24*(1-Math.cos(a));if(a>Math.PI)a-=Math.PI*2;} /* an even number would leave one dot at the very back, behind the card */
    const q=Math.abs(a)/Math.PI,f=Math.sign(a)*Math.PI*(.62*q+.38*q**14);x=1.07*Math.sin(f);z=1.1*Math.cos(f);}
  else{x=p.g[0]+.05*Math.sin(t*.42+i*2.1);z=p.g[1]+.05*Math.cos(t*.36+i*1.7);}
  p.pos=[x,z];
  const d2=(x-focus[0])**2+(z-focus[1])**2;
  p.s=view.project(x,funnel(Math.hypot(x,z))+LIFT*hill*Math.exp(-d2*6),z);
}
function choosePlace(p){
  /* Plan for where the marker will be once the lines have risen under it. */
  const [x,y]=view.project(p.pos[0],funnel(Math.hypot(...p.pos))+LIFT*p.lift,p.pos[1]),g=38,T=$('#title').getBoundingClientRect(),B=stage.getBoundingClientRect();
  const tr=[T.left-B.left,T.top-B.top,(phone()?T.right:T.left+5.2*parseFloat(getComputedStyle($('#title .big')).fontSize))-B.left+16,T.bottom-B.top+16]; /* the title's settled width: it is wider while it fades in */
  const opts=phone()?[[-p.w/2,-32-p.h]]:[[-p.w/2,-g-p.h],...[.62,.4,.2,.05,.85].flatMap(k=>[[g,-p.h*k],[-g-p.w,-p.h*k]]),[-p.w/2,g]];
  if(!phone()&&(view.H<800||x>tr[2]))opts.splice(1,0,[tr[2]+8-x,view.H<800?84-y:-g-p.h]); /* just right of the title */
  const rest=P.map(q=>q.pos&&view.project(q.pos[0],funnel(Math.hypot(...q.pos)),q.pos[1])); /* where the other dots settle */
  let best=null,bc=1e9;
  for(const o of opts){
    const l=x+o[0],tp=y+o[1],r=l+p.w,b=tp+p.h;
    const out=Math.max(0,20-l)+Math.max(0,r-view.W+20)+Math.max(0,70-tp)+Math.max(0,b-view.H+60);
    const ov=Math.max(0,Math.min(r,tr[2])-Math.max(l,tr[0]))*Math.max(0,Math.min(b,tr[3])-Math.max(tp,tr[1]));
    const ny=phone()?14:62; /* room for each dot's name, which hangs below it and drifts */
    let hid=0;P.forEach((q,j)=>{const nx=phone()?72:q.nw/2+44,s=rest[j];if(q!==p&&s&&s[0]>l-nx&&s[0]<r+nx&&s[1]>tp-ny&&s[1]<b+14)hid++;});
    const c=out*60+ov*4+hid*2600;
    if(c<bc-1){bc=c;best=o;}
  }
  p.place=best;
  p.slot.style.setProperty('--ox',-best[0]+'px');p.slot.style.setProperty('--oy',-best[1]+'px');
}
function draw(){
  view.draw({bg:BG,line:LINE,t,spin:spin-(phone()?turn:0),hill:still?0:hill,stir,mOn,focus,mouse});
  if(still)return;
  const {W,H}=view;
  P.forEach((p,i)=>{
    anchor(p,i);
    p.mark.style.transform=`translate(${p.s[0]}px,${p.s[1]}px)`;
    if(!p.place)choosePlace(p);
    let l=p.s[0]+p.place[0],tp=p.s[1]+p.place[1];
    l=Math.max(16,Math.min(W-p.w-16,l));tp=Math.min(tp,H-p.h-(phone()?16:62));
    p.slot.style.transform=`translate(${l}px,${tp}px)`;
    if(i===active){
      const [x,y]=p.s,ex=Math.max(l+14,Math.min(l+p.w-14,x)),ey=Math.max(tp+14,Math.min(tp+p.h,y));
      stalk.style.transform=`translate(${x}px,${y}px) rotate(${Math.atan2(ey-y,ex-x)}rad) scaleX(${Math.hypot(ex-x,ey-y)})`;
    }
  });
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(still||!visible)return;
  const ease=k=>1-Math.exp(-dt*k),snap=motion.paused?1:0;
  if(!motion.paused){t+=dt*1.18;vel*=Math.exp(-dt*1.1);spin-=dt*(.046+vel);stir*=Math.exp(-dt*1.7);}
  mOn+=((motion.paused?0:mOnTo)-mOn)*ease(4);
  mouse[0]+=(mouseTo[0]-mouse[0])*ease(9);mouse[1]+=(mouseTo[1]-mouse[1])*ease(9);
  turn+=(turnTo-turn)*(snap||ease(5));
  const p=P[active];
  if(p&&p.pos){
    focus[0]+=(p.pos[0]-focus[0])*(snap||ease(6));focus[1]+=(p.pos[1]-focus[1])*(snap||ease(6));
    hill+=(p.lift-hill)*(snap||ease(3));
  }
  draw();
}

/* ---------- Choosing projects ---------- */
function select(i){
  if(i===active||!P[i])return;
  const n=P.length,c=$('#pageNo');
  if(phone()){let d=((i-(active<0?0:active))%n+n)%n;if(d>n/2)d-=n;turnTo+=d*Math.PI*2/n;}
  active=i;found.add(i);P[i].place=null;
  P.forEach((p,j)=>{const on=j===i;p.slot.classList.toggle('on',on);p.mark.classList.toggle('on',on);p.mark.classList.toggle('found',found.has(j));p.mark.style.zIndex=on?5:4;});
  c.textContent=c.dataset.page.replace('{n}',i+1).replace('{all}',n);
}
const step=d=>select((active+d+P.length)%P.length);
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);

/* ---------- Pointer: stir the swirl, wake the cards ---------- */
let down=null,swiped=false,lp=null;
stage.addEventListener('pointermove',e=>{
  if(still)return;
  const b=stage.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,g=view.ground(x,y);
  if(Math.abs(g[0])<9&&Math.abs(g[1])<7){
    if(mOn<.02&&!mOnTo){mouse[0]=g[0];mouse[1]=g[1];}
    mouseTo[0]=g[0];mouseTo[1]=g[1];mOnTo=1;
    if(lp&&!motion.paused){
      const vx=g[0]-lp[0],vz=g[1]-lp[1],r=Math.max(.8,Math.hypot(g[0],g[1])),c=(g[0]*vz-g[1]*vx)/r;
      vel=Math.max(-.7,Math.min(.7,vel-c*.09));stir=Math.max(-1.1,Math.min(1.1,stir+c*.55));
    }
    lp=g;
  }
  if(e.pointerType==='mouse'&&!phone()){
    const card=P[active]&&P[active].slot;let over=false;
    if(card){const r=card.getBoundingClientRect(),m=14;over=e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m&&e.clientY<r.bottom+m;
      card.style.setProperty('--ty',over&&!motion.paused?((e.clientX-r.left)/r.width-.5)*7+'deg':'0deg');
      card.style.setProperty('--tx',over&&!motion.paused?(.5-(e.clientY-r.top)/r.height)*6+'deg':'0deg');}
    let bi=-1,bd=1e9;
    P.forEach((p,i)=>{if(!p.s)return;const d=Math.hypot(p.s[0]-x,p.s[1]-y);p.mark.style.setProperty('--near',1+Math.max(0,1-d/260)*.7);if(d<bd){bd=d;bi=i;}});
    if(!over&&bd<105)select(bi);
  }
});
const leave=()=>{mOnTo=0;lp=null;};
stage.addEventListener('pointerleave',leave);
stage.addEventListener('pointerdown',e=>{swiped=false;lp=null;if(e.pointerType!=='mouse')down=[e.clientX,e.clientY];});
stage.addEventListener('pointerup',e=>{
  if(down&&!still){const dx=e.clientX-down[0],dy=e.clientY-down[1];if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)){swiped=true;step(dx<0?1:-1);}}
  down=null;if(e.pointerType!=='mouse')leave();
});
stage.addEventListener('pointercancel',()=>{down=null;leave();});

/* ---------- Explore / List ---------- */
const list=$('#list');
function onScroll(){
  const l=scrollY>list.offsetTop-innerHeight*.5,over=list.getBoundingClientRect().top<30;
  $('.switch').classList.toggle('atlist',l);
  $('#toExplore').setAttribute('aria-current',!l);$('#toList').setAttribute('aria-current',l);
  $('.top').classList.toggle('onlist',over);$('.top').classList.toggle('over',over);$('.home').classList.toggle('on',over);
  visible=list.getBoundingClientRect().top>0;
}
addEventListener('scroll',onScroll,{passive:true});

/* ---------- Filters: show only the projects with one tag ---------- */
const filters=[...document.querySelectorAll('#filters button')];
$('#filters').hidden=P.length<=3;
filters.forEach((b,i)=>b.onclick=()=>{
  filters.forEach(x=>x.setAttribute('aria-pressed',x===b));
  P.forEach(p=>p.tile.hidden=i>0&&!p.tile.dataset.tags.split(', ').includes(b.textContent));
  $('#rows').classList.toggle('some',i>0);
});

/* ---------- Reduced motion, and moving between pages ---------- */
function setStill(){
  still=motion.reduced.matches;document.body.classList.toggle('still',still);
  P.forEach(p=>{p.slot.tabIndex=still?0:-1;still?p.slot.removeAttribute('aria-hidden'):p.slot.setAttribute('aria-hidden','true');});
  layout();onScroll();
}
motion.reduced.addEventListener('change',setStill);
const shotOf=p=>(scrollY>list.offsetTop-innerHeight*.5?p.tile:p.slot).querySelector('.shot');
const byUrl=u=>P.findIndex(p=>u&&p.tile.href.replace(/index\.html$/,'')===u.replace(/index\.html$|#.*$/g,''));
addEventListener('pageswap',e=>{skipIfStill(e);const p=e.activation&&P[byUrl(e.activation.entry.url)];if(e.viewTransition&&p)shotOf(p).style.viewTransitionName='shot';});
addEventListener('pagereveal',e=>{
  P.forEach(p=>{for(const x of [p.tile,p.slot])x.querySelector('.shot').style.viewTransitionName='';});
  skipIfStill(e);
  const i=byUrl(window.navigation&&navigation.activation&&navigation.activation.from&&navigation.activation.from.url);
  if(i<0)return;
  select(i);
  if(e.viewTransition){const s=shotOf(P[i]);s.style.viewTransitionName='shot';e.viewTransition.finished.finally(()=>s.style.viewTransitionName='');}
});

pauseButton($('#pause'),draw);
setStill();select(0);
addEventListener('resize',layout);
document.fonts&&document.fonts.ready.then(layout);
requestAnimationFrame(frame);
