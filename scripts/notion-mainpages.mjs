// Main pages (sidebar): one sub-page per drawn call under "Base Front Adjustments", "Stunts, Dogs & Blitzes – Basics" and "Coverages – Basics".
// Each sub-page shows the same as the call card: diagrams + the card's text (the card is the source; old scans stay on the card only).
// Safety: only blocks/pages created by this integration are ever replaced or removed; anything a person wrote or edited stays.
export const MAIN={front:'43444ee9fcb381c1938bda43716d99f5',pressure:'43444ee9fcb3811482effbfa32b8b1c1',coverage:'43444ee9fcb381669099df002df540c9'};
import { native, NATIVE, TYPE } from './notion-icons.mjs';
const MERGE={coverage:[{title:'Cover 1/0',keys:['1','0']}]};   // several cards on one page
const HEAD='Calls';
const TEXT=new Set(['paragraph','heading_1','heading_2','heading_3','bulleted_list_item','numbered_list_item','quote','callout','divider','table','table_row','toggle']);
export async function syncMainPages({E,api,upload,hash,pageId,log,DRY,diagramsFor,allCalls}){
  const all=allCalls(E.PB), specs=[]; let made=0,upd=0,same=0,gone=0,failed=0;
  for(const kind in MAIN){const mg=MERGE[kind]||[], done=new Set();
    for(const [k,key,call] of all){if(k!==kind)continue; const m=mg.find(x=>x.keys.includes(key));
      if(m){if(!done.has(m.title)){done.add(m.title);specs.push({kind,title:m.title,parts:m.keys.map(x=>({key:x,call:E.PB.coverages[x],head:'Cover '+x}))});}}
      else specs.push({kind,title:call.name,parts:[{key,call}]});}}
  if(DRY){for(const s of specs)log(`[dry] ${s.kind} page: ${s.title}`);return {failed};}
  const me=(await api('GET','/users/me')).id, mine=b=>b.created_by?.id===me, untouched=b=>mine(b)&&b.last_edited_by?.id===me;
  const list=async id=>{let a=[],cur;do{const r=await api('GET',`/blocks/${id}/children?page_size=100${cur?'&start_cursor='+cur:''}`);a=a.concat(r.results);cur=r.has_more?r.next_cursor:null;}while(cur);return a;};
  const T=(content,x={})=>({type:'text',text:{content},...x}), plain=a=>(a||[]).map(x=>x.plain_text).join('');
  const isHead=(b,t)=>b.type==='heading_2'&&plain(b.heading_2.rich_text)===t;
  // 1) remove the former "Combos" section from every card
  for(const [,,call] of all){try{
    const kids=await list(pageId(call.notion)), h=kids.findIndex(b=>isHead(b,'Combos')&&mine(b)); if(h<0)continue;
    let n=0; for(const b of kids.slice(h+1)){
      if(b.type==='child_page'?untouched(b):(mine(b)&&['link_to_page','paragraph'].includes(b.type))){await api('DELETE',`/blocks/${b.id}`);n++;}
      else log(`! ${call.name}: kept a ${b.type} below "Combos" (edited by a person)`);}
    await api('DELETE',`/blocks/${kids[h].id}`); if(h>0&&kids[h-1].type==='divider'&&mine(kids[h-1]))await api('DELETE',`/blocks/${kids[h-1].id}`);
    log(`– combos removed from ${call.name}: ${n}`);
  }catch(e){failed++;log(`✗ combos on ${call.name}: ${e.message}`);}}
  // 2) copy of a card's text
  const rich=a=>(a||[]).map(x=>{const an={...x.annotations};return {type:'text',text:{content:x.plain_text,...(x.href&&/^https?:/.test(x.href)?{link:{url:x.href}}:{})},annotations:an};});
  async function copy(id,depth=0){const out=[];
    for(const b of await list(id)){ if(!TEXT.has(b.type))continue; const d=b[b.type]; let o={};
      if(d.rich_text)o.rich_text=rich(d.rich_text); if(d.color)o.color=d.color; if(d.icon?.type==='emoji')o.icon={type:'emoji',emoji:d.icon.emoji};
      if(b.type==='table')o={table_width:d.table_width,has_column_header:d.has_column_header,has_row_header:d.has_row_header};
      if(b.type==='table_row')o={cells:d.cells.map(rich)};
      if(b.has_children&&depth<2){const c=await copy(b.id,depth+1); if(c.length)o.children=c;}
      out.push({type:b.type,[b.type]:o}); }
    return out;}
  // 3) the sub-pages
  for(const kind in MAIN){try{
    let kids=await list(MAIN[kind]);
    if(!kids.some(b=>isHead(b,HEAD)))await api('PATCH',`/blocks/${MAIN[kind]}/children`,{children:[{type:'divider',divider:{}},{type:'heading_2',heading_2:{rich_text:[T(HEAD)]}}]});
    const pages={}; for(const b of kids)if(b.type==='child_page')pages[b.child_page.title]=b;
    const S=specs.filter(s=>s.kind===kind);
    for(const s of S){try{
      const setIcon=async id=>{const ic=(await api('GET',`/pages/${id}`)).icon; if(!ic||(ic.type==='emoji'&&NATIVE[ic.emoji]))await api('PATCH',`/pages/${id}`,{icon:native(TYPE[s.parts[0].call.type]||'shield')},'2026-03-11');};
      if(pages[s.title])await setIcon(pages[s.title].id);
      const parts=[]; for(const p of s.parts)parts.push({...p,imgs:diagramsFor(E,kind,p.key),text:await copy(pageId(p.call.notion))});
      const tag=hash(JSON.stringify(parts.map(p=>[p.head,p.imgs.map(i=>[i.svg,i.caption]),p.text])));
      let id=pages[s.title]?.id, old=[];
      if(id){const k=await list(id); if(k.some(b=>b.type==='image'&&plain(b.image.caption).includes(`sync ${tag}`))){same++;continue;} old=k.filter(mine);}
      const ch=[]; for(const p of parts){ if(p.head)ch.push({type:'heading_2',heading_2:{rich_text:[T(p.head)]}});
        for(const [i,d] of p.imgs.entries())ch.push({type:'image',image:{type:'file_upload',file_upload:{id:await upload(`${p.key.replace(/\W/g,'')}_${i+1}.svg`,d.svg)},caption:[T(`${d.caption} · Play Maker`),T(` · sync ${tag}`,{annotations:{color:'gray'}})]}});
        ch.push(...p.text);}
      if(!id){const np=await api('POST','/pages',{parent:{page_id:MAIN[kind]},properties:{title:{title:[T(s.title)]}},children:ch});await setIcon(np.id);made++;log(`✓ page ${s.title}: created`);}
      else{await api('PATCH',`/blocks/${id}/children`,{children:ch}); for(const b of old)await api('DELETE',`/blocks/${b.id}`); upd++;log(`✓ page ${s.title}: rebuilt (${ch.length} blocks)`);}
    }catch(e){failed++;log(`✗ page ${s.title}: ${e.message}`);}}
    const want=new Set(S.map(s=>s.title));
    for(const t in pages)if(!want.has(t)&&untouched(pages[t])){await api('DELETE',`/blocks/${pages[t].id}`);gone++;log(`– page ${t}: replaced, moved to trash`);}
  }catch(e){failed++;log(`✗ main page ${kind}: ${e.message}`);}}
  log(`call pages – created ${made}, rebuilt ${upd}, up to date ${same}, removed ${gone}, failed ${failed}`);
  return {failed};
}
