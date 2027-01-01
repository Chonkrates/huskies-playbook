// Huskies Defence – play engine (rules + SVG drawing). Shared by the Play Maker, the matrix and the Notion sync.

const C=360,LOS=112,OLY=104,TECHY=140,GAPY=80,Z=1.2,G="#8C9198",PILL="#26272B",RING="#F4F5F6";
// ---- GRID ----------------------------------------------------------------------------------------
// 1 column = 1/3 of an offensive lineman. Every player in the box owns 3 columns (inside shade | head-up | outside shade),
// a split between two players = 2 columns -> one player step = 5 columns. Gaps are the 2 split columns.
// Techniques: C 0/1 · G 2i/2/3 · T 4i/4/5 · TE 6i/6/7 · wing 8i/8/9.   Depth: yards everywhere.
const COL=0.42;          // yards per column (player step 5 cols = 2.1 yds)
const PXC=12.8;          // run view: pixels per column
const TCOL={'0':0,'1':1,'2i':4,'2':5,'3':6,'4i':9,'4':10,'5':11,'6i':14,'6':15,'7':16,'8i':19,'8':20,'9':21};
const GCOL={A:2.5,B:7.5,C:12.5,D:17.5};
const TOFF=Object.fromEntries(Object.entries(TCOL).map(([k,v])=>[k,v*PXC]));
const GOFF=Object.fromEntries(Object.entries(GCOL).map(([k,v])=>[k,v*PXC]));
// NCAA field (yards from the middle of the field): hashes 40 ft apart, numbers centred 8 yds from the sideline
const FIELD={half:26.67,hash:6.67,numbers:18.67};
const LEVEL={dl:1,edge:2,lb:4,apex:5,press:1,off:5,safety2:10,safety1:13};
let BALL='M';            // ball position: L = left hash, M = middle, R = right hash (screen)
const ROWS={los:104,dl:170,lb:250,edge:190};
const LV={dl:'#E5484D',lb:'#F59E0B',edge:'#8B5CF6',db:'#0EA5E9'};
let STR='L';
const side=t=>t==='S'?(STR==='L'?-1:1):t==='W'?(STR==='L'?1:-1):t==='L'?-1:1;
function X(tok){ if(typeof tok==='number')return tok; if(tok==='0')return C; const s=side(tok[0]),k=tok.slice(1); return C+s*(k in GOFF?GOFF[k]:TOFF[k]); }
const Y=v=>typeof v==='number'?v:ROWS[v];
function gaps(){ // available gaps: A,B,C both sides, D on strength (TE) side
  const g=[]; for(const sd of ['S','W']) for(const k of ['A','B','C','D']){ if(k==='D'&&sd==='W')continue; g.push({id:sd+k,x:X(sd+k)}); } return g; }
function head(p,q,size=14.4,w=.55){const a=Math.atan2(q[1]-p[1],q[0]-p[0]),bx=q[0]-size*Math.cos(a),by=q[1]-size*Math.sin(a),px=-Math.sin(a)*size*w,py=Math.cos(a)*size*w;
 return [`${q[0]},${q[1]} ${bx+px},${by+py} ${bx-px},${by-py}`,[bx,by]];}
const TG=(id,s)=>s.replace(/<(rect|text|line|polyline|polygon|circle|path) /g,`<$1 data-p="${id}" `);
const GN=g=>({S:'strong',W:'weak',L:'left',R:'right'}[g[0]]||'')+' '+g[1]+' gap';
const pl=pts=>pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
function build(fk,pk,ck){
 const F=PB.fronts[fk],P=PB.pressures[pk],R=PB.roster,GA=gaps(),warns=[];
 const pl_={}; for(const id in F.pos){const [t,r]=F.pos[id]; pl_[id]={x:X(t),y:Y(r)};}
 const claimed=new Set(),moves=[];
 for(const id in P.rush){const r=P.rush[id],me=pl_[id]; if(!me){warns.push(R[id][1]+' not in this front');continue;}
  let g;
  if(r.gap){g=GA.find(z=>z.id===r.gap);}
  else if(r.slant){const dir=side(r.slant); const c=GA.filter(z=>dir<0?z.x<me.x-2:z.x>me.x+2).sort((a,b)=>Math.abs(a.x-me.x)-Math.abs(b.x-me.x)); g=c[0];}
  if(!g){warns.push(R[id][1]+': no gap available');continue;}
  if(claimed.has(g.id))warns.push('Two rushers in '+g.id.slice(1)+' gap');
  claimed.add(g.id); moves.push({id,g,seq:r.seq,delayed:r.delayed});}
 // run fits: greedy nearest unclaimed gap for everyone not rushing
 const fitters=Object.keys(pl_).filter(id=>!P.rush[id]); const pairs=[];
 for(const id of fitters)for(const g of GA)if(!claimed.has(g.id))pairs.push([Math.abs(g.x-pl_[id].x)+(pl_[id].y-OLY)*.15,id,g]);
 pairs.sort((a,b)=>a[0]-b[0]); const fit={};
 for(const [,id,g] of pairs){if(fit[id]||claimed.has(g.id))continue; fit[id]=g; claimed.add(g.id);}
 return {pl_,moves,fit,warns};
}
function render(fk,pk,ck){
 const F=PB.fronts[fk],P=PB.pressures[pk],R=PB.roster,{pl_,moves,fit,warns}=build(fk,pk,ck);
 const name=[F.name,P.rush&&Object.keys(P.rush).length?P.name:null].filter(Boolean).join(' ');
 const H=380;let o=[];
 const nw=Math.max(94,name.length*15.5+28);
 o.push(`<rect x="12" y="12" width="${nw}" height="34" rx="8" fill="${PILL}"/><text x="${12+nw/2}" y="36" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" letter-spacing="3">${name.toUpperCase()}</text>`);
 let tx=30+nw; const tags=[['FRONT','Under'],['ALIGN',F.name]]; if(P.type)tags.push(['TYPE',P.type]);
 for(const [a,b] of tags){const w=a.length*7.6+b.length*7.4+30;
  o.push(`<rect x="${tx}" y="17" width="${w}" height="24" rx="12" fill="none" stroke="rgba(140,140,140,.55)"/><text x="${tx+12}" y="33" font-size="10" font-weight="700" fill="${G}" letter-spacing="1">${a}</text><text x="${tx+12+a.length*7.6+6}" y="33" font-size="12" font-weight="700" fill="${G}">${b}</text>`); tx+=w+8;}
 if(tx<590)o.push(`<text x="700" y="35" text-anchor="end" font-size="11" font-weight="600" fill="${G}">Huskies Defence</text>`);
 for(let gx=24;gx<720;gx+=24)o.push(`<line x1="${gx}" x2="${gx}" y1="56" y2="336" stroke="rgba(140,140,140,.12)"/>`);
 for(let gy=80;gy<336;gy+=24)o.push(`<line x1="0" x2="720" y1="${gy}" y2="${gy}" stroke="rgba(140,140,140,.12)"/>`);
 const s=[];
 s.push(`<rect x="84" y="${TECHY-21}" width="552" height="28" rx="8" fill="#8C8C8C" fill-opacity=".12"/>`);
 for(const sd of [-1,1])for(const k in TOFF){if(k==='0'&&sd>0)continue;const x=C+sd*TOFF[k],m=['0','2','4','6','8'].includes(k);
  s.push(`<line x1="${x}" x2="${x}" y1="${TECHY-19}" y2="${m?TECHY-11:TECHY-14}" stroke="${m?'#7B8088':'rgba(140,140,140,.45)'}" stroke-width="${m?1.6:1}"/><text x="${x}" y="${TECHY+3}" text-anchor="middle" font-size="${m?12.5:10}" font-weight="${m?800:500}" fill="${m?'#7B8088':G}">${k}</text>`);}
 s.push(`<line x1="70" x2="650" y1="${LOS}" y2="${LOS}" stroke="rgba(140,140,140,.6)" stroke-width="1.4" stroke-dasharray="2 4"/>`);
 for(const g of gaps())s.push(`<text x="${g.x}" y="${GAPY}" text-anchor="middle" font-size="12" font-weight="800" fill="${G}" letter-spacing="1">${g.id[1]}</text>`);
 for(const off of [-128,-64,0,64,128])s.push(off?`<circle cx="${C+off}" cy="${OLY-2}" r="10" fill="none" stroke="${G}" stroke-width="2"/>`:`<rect x="${C-10}" y="${OLY-12}" width="20" height="20" rx="2" fill="none" stroke="${G}" stroke-width="2"/>`);
 const tex=C+side('S')*15*PXC; s.push(`<circle cx="${tex}" cy="${OLY-2}" r="10" fill="#3B82F6" fill-opacity=".3" stroke="#3B82F6" stroke-width="2"/>`);
 for(const id in fit){const p=pl_[id],g=fit[id],a=[p.x,p.y-15],b=[g.x,OLY];
  s.push(TG(id,`<polyline points="${pl([a,b])}" fill="none" stroke="${G}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="7 5"/><path d="M${b[0]-5} ${b[1]-5} L${b[0]+5} ${b[1]+5} M${b[0]+5} ${b[1]-5} L${b[0]-5} ${b[1]+5}" stroke="${G}" stroke-width="2.2" stroke-linecap="round"/>`));}
 const seqs=[];
 for(const m of moves){const p=pl_[m.id],col=LV[R[m.id][2]],a=[p.x,p.y-15];
  const pts=m.delayed?[a,[m.g.x+side('W')*14,OLY+6],[m.g.x,50]]:[a,[m.g.x,58]];
  const [hp,bb]=head(pts[pts.length-2],pts[pts.length-1]); const line=pts.slice(0,-1).concat([bb]);
  s.push(TG(m.id,`<polyline points="${pl(line)}" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"${m.delayed?' stroke-dasharray="7 5"':''}/><polygon points="${hp}" fill="${col}"/>`));
  if(m.seq){const e=pts[pts.length-1],q=pts[pts.length-2],an=Math.atan2(e[1]-q[1],e[0]-q[0]);seqs.push([e[0]+Math.cos(an)*14,e[1]+Math.sin(an)*14,col,m.seq,m.id]);}}
 for(const [x,y,c,n,id] of seqs)s.push(TG(id,`<circle cx="${x}" cy="${y}" r="9.5" fill="${c}" stroke="${RING}" stroke-width="2"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">${n}</text>`));
 // chips + pills with overlap push-down
 const pills=Object.keys(pl_).map(id=>{const p=pl_[id],tw=R[id][1].length*6.9*Z+12;return {id,l:p.x-tw/2,r:p.x+tw/2,y:p.y+12*Z+5,dy:0};}).sort((a,b)=>a.y-b.y||a.l-b.l);
 for(let i=0;i<pills.length;i++)for(let j=i+1;j<pills.length;j++){const a=pills[i],b=pills[j];if(Math.abs(a.y-b.y)<10&&b.l<a.r+4&&a.l<b.r+4){const lo=(a.r-a.l)<(b.r-b.l)?a:b;if(!lo.dy){lo.dy=22;lo.y+=22;}}}
 const dy={};pills.forEach(p=>dy[p.id]=p.dy);
 for(const id in pl_){const p=pl_[id],[l,nm,lv]=R[id],w=(l.length>1?28:24)*Z,hh=24*Z,tw=nm.length*6.9*Z+12,py=p.y+12*Z+5+dy[id];
  s.push(TG(id,`<rect class="chip" x="${p.x-w/2}" y="${p.y-hh/2}" width="${w}" height="${hh}" rx="${6*Z}" fill="${LV[lv]}" stroke="${RING}" stroke-width="2"/><text x="${p.x}" y="${p.y+4.5*Z}" text-anchor="middle" font-size="${12*Z}" font-weight="900" fill="#fff">${l}</text>`));
  s.push(TG(id,`<rect x="${p.x-tw/2}" y="${py}" width="${tw}" height="${17*Z}" rx="${8.5*Z}" fill="${PILL}"/><text x="${p.x}" y="${py+12*Z}" text-anchor="middle" font-size="${10*Z}" font-weight="800" fill="#F4F5F6" letter-spacing=".4">${nm.toUpperCase()}</text>`));}
 o.push(`<g transform="translate(0,40)">${s.join('')}</g>`);
 const fy=H-44,cy=fy+22; o.push(`<line x1="12" x2="708" y1="${fy}" y2="${fy}" stroke="rgba(140,140,140,.55)"/>`);
 let lx=24; const lab=(x,t)=>`<text x="${x}" y="${cy+4}" font-size="12" font-weight="700" fill="${G}">${t}</text>`;
 for(const [lv,t] of [['dl','DL'],['lb','LB'],['edge','Edge']]){o.push(`<rect x="${lx}" y="${cy-6}" width="12" height="12" rx="3" fill="${LV[lv]}"/>`+lab(lx+18,t));lx+=64;}
 o.push(`<line x1="${lx}" x2="${lx+22}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="2.4" stroke-dasharray="0.1 5" stroke-linecap="round"/><circle cx="${lx+26}" cy="${cy}" r="3.5" fill="none" stroke="${G}" stroke-width="1.6"/>`+lab(lx+36,'Pre snap'));lx+=108;
 o.push(`<line x1="${lx}" x2="${lx+18}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="3"/><polygon points="${lx+26},${cy} ${lx+17},${cy-5} ${lx+17},${cy+5}" fill="${G}"/>`+lab(lx+32,'Post snap'));lx+=112;
 o.push(`<line x1="${lx}" x2="${lx+18}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="3" stroke-dasharray="5 4"/><polygon points="${lx+26},${cy} ${lx+17},${cy-5} ${lx+17},${cy+5}" fill="${G}"/><circle cx="${lx+38}" cy="${cy}" r="7.5" fill="${G}"/><text x="${lx+38}" y="${cy+3.5}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff">2</text>`+lab(lx+50,'Delayed'));lx+=118;
 o.push(`<line x1="${lx}" x2="${lx+20}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="2" stroke-dasharray="5 4"/><path d="M${lx+22} ${cy-5} L${lx+32} ${cy+5} M${lx+32} ${cy-5} L${lx+22} ${cy+5}" stroke="${G}" stroke-width="2" stroke-linecap="round"/>`+lab(lx+40,'Run Fit'));
 const jobs={}; const TN=t=>t==='0'?'0 technique':(t.slice(1)+' technique '+(t[0]==='S'?'strong':'weak')+' side');
 for(const id in F.pos){const t=F.pos[id][0]; jobs[id]=[`Align: ${TN(t)}`];}
 for(const m of moves){const n=m.seq?` ${'①②③'[m.seq-1]}`:''; jobs[m.id].push(m.delayed?`Delayed${n}: attack the ${GN(m.g.id)} – go only after ① has moved`:`Post snap${n}: attack the ${GN(m.g.id)}`);}
 for(const id in fit)jobs[id].push(`Run fit: ${GN(fit[id].id)}`);
 // movement for the animation (centre points of the chips): snap = post snap, delayed, fit = run fit
 const anim={};
 for(const m of moves){const p=pl_[m.id]; anim[m.id]={phase:m.delayed?'delayed':'snap',seq:m.seq,pts:m.delayed?[[p.x,p.y],[m.g.x+side('W')*14,OLY+6],[m.g.x,64]]:[[p.x,p.y],[m.g.x,71]]};}
 for(const id in fit)anim[id]={phase:'fit',pts:[[pl_[id].x,pl_[id].y],[fit[id].x,OLY+4]]};
 return {anim,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 ${H}" width="720" height="${H}" font-family="Inter,'Segoe UI',system-ui,sans-serif" role="img" aria-label="${name} play diagram">${o.join('')}</svg>`,warns,name,jobs};
}

// ---------- PASS VIEW (coverage layer, compact field) ----------
const ZS={deep3:[17.6,10],deep2:[26.6,10],deepmid:[12,10],deepss:[53.2,7],under3:[17.6,7],cf:[11,7],lane:[17.8,23],deep2z:[8.9,10],deepmidz:[17.8,10],under:[6,7],middle:[16,7],robber:[10,6],bloption:[6.5,4.2],flat:[9,7],curl:[7.5,7],hook:[8,7]};
const ZL={deep3:'DEEP ⅓',deep2:'DEEP ½',deepmid:'DEEP MIDDLE',deepss:'DEEP · SIDELINE TO SIDELINE',under3:'UNDER ⅓',cf:'CURL / FLAT',lane:'LANE · MAN #1',deep2z:'DEEP ½',deepmidz:'DEEP',under:'UNDER',middle:'MIDDLE',robber:'ROBBER',bloption:'BLOOD OPTION',flat:'FLAT',curl:'CURL',hook:'HOOK'};
function renderPass(fk,pk,ck,ok){
 const F=PB.fronts[fk],P=PB.pressures[pk],CV=PB.coverages[ck],R=Object.assign({},PB.roster,PB.dbs),warns=[];
 const sg=STR==='L'?1:-1;  // data: x<0 = strong side; screen left when strength L
 const CX=360,LOSY=170,S=17,W=720;
 // ball position: everything is drawn relative to the ball; field landmarks shift with it
 const bx=BALL==='L'?-FIELD.hash:BALL==='R'?FIELD.hash:0, fx=f=>f-bx, SLx=[fx(-FIELD.half),fx(FIELD.half)];
 const strongScr=STR==='L'?-1:1, fieldScr=bx===0?strongScr:(bx<0?1:-1);
 // layout like the real field: box (±7 yds around the ball) at 30 px/yd, the rest shared sideline to sideline
 const kOut=(W-20-420)/(2*FIELD.half-14), BX=10+(-SLx[0]-7)*kOut+210;
 const mx=x=>{const a=Math.abs(x),v=a<=7?30*a:210+kOut*(a-7);return BX+Math.sign(x)*v;};
 const my=y=>LOSY+y*S;
 const H=Math.round(my(24)+60);
 const DEPTH={dl:LEVEL.dl,edge:LEVEL.edge,lb:LEVEL.lb};
 // positions (yards, screen-signed)
 const P_={};
 for(const id in F.pos){const [t,r]=F.pos[id];const xpx=X(t);const y=typeof r==='number'?(r<200?LEVEL.edge:2.3):DEPTH[r];P_[id]=[(xpx-C)/PXC*COL,y];}
 // formation: receivers by field landmarks (screen x, then canonical = screen*sg)
 const FO=Object.assign({},PB.formations[ok]); const elS={};
 const sideScr=s=>s==='S'?strongScr:-strongScr;
 const lm=sp=>{ if(Array.isArray(sp))return [sp[0]*sg,sp[1],sp[2]];
   const d=sideScr(sp.side||'S'); let x;
   if(sp.lm==='numbers')x=fx(d*FIELD.numbers)-d*(sp.off||0);
   else if(sp.lm==='hash')x=fx(d*FIELD.hash)-d*(sp.off||0);
   else if(sp.lm==='sideline')x=fx(d*FIELD.half)-d*(sp.off||0);
   else if(sp.col!==undefined)x=d*sp.col*COL;
   else if(sp.from)x=d*(TCOL['4']*COL+(sp.off||0));
   return [x,sp.y,sp.label]; };
 const order=Object.keys(PB.formations[ok].el).sort((a,b)=>(PB.formations[ok].el[a].split?1:0)-(PB.formations[ok].el[b].split?1:0));
 for(const k of order){const sp=PB.formations[ok].el[k];
   if(sp.split){const pt=t=>t.startsWith('T:')?sideScr(t[2])*TCOL['4']*COL:elS[t][0]; elS[k]=[(pt(sp.split[0])+pt(sp.split[1]))/2,sp.y,sp.label];}
   else elS[k]=lm(sp);}
 FO.el={}; for(const k in elS)FO.el[k]=[elS[k][0]*sg,elS[k][1],elS[k][2]];
 // DBs aligned by rule: on a receiver (inside / head-up / outside shade) or on a landmark
 for(const id in PB.dbAlign){const a=PB.dbAlign[id];
   if(a.on&&elS[a.on]){const rx=elS[a.on][0],inw=-Math.sign(rx)||1; P_[id]=[rx+(a.lev==='in'?inw:a.lev==='out'?-inw:0)*COL*1.5,LEVEL[a.depth]||a.depth];}
   else { const [x]=lm(a); P_[id]=[x,LEVEL[a.depth]||a.depth]; } }
 // field / boundary: FC aligns to the field, BC to the boundary
 const swapCB=fieldScr!==strongScr; if(swapCB){R.fc=PB.dbs.bc;R.bc=PB.dbs.fc;}
 // rushers & their targets
 const hasP=P.rush&&Object.keys(P.rush).length; const b=build(fk,pk,ck);
 const rush={};
 if(hasP){ for(const id of ['e','mt','t'])rush[id]={x:P_[id][0]}; for(const m of b.moves)rush[m.id]={x:(m.g.x-C)/PXC*COL,seq:m.seq,delayed:m.delayed}; }
 else for(const id of (CV.rush||["e","mt","t"]))rush[id]={x:P_[id][0]+(Math.abs(P_[id][0])<5?0:-Math.sign(P_[id][0])*0.5)};
 const OFF={qb:[0,-5,'QB']};
 for(const k in FO.el)OFF[k]=FO.el[k];
 const zone={},man={},extra={},matchOf={};let via={};
 let covName=CV.name,group=CV.group;
 if(CV.family==='man'){
  const MR=PB.manRules,used=new Set(Object.keys(rush)),avail=id=>P_[id]&&!used.has(id);
  const remain=Object.keys(P_).filter(id=>!rush[id]).length;
  for(const k of MR.order){ if(!FO.el[k])continue; const list=(k==='2S'&&FO.el['3S'])?MR.pref['2S3']:MR.pref[k];
   let who=list.find(avail); if(!who){ who=Object.keys(P_).filter(avail).sort((a,b)=>Math.hypot(P_[a][0]-FO.el[k][0]*sg,P_[a][1]-FO.el[k][1])-Math.hypot(P_[b][0]-FO.el[k][0]*sg,P_[b][1]-FO.el[k][1]))[0]; if(who&&['sm','w'].includes(who))warns.push(`${R[who][1]} has to leave the box for ${FO.el[k][2]}`);}
   if(!who){warns.push(`${FO.el[k][2]} (${k}) is uncovered`);continue;} used.add(who); man[who]=k; }
  const d1=MR.deep.find(avail); if(d1){used.add(d1);zone[d1]=['deepss',0,16];}
  const sp=MR.spy.find(avail); if(sp){used.add(sp);man[sp]='qb';}
  for(const id of MR.robber.filter(avail)){used.add(id);zone[id]=['robber',0,9];}
  if(avail('bl')){used.add('bl');zone['bl']=['bloption',P_.bl[0]*sg,5.6];}
  covName=d1?'1':'0'; if(ck==='1'&&!d1)warns.push('Only 5 remain in coverage → this is Cover 0'); if(ck==='0'&&d1)warns.push(`${remain} remain – Cover 0 needs 6 rushers; the extra plays deep (Cover 1)`);
 } else if(CV.family==='match'){
  const T=CV.byForm[ok]; for(const id in T)zone[id]=T[id].slice(0,3);
  via={};
  for(const id in T){const k=T[id][3];if(!k)continue; if(FO.el[k]){matchOf[id]=k;continue;}
   const chain=(CV.fallback[k]||[]).filter(x=>FO.el[x]); if(chain.length){matchOf[id]=chain[0];via[id]=chain.map(x=>FO.el[x][2]).join('→');}}
  // alignment: OLBs split the distance between their receiver and the next line player; vs TE the Sn plays 7 tech
  const emol=FO.te?-6.3:-4.2;
  for(const id of ['sn','bl']){const k=matchOf[id];if(!k||rush[id]||k==='RB')continue;const rx=FO.el[k][0];
   if(k==='TE'){P_[id]=[-TCOL['7']*COL*sg,LEVEL.dl];continue;}
   const line=rx<0?emol:4.2; P_[id]=[((rx+line)/2)*sg,4];}
  // replacement
  const cov=Object.keys(T), rushing=cov.filter(id=>rush[id]);
  if(rushing.length>2)warns.push(`3 Match allows max 5 rushers – ${rushing.length+3} are coming`);
  const ilbs=['sm','w']; let safetyDown=null;
  for(const id of rushing){
   if(ilbs.includes(id)){const o=ilbs.find(x=>x!==id&&!rush[x]); if(o){zone[o]=['middle',0,9];delete matchOf[o];}}
   else{ if(safetyDown){warns.push(`Only one safety can come down – nobody replaces ${R[id][1]}`);}
     else{ const safeties=['ws','s'].filter(x=>!rush[x]&&zone[x]&&zone[x][0]!=='deep3');
      const rep=safeties.sort((a,b)=>Math.abs(T[a][1]-T[id][1])-Math.abs(T[b][1]-T[id][1]))[0];
      if(rep){ safetyDown=rep;
        if(zone[rep][0]==='deepmid'){ const other=['ws','s'].find(x=>x!==rep&&!rush[x]&&zone[x]);
          if(other){zone[other]=['deepmid',0,17];delete matchOf[other];} else warns.push(`${R[rep][1]} leaves the deep middle – nobody rotates back`); }
        zone[rep]=T[id].slice(0,3); if(matchOf[id])matchOf[rep]=matchOf[id]; else delete matchOf[rep]; }
      else warns.push(`Nobody replaces ${R[id][1]}`); } }
   delete zone[id]; delete matchOf[id]; }
 } else if(CV.family==='roll'){
  const cr=['sn','sm','w','bl','s','ws'].filter(x=>rush[x]);
  const sB=cr.some(x=>x==='sn'||x==='sm'), wB=cr.some(x=>x==='w'||x==='bl');
  let greenDog=false, spin;
  if(!cr.length){ greenDog=true; spin=(ok==='3x1'||ok==='empty')?'S':'W'; }
  else if(sB&&wB){ spin=null; warns.push('Blitzers on both sides – only one safety can spin'); }
  else spin=sB?'S':'W';
  if(cr.includes('s')||cr.includes('ws'))warns.push('A safety blitzes – 3R needs both safeties');
  if(greenDog){ rush.bl={x:P_.bl[0]-Math.sign(P_.bl[0])*2,delayed:true,green:true}; }
  const sp=spin==='S'?'s':spin==='W'?'ws':null, deepS=sp==='s'?'ws':'s';
  if(!rush[deepS])zone[deepS]=['deepmid',0,17];
  if(!sp&&!rush.ws)zone.ws=['deepmid',0,17];
  for(const [cb,x] of [['fc',-17.7],['bc',17.7]]) if(!rush[cb])zone[cb]=['deep3',x,17]; else warns.push(`${R[cb][1]} rushes – deep ⅓ open`);
  // underneath: owners shift toward the open side ("shorter ways"); spinning safety enters from his side
  const U=['sn','sm','w','bl'].filter(x=>!rush[x]).map(id=>[id,P_[id][0]]);
  if(sp&&!rush[sp])U.push([sp,(spin==='S'?-30:30)*sg]);
  U.sort((a,b)=>a[1]-b[1]);
  const SL={4:[['flat',-15,8.5],['curl',-6.5,9],['curl',6.5,9],['flat',15,8.5]],3:[['flat',-15,8.5],['middle',0,9],['flat',15,8.5]],
            5:[['flat',-16,8.5],['curl',-8,9],['hook',0,9],['curl',8,9],['flat',16,8.5]],2:[['cf',-9,8.5],['cf',9,8.5]],1:[['middle',0,9]]}[U.length]||[];
  const scr=SL.map(z=>[z[0],z[1]*sg,z[2]]).sort((a,b)=>a[1]-b[1]);
  U.forEach(([id],i)=>{const z=scr[i]; if(z)zone[id]=[z[0],z[1]*sg,z[2]];});
  if(U.length<4)warns.push(`Only ${U.length} underneath – zones widened`);
  const nR=Object.keys(rush).length; if(nR!==4)warns.push(`3R only works with 4 rushers – ${nR} are coming`);
  for(const id of Object.keys(P_)) if(!rush[id]&&!zone[id]&&!['e','mt','t'].includes(id)) warns.push(`${R[id][1]} has no zone`);
 } else if(CV.family==='bandit'){
  const nR=Object.keys(rush).length; if(nR!==5)warns.push(`Bandit is for exactly 5 rushers – ${nR} are coming`);
  const side={sn:'S',sm:'M',w:'M',bl:'W'}; const cnt={S:0,M:0,W:0};
  for(const id in side)if(rush[id])cnt[side[id]]++;
  let down=null,third=null;
  if(cnt.M>=2){down='ws';third='M';}
  else if(cnt.W&&!cnt.S){down='ws';third='W';}
  else if(cnt.S&&!cnt.W){down='s';third='S';}
  else if(cnt.S&&cnt.W){down='s';third='S';}  // both edges: keep Sm in the box – $ comes down strong, W plays the weak third
  else if(cnt.M===1){down='ws';third='M';}
  const T3={S:-17.7,M:0,W:17.7};
  for(const [cb,x] of [['fc',-17.7],['bc',17.7]]) if(!rush[cb])zone[cb]=['deep3',x,17]; else warns.push(`${R[cb][1]} rushes – deep ⅓ open`);
  const up=down==='ws'?'s':'ws'; if(!rush[up])zone[up]=['deepmid',0,17];
  const open3=['S','M','W'];
  if(down&&!rush[down]){zone[down]=['under3',T3[third],8.5]; open3.splice(open3.indexOf(third),1);}
  const rest=Object.keys(P_).filter(id=>!rush[id]&&!zone[id]&&!['e','mt','t'].includes(id)).sort((a,b)=>P_[a][0]-P_[b][0]);
  const thirds=open3.map(k=>T3[k]*sg).sort((a,b)=>a-b);
  rest.forEach((id,i)=>{ if(i<thirds.length)zone[id]=['under3',thirds[i]*sg,8.5]; else if(id==='bl')zone.bl=['bloption',P_.bl[0]*sg,5.6]; else zone[id]=['robber',0,6]; });
  for(let i=rest.length;i<thirds.length;i++)warns.push('An underneath third is open');
 } else if(CV.family==='zombie'){
  const L=8.88; // lane = outside third
  for(const [cb,k,sd] of [['fc','1S',-1],['bc','1W',1]]){ if(rush[cb]){warns.push(`${R[cb][1]} rushes – his lane (#1) is open`);continue;}
   zone[cb]=['lane',sd*(26.65+L)/2,11.5,26.65-L,23]; if(FO.el[k])man[cb]=k; }
  const saf=['s','ws'].filter(x=>!rush[x]);
  if(saf.length===2){zone.s=['deep2z',-L/2,17.5,L,10];zone.ws=['deep2z',L/2,17.5,L,10];}
  else if(saf.length===1){zone[saf[0]]=['deepmidz',0,17.5,2*L,10];warns.push('One safety rushes – the other plays the whole deep area between the lanes');}
  else warns.push('No deep safety');
  const under=Object.keys(P_).filter(id=>!rush[id]&&!zone[id]&&!man[id]).sort((a,b)=>P_[a][0]-P_[b][0]);
  if(!under.length)warns.push('Nobody left underneath');
  const w=2*L/Math.max(under.length,1);
  under.forEach((id,i)=>{const sx=-L+w*(i+.5); zone[id]=['under',sx*sg,7.5,w,7];});
 } else {
 if(ok!=='2x2')warns.push(`${CV.name} is only drawn for 2x2 so far`);
 for(const id in CV.zone){ if(rush[id]){warns.push(`${R[id][1]} rushes – his ${ZL[CV.zone[id][0]]} zone is open`);continue;} zone[id]=CV.zone[id]; }
 const MK={r1s:'1S',r2s:'2S',r1w:'1W',r2w:'2W',rb:'RB'};
 for(const id in CV.man){ const k=MK[CV.man[id]]; if(rush[id]){warns.push(`${R[id][1]} rushes – his man (${FO.el[k]?FO.el[k][2]:k}) is uncovered`);continue;} man[id]=k; }
 }
 const idle=Object.keys(P_).filter(id=>!rush[id]&&!zone[id]&&!man[id]);
 for(const id of idle)warns.push(`${R[id][1]} has no assignment in this combination`);
 const name=[F.name,hasP?P.name:null,covName].filter(Boolean).join(' · ');
 const o=[];
 const nw=Math.max(94,name.length*14.5+28);
 o.push(`<rect x="12" y="12" width="${nw}" height="34" rx="8" fill="${PILL}"/><text x="${12+nw/2}" y="36" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" letter-spacing="3">${name.toUpperCase()}</text>`);
 let tx=30+nw; const tags=[['ALIGN',F.name],['FORM',FO.name+(BALL==='M'?'':' · '+(BALL==='L'?'L':'R')+' hash')],['RUSH',String(Object.keys(rush).length)]];
 for(const [a,bb] of tags){const w=a.length*7.6+bb.length*7.4+30; if(tx+w>W-12)break;
  o.push(`<rect x="${tx}" y="17" width="${w}" height="24" rx="12" fill="none" stroke="rgba(140,140,140,.55)"/><text x="${tx+12}" y="33" font-size="10" font-weight="700" fill="${G}" letter-spacing="1">${a}</text><text x="${tx+12+a.length*7.6+6}" y="33" font-size="12" font-weight="700" fill="${G}">${bb}</text>`); tx+=w+8;}
 if(CV.draft&&tx+64<W-12){o.push(`<rect x="${tx}" y="17" width="64" height="24" rx="12" fill="#F59E0B" fill-opacity=".18"/><text x="${tx+32}" y="33" text-anchor="middle" font-size="11" font-weight="800" fill="#D98A00">DRAFT</text>`);}
 // field
 for(let yd=-5;yd<25;yd+=5){o.push(`<line x1="${mx(SLx[0])}" x2="${mx(SLx[1])}" y1="${my(yd)}" y2="${my(yd)}" stroke="rgba(140,140,140,${yd%10===0?.22:.12})" stroke-width="1.2"/>`); if(yd>0)o.push(`<text x="${mx(SLx[0])+4}" y="${my(yd)-4}" font-size="10" font-weight="600" fill="${G}">${yd}</text>`);}
 for(const h of [-FIELD.hash,FIELD.hash])for(let yd=-5;yd<24;yd+=1)o.push(`<line x1="${mx(fx(h))-3}" x2="${mx(fx(h))+3}" y1="${my(yd)}" y2="${my(yd)}" stroke="rgba(140,140,140,.35)" stroke-width="1.2"/>`);
 for(const sd of SLx)o.push(`<line x1="${mx(sd)}" x2="${mx(sd)}" y1="${my(-8)}" y2="${my(23)}" stroke="rgba(140,140,140,.45)" stroke-width="2"/>`);
 o.push(`<line x1="${mx(SLx[0])}" x2="${mx(SLx[1])}" y1="${LOSY}" y2="${LOSY}" stroke="rgba(140,140,140,.6)" stroke-width="1.4" stroke-dasharray="2 4"/>`);
 // zones (deep zones, flats and lanes belong to the field; hooks/curls to the ball)
 const FZ=new Set(['deep3','deepmid','deep2','deepss','lane','deep2z','deepmidz','under','under3']);
 const ZX=(zt,zx0)=>{const s=zx0*sg; if(zt==='flat'||zt==='cf'){const d=Math.sign(s)||1; return (d*10+(d<0?SLx[0]:SLx[1]))/2;} return FZ.has(zt)?fx(s):s;};
 const ZSHORT={under:'U',flat:'F',curl:'C',hook:'H',cf:'C/F',deep2z:'½',deep2:'½',deep3:'⅓',under3:'⅓',middle:'M',robber:'R',lane:'#1'};
 for(const id in zone){const [zt,zx0,zy,zw0,zh0]=zone[id],zx=ZX(zt,zx0),col=LV[R[id][2]];let [zw,zh]=zw0?[zw0,zh0]:ZS[zt]; if(zt==='flat'||zt==='cf'){const d=Math.sign(zx)||1; zw=Math.abs((d<0?SLx[0]:SLx[1])-d*10)-1;}
  let x0=Math.max(mx(zx-zw/2),mx(SLx[0])),x1=Math.min(mx(zx+zw/2),mx(SLx[1])); const y0=my(zy-zh/2),y1=my(zy+zh/2);
  o.push(TG(id,`<rect x="${x0+2}" y="${y0}" width="${x1-x0-4}" height="${y1-y0}" rx="14" fill="${col}" fill-opacity=".13" stroke="${col}" stroke-opacity=".45" stroke-width="1.5"/>`));
  let lt=ZL[zt]+(matchOf[id]?' · '+((typeof via!=='undefined'&&via[id])||FO.el[matchOf[id]][2]):''),lw=lt.length*7.2+16,cz=(x0+x1)/2;
  if(lw>x1-x0-6){lt=ZL[zt];lw=lt.length*7.2+16;} if(lw>x1-x0-6){lt=(ZSHORT[zt]||'');lw=lt.length*7.2+14;}
  if(lt)o.push(TG(id,`<rect x="${cz-lw/2}" y="${y1-22}" width="${lw}" height="17" rx="8.5" fill="${col}" fill-opacity=".9"/><text x="${cz}" y="${y1-9.5}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff" letter-spacing=".5">${lt}</text>`));}
 // offense
 for(const x of [-4.2,-2.1,0,2.1,4.2])o.push(x?`<circle cx="${mx(x)}" cy="${my(-1)}" r="10" fill="none" stroke="${G}" stroke-width="2"/>`:`<rect x="${mx(0)-10}" y="${my(-1)-10}" width="20" height="20" rx="2" fill="none" stroke="${G}" stroke-width="2"/>`);
 for(const k in OFF){const [x,y,l]=OFF[k],Xx=mx(x*sg),Yy=my(y);o.push(`<circle cx="${Xx}" cy="${Yy}" r="10" fill="none" stroke="${G}" stroke-width="2"/><text x="${Xx}" y="${Yy-15}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${G}">${l}</text>`);}
 // rush arrows
 const seqs=[];
 for(const id in rush){const [x,y]=P_[id],r=rush[id],col=LV[R[id][2]],A=[mx(x),my(y)-14],T=[mx(r.x),my(-2.6)];
  const pts=r.delayed?[A,[mx(r.x+(STR==='L'?1:-1)*0.8),my(0.2)],T]:[A,T];
  const [hp,bb]=head(pts[pts.length-2],pts[pts.length-1],13);const line=pts.slice(0,-1).concat([bb]);
  o.push(TG(id,`<polyline points="${pl(line)}" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"${r.delayed?' stroke-dasharray="7 5"':''}/><polygon points="${hp}" fill="${col}"/>`));
  if(r.seq)seqs.push([T[0],T[1]-14,col,r.seq,id]);
  if(r.green)o.push(TG(id,`<rect x="${T[0]-38}" y="${T[1]-30}" width="76" height="17" rx="8.5" fill="${col}"/><text x="${T[0]}" y="${T[1]-17.5}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff" letter-spacing=".4">GREEN DOG</text>`));}
 for(const id in zone){if(zone[id][0]==='lane')continue;const [x,y]=P_[id],col=LV[R[id][2]],[zt,zx0,zy]=zone[id],A=[mx(x),my(y)+14],T=[mx(ZX(zt,zx0)),my(zy-1.5)];const [hp,bb]=head(A,T,13);
  o.push(TG(id,`<line x1="${A[0]}" y1="${A[1]}" x2="${bb[0]}" y2="${bb[1]}" stroke="${col}" stroke-width="3.2" stroke-linecap="round"/><polygon points="${hp}" fill="${col}"/>`));}
 for(const id in man){const [x,y]=P_[id],col=LV[R[id][2]],[rx,ry]=OFF[man[id]],RX=mx(rx*sg),RY=my(ry),Xx=mx(x),Yy=my(y)-14,a=Math.atan2(RY-Yy,RX-Xx);
  o.push(TG(id,`<line x1="${Xx}" y1="${Yy}" x2="${RX-Math.cos(a)*16}" y2="${RY-Math.sin(a)*16}" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${RX}" cy="${RY}" r="15" fill="none" stroke="${col}" stroke-width="3"/>`));}
 for(const id in matchOf){const k=matchOf[id];if(!FO.el[k]||!zone[id])continue;const col=LV[R[id][2]],RX=mx(FO.el[k][0]*sg),RY=my(FO.el[k][1]);
  o.push(TG(id,`<circle cx="${RX}" cy="${RY}" r="15" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="4 3"/>`));}
 for(const [x,y,c,n,id] of seqs)o.push(TG(id,`<circle cx="${x}" cy="${y}" r="9.5" fill="${c}" stroke="${RING}" stroke-width="2"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">${n}</text>`));
 // chips + name pills (pushed down on overlap)
 const pills=Object.keys(P_).map(id=>{const tw=R[id][1].length*7.04+12;const x=mx(P_[id][0]);return {id,l:x-tw/2,r:x+tw/2,y:my(P_[id][1])+19,dy:0};}).sort((a,b)=>a.y-b.y||a.l-b.l);
 for(let i=0;i<pills.length;i++)for(let j=i+1;j<pills.length;j++){const a=pills[i],c=pills[j];if(Math.abs(a.y-c.y)<14&&c.l<a.r+3&&a.l<c.r+3){const lo=a.y<=c.y?c:a;if(!lo.dy){lo.dy=18;lo.y+=18;}}}
 const dy={};pills.forEach(p=>dy[p.id]=p.dy);
 for(const id in P_){const [l,nm,lv]=R[id],Xx=mx(P_[id][0]),Yy=my(P_[id][1]),w=(l.length>1?28:24)*Z,hh=24*Z,tw=nm.length*7.04+12,py=Yy+hh/2+4+dy[id];
  o.push(TG(id,`<rect class="chip" x="${Xx-w/2}" y="${Yy-hh/2}" width="${w}" height="${hh}" rx="7" fill="${LV[lv]}" stroke="${RING}" stroke-width="2"/><text x="${Xx}" y="${Yy+5.4}" text-anchor="middle" font-size="14.4" font-weight="900" fill="#fff">${l}</text>`));
  o.push(TG(id,`<rect x="${Xx-tw/2}" y="${py}" width="${tw}" height="17" rx="8.5" fill="${PILL}"/><text x="${Xx}" y="${py+12}" text-anchor="middle" font-size="10.2" font-weight="800" fill="#F4F5F6" letter-spacing=".3">${nm.toUpperCase()}</text>`));}
 // legend
 const fy=H-44,cy=fy+22;o.push(`<line x1="12" x2="${W-12}" y1="${fy}" y2="${fy}" stroke="rgba(140,140,140,.55)"/>`);
 let lx=18;const lab=(x,t)=>`<text x="${x}" y="${cy+4}" font-size="12" font-weight="700" fill="${G}">${t}</text>`;
 for(const [lv,t] of [['dl','DL'],['lb','LB'],['edge','Edge'],['db','DB']]){o.push(`<rect x="${lx}" y="${cy-6}" width="12" height="12" rx="3" fill="${LV[lv]}"/>`+lab(lx+17,t));lx+=t.length*8+30;}
 o.push(`<line x1="${lx}" x2="${lx+16}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="3"/><polygon points="${lx+24},${cy} ${lx+15},${cy-5} ${lx+15},${cy+5}" fill="${G}"/>`+lab(lx+30,'Post snap'));lx+=104;
 o.push(`<line x1="${lx}" x2="${lx+16}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="3" stroke-dasharray="5 4"/><polygon points="${lx+24},${cy} ${lx+15},${cy-5} ${lx+15},${cy+5}" fill="${G}"/>`+lab(lx+30,'Delayed'));lx+=94;
 o.push(`<line x1="${lx}" x2="${lx+14}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="3"/><rect x="${lx+16}" y="${cy-8}" width="20" height="16" rx="5" fill="${G}" fill-opacity=".18" stroke="${G}" stroke-opacity=".6"/>`+lab(lx+42,'Zone'));lx+=86;
 if(Object.keys(matchOf).length)o.push(`<circle cx="${lx+8}" cy="${cy}" r="8" fill="none" stroke="${G}" stroke-width="2.6" stroke-dasharray="3 2.5"/>`+lab(lx+22,'Match'));
 else o.push(`<line x1="${lx}" x2="${lx+14}" y1="${cy}" y2="${cy}" stroke="${G}" stroke-width="2.6"/><circle cx="${lx+24}" cy="${cy}" r="8" fill="none" stroke="${G}" stroke-width="2.6"/>`+lab(lx+38,'Man'));
 const jobs={}, fam=CV.family, gname={}; for(const m of b.moves)gname[m.id]=m.g.id;
 const role=id=>({sn:'olb',bl:'olb',sm:'ilb',w:'ilb',fc:'cb',bc:'cb',s:'saf',ws:'saf'})[id];
 const TECH={match:{olb:'Inside-out: carry him vertical or outside, pass him off when he breaks inside',ilb:'Pass off everything going outside or across – carry your man only when he goes vertical',cb:'Outside-in',saf:'Outside-in, verticals first – if nothing is vertical, crossers'},
  zombie:{cb:'Man on #1 inside your lane, flat to deep',saf:'Deep half – horizontally only up to the lanes',olb:'Zone drop – your share of the underneath area',ilb:'Zone drop – your share of the underneath area'}};
 for(const id in P_){const J=[];
  if(rush[id]){const g=gname[id]; J.push(rush[id].green?'Green Dog: rush if your back stays in to block':(rush[id].delayed?'Delayed rush':'Post snap rush')+(g?` – attack the ${GN(g)}`:''));}
  if(zone[id]){const [zt]=zone[id]; const k=matchOf[id];
   if(zt==='bloption')J.push('Blood option: blitz, support on your side or freelance');
   else if(zt==='robber')J.push('Robber: no bound assignment – read the QB, rob what comes into your area');
   else J.push(`Zone: ${ZL[zt]}`+(k?` · match ${(via[id]||FO.el[k][2])}`:''));}
  if(man[id])J.push(man[id]==='qb'?'Spy the QB':`Man on ${FO.el[man[id]]?FO.el[man[id]][2]:man[id]} (${man[id].includes('S')?'strong':man[id].includes('W')?'weak':'backfield'})`);
  const t=TECH[fam]&&TECH[fam][role(id)]; if(t&&!rush[id]&&zone[id]&&!['bloption','robber'].includes(zone[id][0]))J.push(t);
  if(fam==='man'&&zone[id]&&zone[id][0]==='deepss')J.push('Deep support, sideline to sideline – the last line');
  if(!J.length)J.push('No assignment in this combination'); jobs[id]=J;}
 // movement for the animation: rushers and zone drops travel, man defenders lock on (their receiver does not run a route here)
 const anim={};
 for(const id in P_){const at=[mx(P_[id][0]),my(P_[id][1])];
  if(rush[id]){const q=rush[id],T=[mx(q.x),my(-2.6)+(q.seq?12:4)]; anim[id]={phase:q.delayed?'delayed':'snap',seq:q.seq,pts:q.delayed?[at,[mx(q.x+(STR==='L'?1:-1)*0.8),my(0.2)],T]:[at,T]};}
  else if(zone[id]&&zone[id][0]!=='lane')anim[id]={phase:'snap',drop:true,pts:[at,[mx(ZX(zone[id][0],zone[id][1])),my(zone[id][2]-1.5)]]};
  else if(man[id]||zone[id])anim[id]={phase:'snap',lock:true,pts:[at]};}
 return {anim,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Inter,'Segoe UI',system-ui,sans-serif" role="img" aria-label="${name} play diagram">${o.join('')}</svg>`,warns,name,jobs,rushN:Object.keys(rush).length};
}
