/* Agents as particles: circle = context, core = activity, moving lights = messages, threads = recent exchanges, place = who works with whom.
   Everything drawn comes from recorded messages, context readings and start or stop times. */
/* One file for the days before today, one for the last 24 hours: joined when a visitor asks for the longer timeline. Same agents, same saved places. */
export function joinPast(P,D){
const off=D.start-P.start,A=P.agents.map(a=>({...a,log:a.log.slice(),paused:a.paused.slice()})),at=A.map(()=>-1),ix=D.agents.map((a,i)=>{let j=A.findIndex(b=>b.name===a.name);if(j<0){j=A.push({...a,born:a.born+off,gone:null,log:[],paused:[]})-1}at[j]=i;const b=A[j],end=b.log.length?b.log.at(-1)[0]:-1e12,was=b.paused.length?b.paused.at(-1)[0]:-1e12;b.team=a.team;b.lead=a.lead;b.quiet&=a.quiet;b.gone=a.gone==null?null:a.gone+off;for(const[t,v]of a.log)if(t+off>end)b.log.push([t+off,v]);for(const[t,v]of a.paused)if(t+off>was)b.paused.push([t+off,v]);return j});
const N=A.length,n=P.agents.length,m=D.agents.length,later=(a,f)=>(a||[]).filter(x=>x[0]+off>P.end).map(f),read=(d,k)=>{const o=Float64Array.from(d);for(let i=2*k;i<o.length;i++)o[i]+=o[i-2*k];return o};
const path=key=>{const p=read(P[key],n),q=read(D[key],m),rows=[],u=p.length/(2*n),v=q.length/(2*m);for(let r=0;r<u;r++)rows.push(A.flatMap((_,j)=>j<n?[p[r*2*n+2*j],p[r*2*n+2*j+1]]:[NaN,NaN]));
 for(let r=0;r<v;r++){const t=D.t0+off+r*D.step;if(t<=P.t0+(u-1)*P.step||(t-P.t0)%P.step)continue;const last=rows.at(-1);rows.push(A.flatMap((_,j)=>at[j]<0?[last[2*j],last[2*j+1]]:[q[r*2*m+2*at[j]],q[r*2*m+2*at[j]+1]]))}
 for(let k=0;k<2*N;k++){const f=rows.findIndex(r=>r[k]===r[k]);for(let r=0;r<f;r++)rows[r][k]=rows[f][k]}
 return rows.flatMap((r,i)=>i?r.map((x,k)=>x-rows[i-1][k]):r)};
return{...P,end:off+D.end,agents:A,messages:P.messages.filter(x=>x[0]<=P.end).concat(later(D.messages,x=>[x[0]+off,ix[x[1]],ix[x[2]],x[3]])),...(D.joseph&&P.joseph?{joseph:P.joseph.concat(later(D.joseph,x=>[x[0]+off,ix[x[1]],x[2],x[3]]))}:{}),wide:path('wide'),tall:path('tall')}}
export function particleMap(root,D,host){
const $=k=>root.querySelector('.p-'+k),COL={science:[173,154,239],compute:[101,203,232],writing:[240,184,133],operations:[223,230,238],assistant:[233,147,183],platform:[168,216,112]},GOLD=[254,221,77];
const ICON={human:'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a8 6 0 0 1 16 0v2',compute:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 19v3m6-3v3',operations:'M2 12h5l3-8 4 16 3-8h5',writing:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',science:'M9 3h6M10 3v6L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9V3M7.4 14.5h9.2',assistant:'M10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M11 7l-5 9m7-9 5 9M7 18h10',platform:'M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5'},PATHS=Object.fromEntries(Object.entries(ICON).map(([k,v])=>[k,new Path2D(v)]));
const off=new AbortController(),live=(t,k,f)=>t.addEventListener(k,f,{signal:off.signal}),JO=-1;let A,N,HUB,STEP,END,RGB,TALK,M;
/* Joseph is number -1. Their messages, if the file has them: [time, agent, 1 = from Joseph, size]. */
function setup(){A=D.agents;N=A.length;HUB=A.map(a=>!!a.lead);STEP=D.step;END=D.end;RGB=A.map(a=>COL[a.team]||[160,172,186]);TALK=!!D.joseph;RGB[JO]=GOLD;M=TALK?D.messages.concat(D.joseph.map(([t,i,out,n])=>out?[t,JO,i,n]:[t,i,JO,n])).sort((a,b)=>a[0]-b[0]):D.messages}setup();const called=i=>i===JO?'Joseph':host.name?.(A[i].name)||A[i].name;
const REST_RING=[158,169,182];
/* Area follows context tokens, for agents and for messages, each on its own scale. */
const rad=c=>Math.max(6.5,.041*Math.sqrt(c)),mrad=t=>Math.max(1.5,.13*Math.sqrt(t)),JR=25;
/* Context is measured about every 15 minutes. Growth between two readings is drawn as a straight line; a drop as a quick contraction halfway. */
function ctx(i,t){const L=A[i].log;let lo=0,hi=L.length-1;if(hi<0)return HUB[i]?25e4:12e4;/* memory not measured: a middle size, for a director as large as a usual one */while(lo<hi){const m=(lo+hi+1)>>1;L[m][0]<=t?lo=m:hi=m-1}
 const p=L[lo],q=L[lo+1];if(t<p[0]-1800)return 9e4;if(!q||t<p[0]||q[0]-p[0]>3600)return p[1];const f=(t-p[0])/(q[0]-p[0]);if(q[1]>=p[1])return p[1]+(q[1]-p[1])*f;const s=Math.max(0,Math.min(1,(f-.42)/.16));return p[1]+(q[1]-p[1])*s*s*(3-2*s)}
const alive=(i,t)=>t>=A[i].born&&!(A[i].gone&&t>=A[i].gone);
function awake(i,t){let s=0,at=-1e9;for(const[u,p]of A[i].paused){if(u>t)break;if(p!==s){s=p;at=u}}const f=Math.min(1,(t-at)/900);return s?1-f:f}
/* ---- positions: saved every two minutes as time passes (tools outside this site), never worked out again, so an update cannot move the past ---- */
const pid=(a,b)=>(Math.min(a,b)+1)*1000+Math.max(a,b)+1,pair=p=>[Math.floor(p/1000)-1,p%1000-1],cache={};
function track(tall){const key=tall?'tall':'wide';if(cache[key])return cache[key];const d=D[key],out=new Float32Array(d.length);for(let i=0;i<d.length;i++)out[i]=d[i]+(i>=2*N?out[i-2*N]:0);
 let x0=-60,x1=60,y0=-60,y1=60;for(let u=0,n=d.length/(2*N);u<n;u++)for(let i=0;i<N;i++)if(alive(i,D.t0+u*STEP)){const x=out[u*2*N+2*i],y=out[u*2*N+2*i+1];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 out.box=[x0-44,x1+44,y0-34,y1+50];return cache[key]=out}
/* ---- state ---- */
const DAY=86400,RATES=[[1,'Real time','in real time'],[60,'1 min/s','1 minute per second'],[600,'10 min/s','10 minutes per second'],[3600,'1 h/s','1 hour per second'],[14400,'4 h/s','4 hours per second'],[43200,'12 h/s','12 hours per second'],[DAY,'24 h/s','24 hours per second']],SPANS=[[21600,'6h'],[DAY,'24h'],[7*DAY,'7d'],['all','All']];
/* the stretch of time on the timeline, in seconds from the start of the data; at first the last 24 hours */
let V=[Math.max(0,END-DAY),END],all=false,loading=null,trouble='',grab=null;const span=()=>V[1]-V[0],old=t=>t<END-DAY;
/* speeds that make sense for that stretch, and the usual one */
const fits=()=>{const s=span();return s<=DAY/2?[1,600,60]:s<=2*DAY?[1,3600,600]:s<=10*DAY?[600,43200,14400]:[3600,DAY,43200]},suit=()=>{const[a,b,c]=fits();if(speed<a||speed>b)speed=c};
/* it opens on the newest moment; a replay starts only on a press of play, at a speed that shows a day in about two and a half minutes */
let T=END,speed=600,playing=false,names=0,pick=null,note=null,hover=null,stop=END,hits=[],places=[],view={k:1,x:0,y:0},fine=true,slow=0,shown=true,crew=null,word='Live',wordUnder='';
/* Live, the lights of the hour before the update travel in half a minute, over and over, so the newest picture isn't a still one. Nothing else changes: circles, places and lines
   stay those of the newest moment. Visitors who ask for less motion get the still picture, and the map settings turn the lights on or off. */
const HOUR=3600;let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,seen=true,/* it starts with the latest twenty minutes */hour=2400,drawn=0,ring=null;/* Fast replays: from one hour per second on, one picture covers a minute or more, so single steps would jump and flash. There, places, sizes and pauses are averaged over
   about a third of a second of viewing, light and lines rise and fade softly, and the messages of a pair become one line, wider the more they write. All of it follows from
   the moment shown. Up to 10 minutes per second everything is exact, and a paused replay always shows the exact places and sizes. */
const calm=matchMedia('(prefers-reduced-motion: reduce)'),phone=matchMedia('(max-width:660px)'),SOFT=.3,ease3=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},mix=(a,b,f)=>a+(b-a)*f,HANN=Array.from({length:16},(_,j)=>{const u=(j+.5)/8-1;return[u,(1+Math.cos(Math.PI*u))/16]});
let pace=speed,blend=0;const fast=()=>Math.max(0,Math.min(1,Math.log(pace/600)/Math.log(6))),steady=(v,t,h,a,b)=>{if(!h)return v(t);let s=0;for(const[u,w]of HANN)s+=w*v(Math.max(a,Math.min(b,t+u*h)));return s};
const lights=()=>moving&&!playing&&T>=END&&!note&&M.length>0;
const c=$('c'),cg=c.getContext('2d'),l=$('line'),lg=l.getContext('2d'),big=()=>document.body.classList.contains('immersive');let g=cg,sw=0,sh=0,S,cx,cy,DPR,area,sky=null,FONT='system-ui';
/* the room the map has, from what lies around it; it is measured and drawn again only when that has changed */
let room='';function measure(){const r=root.getBoundingClientRect();if(!r.width)return'';sw=r.width;sh=r.height;const dg=document.getElementById('digest'),d=dg&&dg.getBoundingClientRect(),beside=!big()&&d&&d.width&&d.left>r.left+sw*.4&&d.top<r.bottom-80;root.style.setProperty('--pr',beside?r.right-d.left+14+'px':'3%');
 const it=document.querySelector('.intro'),ib=!big()&&it?it.getBoundingClientRect().bottom-r.top:14,kr=$('key').getBoundingClientRect(),tb=Math.min($('tools').getBoundingClientRect().top,kr.height?kr.top:1e9)-r.top;area=[sw*.02,beside?d.left-r.left-8:sw*.98,Math.max(14,ib-(sw>960?14:-4)),tb-6];return[sw,sh,...area,l.clientWidth].map(Math.round).join()}
function size(){const m=measure();if(!m)return;room=m;kept=null;DPR=fine?Math.min(2,devicePixelRatio||1):1;c.width=sw*DPR;c.height=sh*DPR;l.width=l.clientWidth*DPR;l.height=52*DPR;FONT=getComputedStyle(document.body).fontFamily;stars();strip();cam=null}
/* the upright arrangement where the room is tall; on phones also where it is about square, because there it draws the circles larger */
const now=()=>track((area[1]-area[0])/(area[3]-area[2])<(sw>660?.95:1.2));
/* The map moves aside for the details panel when the panel covers it, gently, and keeps its arrangement. */
let cam=null;function fit(snap){const b=now().box;let[l0,r0,t0,b0]=area;if(big()&&(pick!=null||note)){const p=$('side').getBoundingClientRect();if(p.width<sw*.6)r0=p.left-8;else b0=p.top-6}const k=Math.min((r0-l0)/(b[1]-b[0]),(b0-t0)/(b[3]-b[2]),1.5),to=[k,(l0+r0)/2-(b[0]+b[1])/2*k,(t0+b0)/2-(b[2]+b[3])/2*k];
 /* on a phone the details cover the lower part: the map moves up just enough to keep the chosen circle in view */
 if(!big()&&pick!=null&&innerWidth<=960){const p=$('side').getBoundingClientRect();if(p.height){const o=now(),n=o.length/(2*N),a=Math.max(0,Math.min(n-1,Math.round((T-D.t0)/STEP))),y=pick===JO?0:o[a*2*N+2*pick+1],r=(pick===JO?JR:rad(ctx(pick,T)))*k*view.k,over=to[2]+view.y+y*k*view.k-(p.top-root.getBoundingClientRect().top-r-30);if(over>0)to[2]-=over}}
 if(!cam||snap)cam=to;else cam=cam.map((v,i)=>Math.abs(to[i]-v)<(i?.3:.002)?to[i]:v+(to[i]-v)*.14);[S,cx,cy]=cam;return cam.some((v,i)=>v!==to[i])}
const first=t=>{let lo=0,hi=M.length;while(lo<hi){const m=(lo+hi)>>1;M[m][0]<t?lo=m+1:hi=m}return lo};
const pt=(t,o)=>new Date((D.start+t)*1000).toLocaleString('en-US',{timeZone:'America/Los_Angeles',...o}),rgba=(a,o)=>`rgba(${a[0]},${a[1]},${a[2]},${o})`,white=(a,k)=>a.map(v=>Math.round(v+(255-v)*k));
const sprites=new Map();function sprite(rgb,soft){const k=rgb.join()+soft;let s=sprites.get(k);if(!s){s=document.createElement('canvas');s.width=s.height=128;const x=s.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);if(soft)for(let i=0;i<=10;i++)q.addColorStop(i/10,rgba(rgb,Math.exp(-Math.pow(i/10*2.1,2))*(1-i/10)));else{q.addColorStop(0,rgba(rgb,1));q.addColorStop(.18,rgba(rgb,.55));q.addColorStop(.45,rgba(rgb,.16));q.addColorStop(1,rgba(rgb,0))}x.fillStyle=q;x.fillRect(0,0,128,128);sprites.set(k,s)}return s}
const halo=(rgb,x,y,r,a,soft='')=>{if(a<=.004)return;g.globalAlpha=Math.min(1,a);g.drawImage(sprite(rgb,soft),x-r,y-r,2*r,2*r);g.globalAlpha=1};
/* the room the agents live in: navy light and fine dust, drawn once */
function stars(){sky=document.createElement('canvas');sky.width=c.width;sky.height=c.height;const x=sky.getContext('2d');x.scale(DPR,DPR);const mx=(area[0]+area[1])/2,my=(area[2]+area[3])/2;for(const[u,v,r,a]of[[mx,my,sw*.42,.22],[mx-sw*.14,my-30,sw*.26,.13],[mx+sw*.16,my+40,sw*.24,.12]]){const q=x.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,`rgba(38,86,146,${a})`);q.addColorStop(.5,`rgba(28,62,110,${a*.42})`);q.addColorStop(1,'rgba(20,40,80,0)');x.fillStyle=q;x.fillRect(0,0,sw,sh)}
 let seed=35;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<sw*sh/2600;i++){x.globalAlpha=rnd()*.5;x.fillStyle='#adceff';x.beginPath();x.arc(rnd()*sw,rnd()*sh,rnd()*.85+.25,0,7);x.fill()}}
/* A message reaches its receiver exactly at its recorded time; the dot leaves 0.8 seconds of viewing earlier. */
const FLY=.8,inPlay=m=>crew?crew.on.has(m[1])&&crew.on.has(m[2]):pick==null||m[1]===pick||m[2]===pick;
/* one curve per pair, used in both directions, so messages follow the thread they leave */
function link(a,b,X,R){const f=a<b,P=X[f?a:b],Q=X[f?b:a],ra=R[f?a:b],rb=R[f?b:a];let dx=Q[0]-P[0],dy=Q[1]-P[1];const d=Math.hypot(dx,dy)||1,e=Math.min(52,d*.15);let mx=(P[0]+Q[0])/2-dy/d*e,my=(P[1]+Q[1])/2+dx/d*e;
 /* a curve between two agents never runs through Joseph's circle: it would look like a message to them */
 if(JP&&a!==JO&&b!==JO){let b=1e9,bx=0,by=0,bt=.5;for(let i=2;i<19;i++){const t=i/20,h=on([P[0],P[1],mx,my,Q[0],Q[1]],t),w=Math.hypot(h[0]-JP[0],h[1]-JP[1]);if(w<b){b=w;bx=h[0]-JP[0];by=h[1]-JP[1];bt=t}}const c=JP[2]-b;if(c>0){const k=c/(2*bt*(1-bt))/(b||1);mx+=bx*k;my+=by*k}}
 const u=Math.hypot(mx-P[0],my-P[1])||1,v=Math.hypot(mx-Q[0],my-Q[1])||1,p=[P[0]+(mx-P[0])/u*ra,P[1]+(my-P[1])/u*ra],q=[Q[0]+(mx-Q[0])/v*rb,Q[1]+(my-Q[1])/v*rb];return f?[...p,mx,my,...q]:[...q,mx,my,...p]}
let JP=null;const on=(q,u)=>{const v=1-u;return[v*v*q[0]+2*u*v*q[2]+u*u*q[4],v*v*q[1]+2*u*v*q[3]+u*u*q[5]]};
const arc=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7)};
function glyph(k,x,y,s,col,w=1.5){g.save();g.translate(x-s/2,y-s/2);g.scale(s/24,s/24);g.lineWidth=w*24/s;g.lineCap=g.lineJoin='round';g.strokeStyle=col;g.stroke(PATHS[k]);g.restore()}
const LEAD=()=>(sw>660?'500 13.5px ':'500 12.5px ')+FONT,REST=()=>(sw>660?'400 12px ':'400 11.5px ')+FONT;
/* the brightest things are the messages on their way, then active centers, icons and names, edges, recent lines, light, grid */
let LIGHT=.8;const inner=(rgb,x,y,r,lum,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r),w=.5+.12*lum;for(let i=0;i<=8;i++){const u=i/8;q.addColorStop(u,rgba(white(rgb,.92*Math.pow(lum,1.3)*Math.exp(-((u/.36)**2))),Math.min(1,.22*(1-.6*u*u)+.95*Math.pow(lum,.8)*Math.exp(-((u/w)**2)))*a))}g.fillStyle=q;g.fill()};
let busy=false;const faded=new Map(),web=document.createElement('canvas'),wx=web.getContext('2d'),spots=new Map(),lamp=document.createElement('canvas'),lx=lamp.getContext('2d');
/* takes light away around every name, softly */
function clear(x,a){for(const n of labels){const rw=n.w+16,rh=n.h+11;x.globalAlpha=a*n.o;for(const f of[.35,.7,1])x.drawImage(pill,n.u-rw*f-(1-f)*n.w,n.v-rh,2*(rw*f+(1-f)*n.w),2*rh)}x.globalAlpha=1}
const pill=(()=>{const s=document.createElement('canvas');s.width=128;s.height=48;const x=s.getContext('2d');x.filter='blur(7px)';x.fillStyle='#000';x.beginPath();x.roundRect(14,11,100,26,13);x.fill();return s})();
/* Live, only the lights move. What lies under them (light, lines, circles) and over them (names) is drawn once, kept as two pictures, and used again
   until anything else changes: every other call of draw forgets them. On a phone this is most of the work of each picture. */
let kept=null;const layer=()=>{const s=document.createElement('canvas');return s.getContext('2d')},under=layer(),over=layer(),wipe=(x,w,h)=>{if(x.canvas.width!==w||x.canvas.height!==h){x.canvas.width=w;x.canvas.height=h}x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,w,h)};
function again(){const{X,R,E,z,hits:h}=kept;hits=h.slice();wipe(g,c.width,c.height);g.drawImage(under.canvas,0,0);g.setTransform(DPR,0,0,DPR,0,0);fly(X,R,E,z,true);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(over.canvas,0,0)}
function draw(snap=true,keep=false){if(!sw)return;if(snap){pace=speed;blend=playing?1:0}busy=fit(snap);if(!keep)kept=null;else if(kept&&!busy)return again();kept=null;const o=now(),n=o.length/(2*N),z=S*view.k,X=[],R=[],E=[],W=[],F=fast(),soft=F*blend,half=soft*SOFT*pace,rise=age=>F?mix(1,ease3(age/(.5*pace)),F):1,
  spot=(j,t)=>{const f=Math.max(0,Math.min(n-1,(t-D.t0)/STEP)),a=Math.floor(f),b=Math.min(n-1,a+1);return o[a*2*N+j]*(1-f+a)+o[b*2*N+j]*(f-a)};
 hits=[];
 for(let i=0;i<N;i++){const from=Math.max(0,A[i].born),to=Math.max(from,Math.min(END,A[i].gone||END)),p=k=>steady(t=>spot(2*i+k,t),T,half,from,to);X[i]=[cx+view.x+p(0)*z,cy+view.y+p(1)*z];
  const grow=A[i].born>0?Math.max(0,Math.min(1,(T-A[i].born)/(1.4*pace))):1,go=A[i].gone?Math.max(0,Math.min(1,(A[i].gone+1.4*pace-T)/(1.4*pace))):1,e=alive(i,T)||(A[i].gone&&T<A[i].gone+1.4*pace)?ease3(grow)*mix(go,ease3(go),F):0;E[i]=e;R[i]=steady(t=>rad(ctx(i,t)),T,half,from,to)*z*(.25+.75*e);W[i]=steady(t=>awake(i,t),T,half,from,to)}
 const J=[cx+view.x,cy+view.y],jr=JR*z;JP=[...J,jr+15*z];X[JO]=J;R[JO]=jr;E[JO]=1;/* where the circles in play are, measured from Joseph */places=[[0,0],...X.filter((_,i)=>E[i]>.5).map(p=>[(p[0]-J[0])/view.k,(p[1]-J[1])/view.k])];
 const near=new Map();if(pick!=null){const back=Math.max(10800,1.5*soft*pace),w=age=>soft?mix(1,ease3(age/(.5*pace))*ease3((back-age)/(.5*pace)),soft):1;for(let k=first(T-back);k<M.length&&M[k][0]<=T;k++){const m=M[k],j=m[1]===pick?m[2]:m[2]===pick?m[1]:null;if(j!=null)near.set(j,(near.get(j)||0)+w(T-m[0]))}}
 const dim=i=>crew?crew.on.has(i)?1:.14:pick==null||i===pick?1:near.has(i)?mix(.16,.8,Math.min(1,near.get(i))):.16;
 const act=new Float64Array(N),neb=new Float64Array(N),nt=Math.max(600,mix(3,1.5,F)*pace),nw=mix(1,Math.min(1,1200/nt),F),aw=Math.max(600,mix(1,1.5,F)*pace);for(let k=first(T-4*nt);k<M.length&&M[k][0]<=T;k++){const m=M[k],age=T-m[0];if(!inPlay(m))continue;const up=rise(age),e=nw*up*Math.exp(-age/nt);neb[m[1]]+=e;neb[m[2]]+=e;if(age<aw){const v=up*(1-age/aw)*mix(600,470,F)/aw;act[m[1]]+=v;act[m[2]]+=v}}
 /* names look for free room around their circle: never on another agent if any spot is clear */
 const put=[[JO,0]];for(let i=0;i<N;i++){if(E[i]<.3||dim(i)<.2)continue;const fresh=A[i].born>0&&T-A[i].born<5*pace;if(HUB[i]||names||hover===i||pick===i||near.has(i)||crew||view.k>1.7||fresh)put.push([i,HUB[i]||hover===i||pick===i?0:1])}
 const disks=[[...J,jr+3,JO],...X.map((p,i)=>[p[0],p[1],E[i]>.2?R[i]+(HUB[i]?5*z:1):-99,i])],boxes=[],wide=sw>660;labels=[];
 for(const[i]of put.sort((a,b)=>a[1]-b[1])){const lead=i===JO||HUB[i],nm=i===JO?'Joseph':lead&&!wide?called(i).replace(/^Joseph's a/,'A').replace(/ director$/,''):called(i),[x,y]=i===JO?J:X[i],r=i===JO?jr+5*z:R[i]+(HUB[i]?5*z:2);g.font=lead?LEAD():REST();const w=g.measureText(nm).width/2+2,h=lead?8.5:7.5;
  const opt=[[0,r+h+2],[0,-r-h-2],[r+w+4,0],[-r-w-4,0]];for(const far of[0,14,28,44])for(const[a,b]of[[.8,1],[-.8,1],[.8,-1],[-.8,-1],[0,1],[0,-1],[.4,1],[-.4,1],[.4,-1],[-.4,-1]])opt.push([a*w,b*(r+h+2+far)]);for(const v of[17,-17,32,-32])opt.push([r+w+4,v],[-r-w-4,v]);const was=spots.get(i),old=snap||!was?null:was.j;let best=null,bc=1e9;
  for(let j=0;j<opt.length&&bc>.01;j++){const u=x+opt[j][0],v=y+opt[j][1];let k=j*.02+(j?.5:0)+Math.max(0,Math.abs(opt[j][1])-r-h-2)*.03-(old===j?.9:0);const own=Math.hypot(Math.max(0,Math.abs(x-u)-w),Math.max(0,Math.abs(y-v)-h))-r;for(const d of disks){if(d[3]===i||d[2]<0)continue;const e=d[2]-Math.hypot(Math.max(0,Math.abs(d[0]-u)-w),Math.max(0,Math.abs(d[1]-v)-h));if(e>0)k+=2+e*.5;else if(-e<own+3)k+=d[3]===JO||dim(d[3])>.2?1.6:.5}for(const b of boxes){const ox=w+b[2]-Math.abs(b[0]-u),oy=h+b[3]-Math.abs(b[1]-v);if(ox>0&&oy>0)k+=6+oy}if(u-w<3||u+w>Math.min(sw-3,area[1]+8))k+=60;if(v-h<area[2]-30||v+h>area[3]+8)k+=5;if(k<bc){bc=k;best=j}}
  /* an agent's name stays off while there is no clear place for it; its details still show it */
  if(!lead&&i!==pick&&i!==hover&&bc>=2){spots.delete(i);continue}
  let[du,dv]=opt[best];boxes.push([x+du,y+dv,w,h]);/* a name glides to a new spot instead of jumping */if(!snap&&was){du=was.u+(du-was.u)*.2;dv=was.v+(dv-was.v)*.2;if(Math.abs(du-opt[best][0])+Math.abs(dv-opt[best][1])>.6)busy=true;else[du,dv]=opt[best]}spots.set(i,{j:best,u:du,v:dv});labels.push({i,u:x+du,v:y+dv,x,y,r,w,h,lead,nm,o:1})}
 /* in a fast replay a name comes and goes softly */
 if(soft&&!snap&&!calm.matches){const here=new Set;for(const n of labels){here.add(n.i);n.o=Math.min(1,(faded.has(n.i)?faded.get(n.i).o:0)+.08);faded.set(n.i,n)}for(const[i,n]of faded)if(!here.has(i)){const o=n.o-.08;if(o<=0||!E[i]){faded.delete(i);continue}const m={...n,o,u:X[i][0]+n.u-n.x,v:X[i][1]+n.v-n.y,x:X[i][0],y:X[i][1],r:R[i]};faded.set(i,m);labels.push(m)}}else{faded.clear();for(const n of labels)faded.set(n.i,n)}
 const hold=keep&&!busy;if(hold)g=under;
 wipe(g,c.width,c.height);g.drawImage(sky,0,0);g.setTransform(DPR,0,0,DPR,0,0);
 g.globalCompositeOperation='lighter';
 /* light: every active agent lights the space around it in its team's color */
 /* drawn small and enlarged: it is soft anyway, and a phone fills far fewer pixels */
 lamp.width=Math.ceil(sw/6);lamp.height=Math.ceil(sh/6);lx.setTransform(1/6,0,0,1/6,0,0);lx.globalCompositeOperation='lighter';
 for(let i=0;i<N;i++)if(E[i]){const v=(1-Math.exp(-neb[i]/3.5))*E[i]*dim(i),[x,y]=X[i];if(v<.01)continue;for(const[r,a]of[[(80+R[i]*1.3/z)*z,.4*LIGHT],[200*z,.1*LIGHT]]){lx.globalAlpha=a*v;lx.drawImage(sprite(RGB[i],'soft'),x-r,y-r,2*r,2*r)}}
 lx.globalCompositeOperation='destination-out';clear(lx,.55);
 g.drawImage(lamp,0,0,lamp.width*6,lamp.height*6);
 /* threads: what was said in the last minutes, fading. They last at least 6 seconds of viewing at high speed. */
 const th=Math.max(480,mix(6,2.5,F)*pace),tw=mix(1,Math.min(1,1500/th),F),sum=new Map(),lit=lights(),low=lit?.5:1;/* under the live lights the lines step back, so the lights stand out */if(web.width!==c.width||web.height!==c.height){web.width=c.width;web.height=c.height}wx.setTransform(1,0,0,1,0,0);wx.globalCompositeOperation='source-over';wx.clearRect(0,0,web.width,web.height);wx.setTransform(DPR,0,0,DPR,0,0);wx.globalCompositeOperation='lighter';for(let k=first(T-4.5*th);k<M.length&&M[k][0]<=T;k++){const m=M[k];if(!inPlay(m)||!E[m[1]]||!E[m[2]])continue;const age=T-m[0],p=pid(m[1],m[2]);sum.set(p,(sum.get(p)||0)+tw*Math.exp(-age/th)*(F?mix(Math.min(1,.25+age/(.3*pace)),ease3(age/(.5*pace)),F):Math.min(1,.25+age/(.3*pace))))}
 for(const[p,v]of sum){const many=F*(1-Math.exp(-v/8)),I=Math.max(0,(1-Math.exp(-v)-.05*F)/(1-.05*F))*(1+.3*many);if(I<mix(.02,.005,F))continue;const[a,b]=pair(p),q=link(a,b,X,R);let col;if(fine){col=wx.createLinearGradient(q[0],q[1],q[4],q[5]);col.addColorStop(0,rgba(RGB[a],.58*I));col.addColorStop(1,rgba(RGB[b],.58*I))}else col=rgba(RGB[a],.5*I);wx.beginPath();wx.moveTo(q[0],q[1]);wx.quadraticCurveTo(q[2],q[3],q[4],q[5]);if(fine){wx.strokeStyle=rgba(RGB[a],.07*I*LIGHT);wx.lineWidth=5+6*many;wx.stroke()}wx.strokeStyle=col;wx.lineWidth=.9+.8*I+2.4*many;wx.stroke()}
 if(near.size){const mx=Math.max(...near.values());for(const[j,k]of near)if(E[j]){const q=link(pick,j,X,R);wx.strokeStyle=rgba(RGB[j],.1+.3*k/mx);wx.lineWidth=.8+2.2*Math.sqrt(k/mx);wx.beginPath();wx.moveTo(q[0],q[1]);wx.quadraticCurveTo(q[2],q[3],q[4],q[5]);wx.stroke()}}
 wx.globalCompositeOperation='destination-out';clear(wx,.95);g.setTransform(1,0,0,1,0,0);g.globalAlpha=low;g.drawImage(web,0,0);g.globalAlpha=1;g.setTransform(DPR,0,0,DPR,0,0);
 /* Joseph: gold, always in the middle, wherever their messages go. */
 {const al=crew?.3:pick==null||pick===JO?1:near.has(JO)?.8:.3;halo(GOLD,J[0],J[1],jr*2.6,.3*LIGHT*al,'soft');g.globalCompositeOperation='source-over';g.fillStyle=`rgba(9,13,20,${.55*al})`;arc(...J,jr);g.fill();g.fillStyle=rgba(GOLD,.09*al);g.fill();g.lineWidth=1.4;g.strokeStyle=rgba(GOLD,.85*al);g.stroke();g.lineWidth=1;g.strokeStyle=rgba(GOLD,.16*al);arc(...J,jr+4.5*z);g.stroke();glyph('human',J[0],J[1],jr*.95,rgba(white(GOLD,.35),al));g.globalCompositeOperation='lighter';hits.push({i:JO,x:J[0],y:J[1],r:Math.max(jr,16)})}
 for(let i=0;i<N;i++){if(!E[i])continue;const[x,y]=X[i],r=R[i],lum=1-Math.exp(-act[i]/2.2),aw=W[i],al=E[i]*dim(i),rgb=RGB[i],k=.35+.65*aw,hub=HUB[i];
  if(hub)halo(rgb,x,y,r*2.1,(.35+.6*lum)*LIGHT*k*al);
  /* inside, a circle is darker than the space around it and still lets the lines show through */
  g.globalCompositeOperation='source-over';g.fillStyle=`rgba(8,13,21,${(hub?.66:.5)*al*(.25+.75*aw)})`;arc(x,y,r);g.fill();
  if(hub){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,rgba(rgb,(.07+.03*lum)*k*al));q.addColorStop(.6,rgba(rgb,(.06+.05*lum)*k*al));q.addColorStop(1,rgba(rgb,(.13+.12*lum)*k*al));g.fillStyle=q;g.fill()}
  /* the state of an agent is its inner light: none when paused, a tint when idle, a soft core at work, nearly white when very busy.
     It never has a sharp edge: small white dots are messages, nothing else. */
  else if(aw>.02)inner(rgb,x,y,r,lum,aw*al);
  /* paused is gray and dashed for every team */{const on=soft?ease3((aw-.2)/.6):aw<.5?0:1;if(on){g.strokeStyle=rgba(rgb,(hub?.8:.52+.2*lum)*Math.max(k,.6)*al*on);g.lineWidth=hub?1.6:1;g.stroke()}if(on<1){g.strokeStyle=rgba(REST_RING,.85*al*(1-on));g.lineWidth=hub?1.6:1.2;g.setLineDash([3,3]);g.stroke();g.setLineDash([])}}
  if(hub){g.lineWidth=1;g.strokeStyle=rgba(rgb,.17*k*al);arc(x,y,r+4.5*z);g.stroke();glyph(A[i].team,x,y,Math.max(14,Math.min(37,r*1.15)),`rgba(240,245,251,${(.45+.5*aw)*al})`,1.7);g.globalCompositeOperation='lighter'}
  else g.globalCompositeOperation='lighter';
  if(A[i].born>0&&T-A[i].born<3*pace&&T>=A[i].born){const u=(T-A[i].born)/(3*pace);halo(rgb,x,y,r*3.4,.8*(1-u)*dim(i)*mix(1,E[i],F))}
  hits.push({i,x,y,r:Math.max(r,sw<661?16:11)})}
 if(hold){g=over;wipe(g,c.width,c.height);g.setTransform(DPR,0,0,DPR,0,0)}else fly(X,R,E,z,lit);
 g.globalCompositeOperation='source-over';
 /* the circle the keyboard is on */
 if(ring!=null&&(ring===JO||E[ring])){const[x,y]=X[ring],r=R[ring]+(ring===JO||HUB[ring]?9:6);g.lineWidth=2.4;g.strokeStyle='#91c5ff';arc(x,y,r);g.stroke()}
 /* names: like notes on a figure. Whole pixels keep the letters sharp. */
 g.textAlign='center';g.textBaseline='middle';for(const{i,u,v,x,y,r,w,h,lead,nm,o}of labels){const nx=Math.max(u-w,Math.min(u+w,x)),ny=Math.max(v-h,Math.min(v+h,y)),d=Math.hypot(nx-x,ny-y);
  if(d>r+9){g.globalAlpha=.4*o;g.lineWidth=1;g.strokeStyle=i===JO?'#fedd4d':'#9fb0c3';g.beginPath();g.moveTo(x+(nx-x)/d*(r+1),y+(ny-y)/d*(r+1));g.lineTo(nx,ny);g.stroke()}
  g.globalAlpha=(i===JO&&(crew||pick!=null&&pick!==JO&&!near.has(JO))?.4:1)*o;g.font=lead?LEAD():REST();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=2*DPR;g.shadowOffsetY=DPR;g.fillStyle=i===JO?'#fedd4d':lead||hover===i||pick===i?'#e4eaf2':'#a9b8c9';g.fillText(nm,Math.round((u-w)*DPR)/DPR+w,Math.round(v*DPR)/DPR);g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetY=0}
 last_={X,R,E,J,jr};g.globalAlpha=1;if(hold){g=cg;kept={X,R,E,z,hits};again()}clock()}
/* one clock at a time: the page's update time when live, the moment shown and how long ago it was in a replay */
function clock(){const w=$('when'),live=mode==='live',ago=Math.max(0,Math.round((Date.now()/1000-D.start-T)/60));w.firstChild.textContent=live?word:pt(T,{...(old(T)?{month:'short',day:'numeric'}:{}),hour:'numeric',...(old(T)&&speed>600&&playing?{}:{minute:'2-digit'}),...(speed===1&&!old(T)?{second:'2-digit'}:{})});w.lastChild.textContent=live?wordUnder||pt(T,{weekday:'short',day:'numeric',month:'short'}):ago>2879?Math.floor(ago/1440)+' days ago':(ago>59?Math.floor(ago/60)+' h ':'')+ago%60+' min ago';mark();mini()}
function fly(X,R,E,z,lit){
 /* messages: leave the sender's edge, speed up, and shrink into the receiver's edge */
 /* from one hour per second on, single messages would only flicker: lines and light show the activity */
 g.globalCompositeOperation='lighter';const C=lit?END-HOUR+hour:T,trip=lit?192:FLY*pace,F=lit?0:fast();if(F<1)for(let k=first(C);k<M.length&&M[k][0]<=C+trip;k++){const m=M[k],a=m[1],b=m[2];if(!inPlay(m)||!E[a]||lit&&!E[b])continue;const p=Math.max(0,1-(m[0]-C)/trip),u=.35*p+.65*p*p,q=link(a,b,X,R),rgb=RGB[a],r=mrad(m[3])*Math.min(1.25,Math.max(.8,z))*(lit?1.3:1)*(1-F),s=Math.min(1,p/.14)*Math.min(1,.08+(1-p)/.22),H=on(q,u),back=Math.max(0,u-.1-.22*p),L=[],Q=[];
  for(let j=0;j<=12;j++){const v=back+(u-back)*j/12,h=on(q,v),h2=on(q,Math.min(1,v+.01)),dx=h2[0]-h[0],dy=h2[1]-h[1],d=Math.hypot(dx,dy)||1,wd=r*.85*s*(j/12);L.push([h[0]-dy/d*wd,h[1]+dx/d*wd]);Q.push([h[0]+dy/d*wd,h[1]-dx/d*wd])}
  const t0=on(q,back),gr=g.createLinearGradient(t0[0],t0[1],H[0]+.01,H[1]);gr.addColorStop(0,rgba(rgb,0));gr.addColorStop(1,rgba(white(rgb,.35),.85));g.fillStyle=gr;g.beginPath();g.moveTo(...L[0]);for(const v of L)g.lineTo(...v);for(const v of Q.reverse())g.lineTo(...v);g.fill();
  halo(rgb,H[0],H[1],r*5*s,.85);if(p<.3)halo(rgb,q[0],q[1],r*4,.5*(1-p/.3));g.fillStyle=rgba(white(rgb,.92),1);arc(H[0],H[1],r*s);g.fill();hits.push({m,x:H[0],y:H[1],r:8})}}
let labels=[],last_=null,mode='';
/* a new speed, or a pause, takes over within half a second. Visitors who ask for less motion get it at once. */
function glide(dt){const b=playing?1:0;if(pace===speed&&blend===b)return false;const k=calm.matches?1:1-Math.exp(-dt/.12);pace*=(speed/pace)**k;if(Math.abs(pace/speed-1)<.01)pace=speed;blend+=(b-blend)*k;if(Math.abs(b-blend)<.01)blend=b;return true}
/* ---- timeline ---- */
const X=(t,w=l.clientWidth)=>7+(t-V[0])/span()*(w-14),at_=(x,w=l.clientWidth)=>V[0]+(x-7)/(w-14)*span();
function setV(a,s){s=Math.max(3600,Math.min(END,s));a=Math.max(0,Math.min(END-s,a));V=[a,a+s];strip()}
/* older days are fetched when the timeline first needs them; the map goes on from the same moment */
function older(){if(all||!host.older)return Promise.resolve();if(!loading){trouble='Loading earlier days …';ui();loading=host.older().then(d=>{all=true;trouble='';take(d)}).catch(()=>{trouble='Earlier days aren\'t available right now';ui()}).finally(()=>loading=null)}return loading}
async function range(v){const whole=v==='all';if((whole||v>END)&&!all)await older();const s=whole?END:Math.min(v,END),in_=T>=V[0]&&T<=V[1],t=in_?T:(V[0]+V[1])/2,f=(t-V[0])/span();setV(t-f*s,s);if(s>2*DAY)speed=fits()[2];else suit();/* near the end a faster replay would be over at once: start with the first moment shown */if(playing&&END-T<10*speed)T=V[0];ui();draw(false)}
function zoomTime(s,t,f){if(s>END+60&&!all)older();setV(t-f*Math.max(3600,Math.min(END,s)),s);suit();ui();if(!playing)draw(false)}
const see=()=>{if(T<V[0]||T>V[1])setV(T-span()/2,span())};
/* new data in the running map: same moment, same stretch of time, same selection */
function take(d){const s=D.start-d.start,was=END,now_=T>=END,tail=V[1]>=END-1,len=span(),ix=i=>{if(i==null||i===JO)return i;const j=d.agents.findIndex(a=>a.name===A[i].name);return j<0?null:j},p=ix(pick),h=ix(hover),on=crew&&[...crew.on].map(ix).filter(i=>i!=null),n=note&&[note[0]+s,ix(note[1]),ix(note[2]),note[3]],names_=[...spots].map(([i,v])=>[ix(i),v]);
 D=d;setup();for(const k in cache)delete cache[k];peak.clear();pick=p;hover=h;ring=ix(ring);lk='';note=n&&n[1]!=null&&n[2]!=null?n:null;if(crew)crew={name:crew.name,on:new Set(on)};spots.clear();faded.clear();for(const[i,v]of names_)if(i!=null)spots.set(i,v);
 stop=stop>=was?END:stop+s;T=now_?END:Math.max(0,Math.min(END,T+s));if(grab)grab.t+=s;V=tail?[Math.max(0,END-len),END]:V.map(v=>v+s);if(V[0]<0)V=[0,Math.min(END,len)];strip();key='';dyn=null;ui();draw(false)}
const TICKS=[900,1800,3600,7200,10800,21600,43200,DAY,2*DAY,4*DAY,7*DAY],peak=new Map(),base=[0,1].map(()=>document.createElement('canvas'));
function strip(){const w=l.clientWidth;if(!w)return;const n=Math.floor((w-14)/4),bw=span()/n,k0=Math.floor(V[0]/bw),k1=Math.ceil(V[1]/bw),pk=Math.round(bw);let top=peak.get(pk);if(!top){const h=new Map();top=1;for(const m of M){const k=Math.floor(m[0]/bw),v=(h.get(k)||0)+1;h.set(k,v);if(v>top)top=v}if(peak.size>200)peak.clear();peak.set(pk,top)}
 const bars=[];for(let k=k0;k<=k1;k++){const x=X((k+.5)*bw,w)-1.2;if(x<4||x>w-6||(k+.5)*bw>END)continue;bars.push([x,Math.max(2,(first((k+1)*bw)-first(k*bw))/top*32)])}
 /* Pacific time decides where hours and days begin */
 const o=(Date.parse(new Date((D.start+V[1])*1000).toLocaleString('en-US',{timeZone:'America/Los_Angeles'})+' UTC')/1000-Math.floor(D.start+V[1])),px=(w-14)/span(),step=TICKS.find(s=>s*px>=(s<3600?72:62))||TICKS.at(-1),ticks=[];for(let u=Math.ceil((D.start+V[0]+o)/step)*step;u<=D.start+V[1]+o;u+=step){const t=u-o-D.start,x=X(t,w);if(x<22||x>w-22)continue;ticks.push([x,u%DAY===0?pt(t+60,{month:'short',day:'numeric'}):pt(t,{hour:'numeric',...(step<3600?{minute:'2-digit'}:{})})])}
 ['#46586c','#91c5ff'].forEach((col,i)=>{const q=base[i];q.width=l.width||1;q.height=l.height||1;const b=q.getContext('2d');b.scale(DPR,DPR);b.fillStyle=col;for(const[x,h]of bars){b.beginPath();b.roundRect(x,19-h/2,2.4,h,1.2);b.fill()}
  if(host.partial){const e=Math.min(w,X(host.partial-D.start,w));b.globalCompositeOperation='destination-out';b.fillStyle='#000a';for(let x=0;x<e;x+=6)b.fillRect(x,0,3,38);b.globalCompositeOperation='source-over'}
  b.fillStyle='#8ea1b5';b.font='11.5px '+FONT;b.textAlign='center';for(const[x,t]of ticks)b.fillText(t,x,49)})}
function mark(){const w=l.clientWidth,x=X(T,w),in_=T>=V[0]-1&&T<=V[1]+1,e=Math.max(0,Math.min(w,x));lg.setTransform(1,0,0,1,0,0);lg.clearRect(0,0,l.width,l.height);lg.drawImage(base[0],0,0);lg.save();lg.beginPath();lg.rect(0,0,e*DPR,39*DPR);lg.clip();lg.clearRect(0,0,e*DPR,39*DPR);lg.drawImage(base[1],0,0);lg.restore();lg.setTransform(DPR,0,0,DPR,0,0);
 if(in_){lg.fillStyle=mode==='live'?'#3dd6a355':'#91c5ff55';lg.beginPath();lg.arc(x,19,9,0,7);lg.fill();lg.fillStyle=mode==='live'?'#3dd6a3':'#fff';lg.beginPath();lg.arc(x,19,5.5,0,7);lg.fill()}
 l.setAttribute('aria-valuemin',Math.round(V[0]));l.setAttribute('aria-valuemax',Math.round(V[1]));l.setAttribute('aria-valuenow',Math.round(Math.max(V[0],Math.min(V[1],T))));l.setAttribute('aria-valuetext',pt(T,{weekday:'short',...(old(T)?{month:'short',day:'numeric'}:{}),hour:'numeric',minute:'2-digit'}))}
/* ---- details ---- */
const press=(box,list,set)=>{for(const[v,t]of list){const b=document.createElement('button');b.textContent=t;b.dataset.v=v;b.onclick=()=>{set(v);ui();draw()};$(box).append(b)}};
press('names',[[0,'Directors'],[1,'Everyone']],v=>names=v);press('lights',[[1,'On'],[0,'Off']],v=>moving=!!v);
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;let key='',was=null;const fill=(s,list,v)=>{const k=list.join('|');if(s.dataset.k!==k){s.dataset.k=k;s.replaceChildren(...list.map(([v,t])=>new Option(t,v)))}s.value=v};
function ui(){for(const e of $('names').children)e.setAttribute('aria-pressed',e.dataset.v===String(names));for(const e of $('lights').children)e.setAttribute('aria-pressed',(e.dataset.v==='1')===moving);host.lights?.(lights());list();{const[a,b]=fits(),s=span(),v=all&&s>=END-60?'all':(SPANS.find(r=>Math.abs(r[0]-s)<r[0]*.02)||['x'])[0];fill($('speed'),RATES.filter(r=>r[0]>=a&&r[0]<=b||r[0]===speed),speed);fill($('span'),v==='x'?[...SPANS,['x',s<2*DAY?Math.round(s/3600)+'h':Math.round(s/DAY)+'d']]:SPANS,v);const t=trouble||(host.partial&&V[0]<host.partial-D.start-3600?'Records before '+pt(host.partial-D.start,{month:'short',day:'numeric'})+' are probably incomplete':'');$('part').hidden=!t;$('part').textContent=t}if(was!==playing){was=playing;$('play').innerHTML=playing?svg('M9 6v12m6-12v12'):svg('M8 5v14l11-7z').replace('fill="none"','fill="currentColor"');$('play').setAttribute('aria-label',playing?'Pause':'Play')}const m=playing?'Replay · '+(RATES.find(r=>r[0]===speed)||[0,0,speed+'×'])[2]:T>=END?'live':'Replay paused';if(m!==mode){host.mode(mode=m);root.classList.toggle('is-live',m==='live');/* the first picture is drawn before the map knows it is live */if(last_)clock()}$('latest').textContent=m==='live'?word:word==='Live'?'Go live':'Latest';$('crew').hidden=!crew;$('key').hidden=!!crew;if(crew)$('crew').querySelector('span').textContent=crew.name+': '+crew.on.size+' agents';panel()}
const el=(p,tag,t,cl)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(cl)e.className=cl;p.append(e);return e};
let dyn=null;
/* The circles are a drawing, so each has a button of the same name for the keyboard and for screen readers: one Tab stop, arrow keys between agents, Enter for details. */
const li=$('list');let lk='';
function list(){const rank=i=>i===JO?0:HUB[i]?1:2,ids=[JO,...A.keys()].filter(i=>i===JO||alive(i,T)).sort((a,b)=>rank(a)-rank(b)),names_=ids.map(i=>called(i)+(i!==JO&&awake(i,T)<.5?', paused':'')),k=names_.join()+N;if(k===lk)return;lk=k;const on=li.contains(document.activeElement)?document.activeElement.dataset.name:null;
 li.replaceChildren(...ids.map((i,n)=>{const b=document.createElement('button');b.textContent=names_[n];b.dataset.name=called(i);b.tabIndex=n?-1:0;b.onfocus=()=>{for(const e of li.children)e.tabIndex=e===b?0:-1;if(b.matches(':focus-visible')){ring=hover=i;draw(false)}};b.onblur=()=>{if(ring===i){ring=hover=null;draw(false)}};b.onclick=()=>choose(i);return b}));if(on)[...li.children].find(b=>b.dataset.name===on)?.focus()}
li.onkeydown=e=>{const L=[...li.children],i=L.indexOf(document.activeElement),j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:L.length-1}[e.key];if(j==null||i<0)return;e.preventDefault();L[(j+L.length)%L.length].focus()};
const minute=t=>Math.floor(t/60);
function panel(){const s=$('side'),who=[pick,note&&note.join()].join(),k=who+(playing?minute(T/5):minute(T))+playing;if(k===key)return;const same=dyn&&key&&s.dataset.who===who;key=k;
 if(pick==null&&!note){s.hidden=true;s.replaceChildren();dyn=null;return}
 if(!same){s.hidden=false;s.dataset.who=who;s.replaceChildren();s.scrollTop=0;const x=el(s,'button','×','p-x');x.setAttribute('aria-label','Close');x.onclick=()=>choose(null);
  if(note){el(s,'h2','Message');for(const t of['From: '+called(note[1]),'To: '+called(note[2]),'Arrived: '+pt(note[0],{weekday:'short',...(old(note[0])?{month:'short',day:'numeric'}:{}),hour:'numeric',minute:'2-digit',second:'2-digit'}),'Size: about '+note[3].toLocaleString('en-US')+' tokens (estimated from its length)'])el(s,'p',t);dyn=el(s,'div');return}
  const nm=pick===JO?'Joseph':A[pick].name;el(s,'h2',pick===JO?'Joseph Bailey':called(pick)).tabIndex=-1;const role=host.role(nm);if(role)el(s,'p',role);if(pick===JO&&!TALK)el(s,'p','Joseph\'s own messages aren\'t recorded, so none are shown.');
  /* what it is doing comes first, its messages after that */
  host.details(el(s,'div',null,'p-now'),nm,n=>{const j=n==='Joseph'?JO:A.findIndex(a=>a.name===n);if(n==='Joseph'||j>=0)choose(j)});dyn=el(s,'div',null,'p-talk')}
 if(note||pick===JO&&!TALK)return;dyn.replaceChildren();const i=pick,L=[];for(let q=first(T-10800);q<M.length&&M[q][0]<=T;q++)if(M[q][1]===i||M[q][2]===i)L.push(M[q]);const by=new Map();let sent=0;for(const m of L){const j=m[1]===i?m[2]:m[1];by.set(j,(by.get(j)||0)+1);sent+=m[1]===i}
 if(i!==JO){if(!alive(i,T)){el(dyn,'p',T<A[i].born?'Not started yet at this moment.':'Closed.');return}
 /* the memory reading and its graph are for the signed-in page */
 if(!host.memory){if(awake(i,T)<.5)el(dyn,'p','Paused.');if(!A[i].log.length)el(dyn,'p','Its memory isn\'t measured yet, so its circle has a middle size.')}else el(dyn,'p',A[i].log.length&&T>=A[i].log[0][0]-900?'Context: about '+Math.round(ctx(i,T)/1000)+'k tokens'+(awake(i,T)<.5?' · paused':''):'Context: not measured');if(A[i].quiet){el(dyn,'p','Its messages aren\'t recorded.');return}
 if(host.memory){const cv=el(dyn,'canvas',null,'p-mini');cv.setAttribute('aria-label','Context over the time on the timeline, with messages below');cv.onclick=e=>{const r=cv.getBoundingClientRect();T=Math.max(0,Math.min(END,V[0]+(e.clientX-r.left)/r.width*span()));stop=END;ui();draw()}}}
 el(dyn,'h3','Messages in the last 3 hours');el(dyn,'p',sent+' sent, '+(L.length-sent)+' received');const b=el(dyn,'button','Replay these 3 hours','p-go');b.onclick=()=>{stop=T;T=Math.max(0,i===JO?0:A[i].born,T-10800);playing=true;see();ui()};if(by.size)el(dyn,'h3','Most with');
 for(const[j,q]of[...by].sort((a,b)=>b[1]-a[1]).slice(0,6)){const e=el(dyn,'button',null,'p-l');el(e,'b',called(j));el(e,'span',q);e.onclick=()=>choose(j)}}
function mini(){const v=$('mini');if(!v||pick==null||pick===JO)return;const w=v.clientWidth;if(v.width!==w*DPR){v.width=w*DPR;v.height=74*DPR}const x=v.getContext('2d'),L=A[pick].log;x.setTransform(DPR,0,0,DPR,0,0);x.clearRect(0,0,w,74);const X=t=>(t-V[0])/span()*w,mx=Math.max(1,...L.map(p=>p[1]));x.fillStyle=rgba(RGB[pick],.2);x.strokeStyle=rgba(RGB[pick],.9);x.beginPath();L.forEach(p=>x.lineTo(X(p[0]),50-p[1]/mx*46));x.stroke();if(L.length){x.lineTo(X(L.at(-1)[0]),50);x.lineTo(X(L[0][0]),50);x.fill()}
 x.fillStyle=rgba(RGB[pick],.55);for(let k=first(V[0]);k<M.length&&M[k][0]<=V[1];k++){const m=M[k];if(m[1]===pick)x.fillRect(X(m[0]),55,.8,8);else if(m[2]===pick)x.fillRect(X(m[0]),64,.8,8)}x.fillStyle='#fff';x.fillRect(X(T)-.5,0,1.2,74)}
/* a project: its agents stay lit, and only the messages between them move */
function team(name,list){crew=name&&list.length?{name,on:new Set(list)}:null;pick=note=null;stop=END;key='';dyn=null;ui();draw(false)}
const replay=()=>{T=V[0];stop=END;speed=fits()[2];playing=true;ui()};$('crew').querySelector('.p-off').onclick=()=>{team();host.left?.()};
function choose(i){const was=pick,a=document.activeElement,here=li.contains(a)||$('side').contains(a);if(crew&&i!=null){crew=null;host.left?.()}pick=i;note=null;stop=END;key='';dyn=null;ui();
 /* the keyboard moves to the details and back to the same agent */
 if(here){if(i!=null)$('side').querySelector('h2')?.focus();else if(was!=null)[...li.children].find(b=>b.dataset.name===called(was))?.focus()}draw(false)}
/* one day of the replay, from a link outside the map; both ends in seconds since 1970 */
async function day(a,b){if(a<D.start-60&&!all)await older();if(b<=D.start)return;crew=pick=note=null;host.left?.();key='';dyn=null;const s=Math.max(0,a-D.start),e=Math.min(END,b-D.start);setV(s,e-s);T=s;stop=e;speed=600;playing=true;ui();draw(false)}
/* ---- controls ---- */
$('play').onclick=()=>{if(!playing&&T>=stop){if(stop>=END)T=V[0];stop=END}playing=!playing;ui()};
$('latest').onclick=()=>{T=stop=END;playing=false;setV(END,span());ui();draw()};
$('speed').onchange=e=>{speed=+e.target.value;ui()};$('span').onchange=e=>{const v=e.target.value;if(v!=='x')range(v==='all'?v:+v)};
$('gear').onclick=()=>{$('pop').hidden=!$('pop').hidden;$('gear').setAttribute('aria-pressed',!$('pop').hidden)};
const full=v=>{document.body.classList.toggle('immersive',v);$('full').innerHTML=svg(v?'M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');$('full').setAttribute('aria-label',v?'Leave full screen':'Full screen');view={k:1,x:0,y:0};size();draw(true,lights())};
$('full').onclick=()=>{const v=!big();full(v);const d=document;if(v)d.documentElement.requestFullscreen?.().catch(()=>{});else if(d.fullscreenElement)d.exitFullscreen()};live(document,'fullscreenchange',()=>{if(!document.fullscreenElement&&big())full(false)});
/* On a phone the map can't be lost: zoomed out it goes back to its middle, and zoomed in, at least one circle stays in view. */
const hold=()=>{if(!phone.matches)return;if(view.k<=1.01){view.x=view.y=0;return}let near=null;for(const[u,v]of places){const x=cx+view.x+u*view.k,y=cy+view.y+v*view.k,dx=x-Math.max(area[0]+30,Math.min(area[1]-30,x)),dy=y-Math.max(area[2]+30,Math.min(area[3]-30,y)),d=Math.hypot(dx,dy);if(!near||d<near[0])near=[d,dx,dy]}if(near){view.x-=near[1];view.y-=near[2]}},whole=()=>{view={k:1,x:0,y:0};root.classList.remove('zoomed');draw()};
const zoom=(k,x,y)=>{k=Math.max(.6,Math.min(6,k));const f=k/view.k,u=x-cx,v=y-cy;view={k,x:u-(u-view.x)*f,y:v-(v-view.y)*f};hold();root.classList.toggle('zoomed',view.k>1.01);if(!playing)draw(false)},mid=()=>[(area[0]+area[1])/2,(area[2]+area[3])/2];$('plus').onclick=()=>zoom(view.k*1.35,...mid());$('minus').onclick=()=>zoom(view.k/1.35,...mid());
const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},find=(x,y)=>{for(const h of hits)if(h.i!=null&&Math.hypot(h.x-x,h.y-y)<=h.r)return h;let b=null;for(const h of hits)if(h.m&&Math.hypot(h.x-x,h.y-y)<=h.r)b=h;return b};
/* Phones have no full screen button, so there a finger moves the map as soon as it is zoomed in; until then it scrolls the page. */
const P=new Map(),drags=()=>big()||view.k>1.01&&phone.matches&&document.body.classList.contains('visitor');let moved=0,pinch=null;c.onpointerdown=e=>{if(e.pointerType!=='touch'||drags())try{c.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,at(e));if(P.size===1)moved=0;pinch=null};
c.onpointermove=e=>{const p=P.get(e.pointerId),q=at(e);if(!p){const h=find(...q),i=h&&h.i!=null?h.i:null;c.style.cursor=h?'pointer':'default';if(i!==hover){hover=i;if(!playing)draw(false)}return}
 const dx=q[0]-p[0],dy=q[1]-p[1];P.set(e.pointerId,q);moved+=Math.hypot(dx,dy);if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(view.k*d/pinch,(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d;moved=99}else if(moved>6&&(e.pointerType!=='touch'||drags())){view.x+=dx;view.y+=dy;hold();if(!playing)draw(false)}};
c.onpointerup=c.onpointercancel=e=>{P.delete(e.pointerId);if(!P.size&&moved<=6&&e.type==='pointerup'){const h=find(...at(e));if(h&&h.m){choose(null);note=h.m;key='';dyn=null;ui();draw(false)}else choose(h&&h.i!==pick?h.i:null)}};c.onpointerleave=()=>{hover=kept=null};
c.onwheel=e=>{if(!big()&&!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(view.k*Math.exp(-e.deltaY*.0015),...at(e))};c.ondblclick=whole;
/* timeline: click to jump, drag to move, drag the dot to scrub, pinch or scroll to zoom. Up and down swipes stay with the page. */
const lx_=e=>e.clientX-l.getBoundingClientRect().left,seek=x=>{T=Math.max(0,Math.min(END,at_(x)));stop=END;ui();draw(false)},Q=new Map();
l.onpointerdown=e=>{if(e.button)return;l.setPointerCapture(e.pointerId);const x=lx_(e);Q.set(e.pointerId,x);if(Q.size===2){const[a,b]=[...Q.values()];grab={kind:'pinch',d:Math.max(20,Math.abs(a-b)),s:span(),t:at_((a+b)/2)};return}grab={kind:T>=V[0]&&T<=V[1]&&Math.abs(X(T)-x)<=(e.pointerType==='touch'?20:11)?'dot':'pan',x,t:at_(x),far:false}};
l.onpointermove=e=>{const x=lx_(e);if(!Q.has(e.pointerId)||!grab){l.style.cursor=Math.abs(X(T)-x)<=11?'ew-resize':'pointer';return}Q.set(e.pointerId,x);
 if(grab.kind==='pinch'){if(Q.size<2)return;const[a,b]=[...Q.values()],w=l.clientWidth;zoomTime(grab.s*grab.d/Math.max(20,Math.abs(a-b)),grab.t,((a+b)/2-7)/(w-14));return}
 if(!grab.far&&Math.abs(x-grab.x)<5)return;grab.far=true;if(grab.kind==='dot')return seek(x);l.style.cursor='grabbing';const a=grab.t-(x-7)/(l.clientWidth-14)*span();if(a<-60&&!all)older();setV(a,span());ui();if(!playing)draw(false)};
l.onpointerup=l.onpointercancel=e=>{const x=lx_(e),g0=grab;if(!Q.delete(e.pointerId))return;if(g0&&g0.kind!=='pinch'&&!g0.far&&e.type==='pointerup')seek(x);if(!Q.size)grab=null;l.style.cursor='pointer'};
l.addEventListener('wheel',e=>{const w=l.clientWidth,f=Math.max(0,Math.min(1,(lx_(e)-7)/(w-14))),d=document.scrollingElement;if(!e.ctrlKey&&!e.metaKey){if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();const a=V[0]+e.deltaX/w*span();if(a<-60&&!all)older();setV(a,span());ui();if(!playing)draw(false);return}
  /* a page that can scroll keeps its scrolling */if(!big()&&d.scrollHeight>innerHeight+2)return}e.preventDefault();zoomTime(span()*Math.exp(Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?.012:.004)),V[0]+f*span(),f)},{passive:false,signal:off.signal});
l.onkeydown=e=>{const s=span(),d={ArrowLeft:-s/288,ArrowDown:-s/288,ArrowRight:s/288,ArrowUp:s/288,PageDown:-s/24,PageUp:s/24,Home:V[0]-T,End:V[1]-T}[e.key];if(d!=null&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(T+d<-60&&!all)older();T=Math.max(0,Math.min(END,T+d));stop=END;if(T<V[0])setV(T,s);else if(T>V[1])setV(T-s,s);ui();draw(false)}else if(!e.ctrlKey&&!e.metaKey&&/^[-+=_]$/.test(e.key)){e.preventDefault();const t=T>=V[0]&&T<=V[1]?T:(V[0]+V[1])/2;zoomTime(s*(/[-_]/.test(e.key)?1.5:1/1.5),t,(t-V[0])/s)}};
live(window,'keydown',e=>{if(!shown||/INPUT|SELECT|DIALOG/.test(e.target.tagName))return;if(e.key==='Escape'){if(pick!=null||note)choose(null);else if(crew){team();host.left?.()}else if(big())full(false)}});const refit=()=>{const m=measure();if(m&&m!==room){size();draw()}},ro=new ResizeObserver(refit);ro.observe(root);ro.observe(l);/* names measured in a stand-in font are placed again once the real one is here */
{const early=!document.fonts?.check('12px '+getComputedStyle(document.body).fontFamily);document.fonts?.ready.then(()=>{if(early)room='';refit()})}
/* a slow device drops to simpler drawing once, instead of stuttering; if that isn't enough, the live lights stop */
function ease(real,t){/* while the page still loads, a slow picture says nothing about the device */if(t<4000||document.hidden||document.body.classList.contains('booting')){slow=0;return}slow=slow*.95+Math.min(100,real)*.05;if(fine&&slow>30){fine=false;slow=0;size()}else if(!fine&&!playing&&moving&&slow>70){moving=false;ui()}}
const io=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});io.observe(c);
let last=0;function tick(t){if(off.signal.aborted)return;const real=t-last,dt=Math.min(.1,real/1000);last=t;const turn=glide(dt);if(shown&&playing){const in_=T>=V[0]&&T<=V[1];T+=dt*speed;if(in_&&T>V[1]&&V[1]<END&&!grab)setV(T-span()*.1,span());if(T>=stop){T=stop;playing=false}ui();draw(false);
  ease(real,t)}else if(shown&&seen&&lights()){hour=(hour+dt*120)%HOUR;/* no waiting through a quiet stretch */{const m=M[first(END-HOUR+hour)];if(m&&m[0]>END-HOUR+hour+200)hour=m[0]-END+HOUR-200}/* thirty pictures a second are enough here */if(busy||turn||t-drawn>30){drawn=t;draw(false,!turn)}ease(real,t)}else if(shown&&(busy||turn))draw(false);requestAnimationFrame(tick)}
full(host.big||false);ui();requestAnimationFrame(t=>{last=t;tick(t)});
return{get A(){return A},get N(){return N},get D(){return D},get M(){return M},get HUB(){return HUB},get END(){return END},get V(){return V},get all(){return all},take,range,day,whole,JO,track,rad,ctx,alive,draw,full,pick:choose,team,replay,word:(t,u='')=>{if(t!==word||u!==wordUnder){word=t;wordUnder=u;ui();draw()}},get crew(){return crew&&crew.name},at:t=>{T=t;playing=false;ui();draw()},set:o=>{if(o.speed)speed=o.speed;if(o.names!=null)names=o.names;if(o.light!=null)LIGHT=o.light;if(o.fine!=null){fine=o.fine;size()}ui();draw()},
 show:v=>{shown=v;if(!v&&big())full(false);if(v){size();draw()}},hits:()=>hits,labels:()=>labels,geo:()=>last_,play:v=>{playing=v;ui()},get T(){return T},get fine(){return fine},
 /* safe to swap for newer data: at the end, with nothing open */
 idle:()=>!playing&&T>=END&&V[1]>=END-1&&!grab&&!loading&&pick==null&&!note&&!crew&&!big()&&view.k===1,close:()=>{off.abort();ro.disconnect();io.disconnect();$('names').replaceChildren();$('lights').replaceChildren();li.replaceChildren()}}}
