// Text edits for Notion pages: applies every text-queue/*.json with NOTION_TOKEN, then deletes the file.
// Format: {"page":"<Notion page link>","edits":[{"find":"exact text, once on the page","replace":"new text"}]}  (Notion Markdown)
// A file is applied completely or not at all. Files that fail stay in the queue. DRY_RUN=1 reads the pages but changes nothing.
import fs from 'node:fs'; import path from 'node:path';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'), DIR=process.env.QUEUE_DIR||path.join(ROOT,'text-queue');
const TOKEN=process.env.NOTION_TOKEN, API=process.env.NOTION_API||'https://api.notion.com/v1', DRY=!!process.env.DRY_RUN;
if(!TOKEN){console.error('NOTION_TOKEN is not set');process.exit(1);}
async function api(method,url,body){
  for(let t=0;t<5;t++){
    const r=await fetch(API+url,{method,headers:{Authorization:`Bearer ${TOKEN}`,'Notion-Version':'2026-03-11','Content-Type':'application/json'},body:body&&JSON.stringify(body)});
    if(r.status===429){await new Promise(z=>setTimeout(z,(+r.headers.get('retry-after')||2**t)*1000));continue;}
    const x=await r.text(); if(!r.ok)throw new Error(`${method} ${url}: ${r.status} ${x.slice(0,300)}`); return JSON.parse(x); }
  throw new Error('rate limited');
}
const count=(s,x)=>s.split(x).length-1;
let done=0, failed=0;
for(const f of fs.readdirSync(DIR).filter(f=>f.endsWith('.json')).sort()){
  try{
    const {page,edits}=JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'));
    const id=(String(page).split(/[?#]/)[0].replace(/-/g,'').match(/([0-9a-f]{32})$/i)||[])[1];
    if(!id)throw new Error('no page id in "page"');
    if(!Array.isArray(edits)||!edits.length||edits.length>100)throw new Error('"edits" needs 1 to 100 entries');
    const cur=await api('GET',`/pages/${id}/markdown`); if(cur.truncated)throw new Error('page is too long to edit safely');
    const todo=[];
    let text=cur.markdown;                                     // simulate the edits in order, so a bad one stops the file before any change
    for(const [i,e] of edits.entries()){
      if(typeof e.find!=='string'||!e.find||typeof e.replace!=='string')throw new Error(`edit ${i+1}: "find" and "replace" must be text`);
      if(e.replace&&text.includes(e.replace)&&(e.replace.includes(e.find)||!text.includes(e.find)))continue;   // already applied by an earlier run
      const n=count(text,e.find); if(n!==1)throw new Error(`edit ${i+1}: "find" is ${n?`${n} times`:'not'} on the page`);
      text=text.replace(e.find,()=>e.replace); todo.push({old_str:e.find,new_str:e.replace});
    }
    if(DRY){console.log(`[dry] ${f}: ${todo.length} of ${edits.length} edit(s) to apply`);continue;}
    if(todo.length){
      const r=await api('PATCH',`/pages/${id}/markdown`,{type:'update_content',update_content:{content_updates:todo}});
      if(r.warnings?.length)throw new Error(`Notion warnings, check the page: ${JSON.stringify(r.warnings)}`);
    }
    fs.unlinkSync(path.join(DIR,f)); done++; console.log(`✓ ${f}: ${todo.length} edit(s) applied, ${edits.length-todo.length} already there`);
  }catch(e){failed++;console.error(`✗ ${f}: ${e.message}`);}
}
console.log(`text edits – done ${done}, failed ${failed}`);
if(failed)process.exit(1);
