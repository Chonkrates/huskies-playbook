// Huskies Defence – play animation. Moves the chips of a drawn play along engine.js' `anim` data; the drawing itself is not changed.
// Steps: Pre snap → Post snap → Delayed → Run fit (only the steps a call really has).
const Anim=(()=>{
 const $=i=>document.getElementById(i);
 const NAMES={pre:'Pre snap',snap:'Post snap',delayed:'Delayed',fit:'Run fit'}, DUR={pre:.7,snap:1.5,delayed:1.4,fit:1.3};  // seconds – change the timing here
 const ICON={play:'<svg viewBox="0 0 18 18"><path d="M4 2v14l12-7z"/></svg>',pause:'<svg viewBox="0 0 18 18"><path d="M4 2h3.500v14H4zM10.500 2H14v14h-3.500z"/></svg>'};
 const clamp=v=>Math.max(0,Math.min(1,v)), ease=v=>v*v*v*(v*(6*v-15)+10);   // smooth start and stop
 let items=[],steps=[],T=0,t=0,until=0,raf=0,last=0,speed=1,key='';
 // round the corners of a path and measure it, so a chip glides through a bend
 function track(p){
  const o=[p[0]];
  for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],cut=(m,n)=>{const d=Math.hypot(n[0]-m[0],n[1]-m[1]),k=Math.min(30,d/2)/(d||1);return [m[0]+(n[0]-m[0])*k,m[1]+(n[1]-m[1])*k];},s=cut(b,a),e=cut(b,c);
   for(let j=0;j<=12;j++){const u=j/12,v=1-u;o.push([v*v*s[0]+2*v*u*b[0]+u*u*e[0],v*v*s[1]+2*v*u*b[1]+u*u*e[1]]);}}
  if(p.length>1)o.push(p[p.length-1]);
  const len=[0];for(let i=1;i<o.length;i++)len.push(len[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));
  return u=>{const L=u*len[len.length-1];let i=1;while(i<o.length-1&&len[i]<L)i++;if(o.length<2)return o[0];
   const k=(L-len[i-1])/((len[i]-len[i-1])||1);return [o[i-1][0]+(o[i][0]-o[i-1][0])*k,o[i-1][1]+(o[i][1]-o[i-1][1])*k];};
 }
 const nm=id=>(PB.roster[id]||PB.dbs[id])[0];
 function captions(anim){
  const of=(f)=>Object.keys(anim).filter(id=>f(anim[id])).map(nm).join(', '), out={pre:'Alignment before the snap.'};
  const r=of(a=>a.phase==='snap'&&!a.drop&&!a.lock),d=of(a=>a.drop),m=of(a=>a.lock);
  out.snap=[r&&'Rush: '+r,d&&'Drop: '+d,m&&'Man: '+m].filter(Boolean).join(' · ');
  out.delayed='Delayed: '+of(a=>a.phase==='delayed'); out.fit='Run fit: '+of(a=>a.phase==='fit'); return out;
 }
 let caps={};
 function load(svg,anim,k){
  const same=k===key; key=k; caps=captions(anim);
  const used=['pre',...['snap','delayed','fit'].filter(p=>Object.values(anim).some(a=>a.phase===p))];
  let at=0; steps=used.map(id=>({id,from:at,to:at+=DUR[id]})); T=at;
  const by={}; for(const id in anim)by[id]={a:anim[id],step:steps.find(s=>s.id===anim[id].phase),pos:track(anim[id].pts),chip:[],pill:[],route:[]};
  const chip=new Set();
  svg.querySelectorAll('rect.chip').forEach(r=>{const g=by[r.dataset.p],l=r.nextElementSibling,b=l.nextElementSibling,n=b.nextElementSibling;[r,l,b,n].forEach(e=>chip.add(e)); if(g){g.chip=[r,l];g.pill=[b,n];}});
  svg.querySelectorAll('[data-p]').forEach(e=>{const g=by[e.dataset.p]; if(g&&!chip.has(e))g.route.push(e);});
  items=Object.values(by);
  $('phases').innerHTML=steps.map((s,i)=>`<button data-i="${i}">${NAMES[s.id]}</button>`).join('');
  $('tl').style.display=steps.length>1?'grid':'none';
  if(!same){stop();t=0;} else t=Math.min(t,T);
  draw();
 }
 function draw(){
  const dim=1-.75*clamp(t/.35);                                    // routes that are not running yet step back
  for(const g of items){
   const u=clamp((t-g.step.from)/(g.step.to-g.step.from)),p=g.pos(ease(u)),s=g.a.pts[0];
   const mv=`translate(${(p[0]-s[0]).toFixed(1)} ${(p[1]-s[1]).toFixed(1)})`,on=u>0?dim+(1-dim)*clamp(u*4):dim;
   g.chip.forEach(e=>e.setAttribute('transform',mv));
   g.pill.forEach(e=>{e.setAttribute('transform',mv);e.setAttribute('opacity',(g.a.lock?1:1-clamp(u*5)).toFixed(2));});
   g.route.forEach(e=>e.setAttribute('opacity',on.toFixed(2)));
  }
  $('time').value=Math.round(t/T*1000);
  const i=now(); [...$('phases').children].forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j);});
  const c=caps[steps[i].id]; if($('cap').textContent!==c)$('cap').textContent=c;
  $('time').setAttribute('aria-valuetext',NAMES[steps[i].id]);
  const ic=raf?'pause':'play'; if($('play').dataset.s!==ic){$('play').dataset.s=ic;$('play').innerHTML=ICON[ic];$('play').setAttribute('aria-label',raf?'Pause':'Play');}
 }
 const now=()=>{const i=steps.findIndex(s=>t<=s.to+1e-6);return i<0?steps.length-1:i;};
 function tick(n){ t=Math.min(until,t+Math.min(.05,(n-last)/1000)*speed); last=n; raf=t<until?requestAnimationFrame(tick):0; draw(); }
 function run(to){ cancelAnimationFrame(raf); until=to; last=performance.now(); raf=requestAnimationFrame(tick); draw(); }
 function stop(){ cancelAnimationFrame(raf); raf=0; }
 function jump(v){ stop(); t=v; draw(); }
 function play(){ if(t>=T-.001)t=0; run(T); }
 function step(i){ const s=steps[i]; if(!s)return; if(i===0)return jump(0); t=s.from; run(s.to); }          // plays exactly one step, then waits
 $('play').onclick=()=>{ if(raf){stop();draw();} else play(); };
 $('next').onclick=()=>{ const s=steps.find(s=>s.id!=='pre'&&t<s.to-.001); if(!s)return; if(t<s.from)t=s.from; run(s.to); };
 $('prev').onclick=()=>{ const s=[...steps].reverse().find(s=>s.id!=='pre'&&t>s.from+.001); jump(s&&s!==steps[1]?s.from:0); };
 $('time').oninput=e=>jump(e.target.value/1000*T);
 $('speed').onclick=e=>{ speed=speed===1?.5:speed===.5?.25:1; e.target.textContent={1:'1×',.5:'½×',.25:'¼×'}[speed]; };
 $('phases').onclick=e=>{ const b=e.target.closest('button'); if(b)step(+b.dataset.i); };
 return {load,play,jump,get t(){return t;},get T(){return T;},get steps(){return steps;}};
})();
