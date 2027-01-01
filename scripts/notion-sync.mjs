// Notion sync: redraw every call from data.js and replace the diagram images at the top of its Notion call card.
// Env: NOTION_TOKEN (integration secret). DRY_RUN=1 only writes the SVGs to ./sync-out.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { loadEngine, diagramsFor, allCalls } from './engine-node.mjs';
import { syncIcons } from './notion-icons.mjs';
import { syncMainPages } from './notion-mainpages.mjs';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const E=loadEngine(ROOT); const DRY=!!process.env.DRY_RUN; const TOKEN=process.env.NOTION_TOKEN;
const API='https://api.notion.com/v1', V='2022-06-28';
const H=()=>({Authorization:`Bearer ${TOKEN}`,'Notion-Version':V});
async function api(method,url,body,ver){
  for(let t=0;t<10;t++){
    await new Promise(z=>setTimeout(z,350));  // Notion allows ~3 requests per second
    const r=await fetch(API+url,{method,headers:{...H(),...(ver?{'Notion-Version':ver}:{}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    if(r.status===429||r.status>=500){const ra=+r.headers.get('retry-after')||0; await new Promise(z=>setTimeout(z,Math.max(ra*1000,2000*(t+1))));continue;}
    const j=await r.json(); if(!r.ok)throw new Error(`${method} ${url}: ${r.status} ${JSON.stringify(j)}`); return j; }
  throw new Error('rate limited');
}
async function upload(name,svg){
  const f=await api('POST','/file_uploads',{filename:name,content_type:'image/svg+xml'});
  const fd=new FormData(); fd.append('file',new Blob([svg],{type:'image/svg+xml'}),name);
  const r=await fetch(`${API}/file_uploads/${f.id}/send`,{method:'POST',headers:H(),body:fd});
  if(!r.ok)throw new Error(`upload ${name}: ${r.status} ${await r.text()}`); return f.id;
}
const pageId=u=>(u.match(/([0-9a-f]{32})/)||[])[1];
const hash=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,10);
const capText=b=>(b.image.caption||[]).map(x=>x.plain_text).join('');
let changed=0, skipped=0, failed=0;
if(DRY)fs.mkdirSync(path.join(ROOT,'sync-out'),{recursive:true});
for(const [kind,key,call] of allCalls(E.PB)){
  const imgs=diagramsFor(E,kind,key).map((d,i)=>({...d,h:hash(d.svg),name:`${key.replace(/\W/g,'')}_${i+1}.svg`}));
  const tag=imgs.map(i=>i.h).join('.');
  if(DRY){ imgs.forEach(i=>fs.writeFileSync(path.join(ROOT,'sync-out',`${kind}_${i.name}`),i.svg)); console.log(`[dry] ${call.name}: ${imgs.length} diagram(s) ${tag}`); continue; }
  try{
    const pid=pageId(call.notion); const kids=(await api('GET',`/blocks/${pid}/children?page_size=100`)).results;
    // the diagram block = the first run of consecutive images on the page
    const first=kids.findIndex(b=>b.type==='image'); let run=[];
    if(first>=0){for(let i=first;i<kids.length&&kids[i].type==='image';i++)run.push(kids[i]);}
    const isSvg=b=>{const u=b.image.type==='file'?b.image.file.url:(b.image.external||{}).url||''; try{return /\.svg$/i.test(new URL(u).pathname);}catch{return false;}};
    const ours=run.filter(isSvg), scans=run.filter(b=>!isSvg(b));
    if(ours.length&&ours.map(capText).join('|').includes(`sync ${tag}`)){skipped++;console.log(`= ${call.name}: up to date`);continue;}
    // replace our own diagrams always; a single old scan too (coach's decision); several scans stay as reference
    const del=ours.concat(scans.length===1?scans:[]);
    const children=[];
    for(const i of imgs){const id=await upload(i.name,i.svg);
      children.push({type:'image',image:{type:'file_upload',file_upload:{id},caption:[{type:'text',text:{content:`${i.caption} · Play Maker`}},{type:'text',text:{content:` · sync ${tag}`},annotations:{color:'gray'}}]}});}
    const body={children};
    if(first>0)body.after=kids[first-1].id;            // directly above the old images
    else if(run.length)body.after=(del.length?del[del.length-1]:run[run.length-1]).id;
    else if(kids.length===0){} else body.after=undefined; // no image on the page: append at the end
    await api('PATCH',`/blocks/${pid}/children`,body);
    for(const b of del)await api('DELETE',`/blocks/${b.id}`);
    changed++; console.log(`✓ ${call.name}: ${imgs.length} diagram(s), removed ${del.length} old, kept ${run.length-del.length} scan(s)`);
  }catch(e){failed++;console.error(`✗ ${call.name}: ${e.message}`);}
}
console.log(`done – updated ${changed}, up to date ${skipped}, failed ${failed}`);
// sub-page per call under the main pages
const mr=await syncMainPages({E,api,upload,hash,pageId,DRY,diagramsFor,allCalls,log:m=>(m.startsWith('✗')?console.error:console.log)(m)}); failed+=mr.failed;
if(!DRY){const {archiveOnce}=await import('./once-archive.mjs'); failed+=(await archiveOnce({api,log:m=>console.log(m)})).failed;}
failed+=(await syncIcons({api,DRY,log:m=>console.log(m)})).failed;
if(failed)process.exit(1);
