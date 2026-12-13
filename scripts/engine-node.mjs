// Load data.js + engine.js into a sandbox so Node can draw the same diagrams as the Play Maker.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
export function loadEngine(root){
  const ctx={console}; ctx.window=ctx; vm.createContext(ctx);
  for(const f of ['data.js','engine.js']) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8')+'\n;globalThis.__x=1;',ctx,{filename:f});
  // expose helpers declared with const/let/function inside the sandbox
  vm.runInContext(`globalThis.API={render,renderPass,setStr:s=>{STR=s;}};`,ctx);
  return {PB:ctx.PB, ...ctx.API};
}
// Diagrams for one call card: [{svg, caption}]
export function diagramsFor(E,kind,key){
  const PB=E.PB, out=[];
  if(kind==='front'){ for(const s of ['L','R']){E.setStr(s); out.push({svg:E.render(key,'none','none').svg, caption:`Strength ${s==='L'?'left':'right'}`});} }
  if(kind==='pressure'){ const ex=PB.pressures[key].examples||[['base','L'],['base','R']];
    for(const [f,s] of ex){E.setStr(s); out.push({svg:E.render(f,key,'none').svg, caption:`${PB.fronts[f].name} · strength ${s==='L'?'left':'right'}`});} }
  if(kind==='coverage'){ const ex=PB.coverages[key].examples||[['base','none','2x2','L']];
    for(const [f,p,o,s] of ex){E.setStr(s); const r=E.renderPass(f,p,key,o);
      out.push({svg:r.svg, caption:`${PB.fronts[f].name}${p!=='none'?' · '+PB.pressures[p].name:''} · ${PB.formations[o].name} · strength ${s==='L'?'left':'right'}`});} }
  return out;
}
export function allCalls(PB){
  const L=[];
  for(const k in PB.fronts)if(PB.fronts[k].notion)L.push(['front',k,PB.fronts[k]]);
  for(const k in PB.pressures)if(PB.pressures[k].notion)L.push(['pressure',k,PB.pressures[k]]);
  for(const k in PB.coverages)if(PB.coverages[k].notion)L.push(['coverage',k,PB.coverages[k]]);
  return L;
}
