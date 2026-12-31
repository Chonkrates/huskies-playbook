// Main pages (sidebar): one sub-page per call under "Base Front Adjustments", "Stunts, Dogs & Blitzes – Basics" and "Coverages – Basics".
// Each sub-page: link to the call card, diagrams, key points, links to its tested combos. Only blocks written here are replaced; own text stays.
export const MAIN={front:'43444ee9fcb381c1938bda43716d99f5',pressure:'43444ee9fcb3811482effbfa32b8b1c1',coverage:'43444ee9fcb381669099df002df540c9'};
const HEAD='Calls', ICON={front:'🧱',pressure:'⚡',coverage:'🛡️'}, N=s=>(s||'').replace(/-/g,'');
export async function syncMainPages({E,api,upload,hash,pageId,log,DRY,diagramsFor,allCalls,combos,idOf}){
  const calls=allCalls(E.PB); let made=0,upd=0,same=0,failed=0;
  if(DRY){for(const [k,,c] of calls)log(`[dry] main page ${k}: ${c.name}`);return {failed};}
  const list=async id=>{let all=[],cur;do{const r=await api('GET',`/blocks/${id}/children?page_size=100${cur?'&start_cursor='+cur:''}`);all=all.concat(r.results);cur=r.has_more?r.next_cursor:null;}while(cur);return all;};
  const T=(content,x={})=>({type:'text',text:{content},...x}), plain=a=>(a||[]).map(x=>x.plain_text).join('');
  const link=page_id=>({type:'link_to_page',link_to_page:{type:'page_id',page_id}});
  for(const kind in MAIN){
    try{
      let kids=await list(MAIN[kind]);
      if(!kids.some(b=>b.type==='heading_2'&&plain(b.heading_2.rich_text)===HEAD))
        await api('PATCH',`/blocks/${MAIN[kind]}/children`,{children:[{type:'divider',divider:{}},{type:'heading_2',heading_2:{rich_text:[T(HEAD)]}}]});
      const pages={}; for(const b of kids)if(b.type==='child_page')pages[b.child_page.title]=b.id;
      for(const [,key,call] of calls.filter(c=>c[0]===kind)){
        try{
          const imgs=diagramsFor(E,kind,key).map((d,i)=>({...d,name:`${key.replace(/\W/g,'')}_${i+1}.svg`})), tag=imgs.map(i=>hash(i.svg)).join('.');
          const field={front:'f',pressure:'p',coverage:'c'}[kind], ids=combos.filter(k=>k[field]===key).map(k=>idOf[k.title]).filter(Boolean);
          const notes=(call.notes||[]).map(x=>'• '+x).join('\n');
          const mkImgs=async()=>{const o=[];for(const i of imgs)o.push({type:'image',image:{type:'file_upload',file_upload:{id:await upload(i.name,i.svg)},caption:[T(`${i.caption} · Play Maker`),T(` · sync ${tag}`,{annotations:{color:'gray'}})]}});return o;};
          const mkNotes=()=>({type:'callout',callout:{icon:{type:'emoji',emoji:'📌'},rich_text:[T(notes)]}});
          if(!pages[call.name]){
            await api('POST','/pages',{parent:{page_id:MAIN[kind]},icon:{type:'emoji',emoji:ICON[kind]},properties:{title:{title:[T(call.name)]}},
              children:[link(pageId(call.notion)),...await mkImgs(),...(notes?[mkNotes()]:[]),...(ids.length?[{type:'heading_2',heading_2:{rich_text:[T('Combos')]}},...ids.map(link)]:[])]});
            made++;log(`✓ main page ${call.name}: created, ${ids.length} combo links`);continue;
          }
          const id=pages[call.name]; kids=await list(id); let ch=false;
          const old=kids.filter(b=>b.type==='image'&&plain(b.image.caption).includes('· sync ')); let last=old.at(-1)?.id;
          if(!old.length||!old.every(b=>plain(b.image.caption).includes(`sync ${tag}`))){
            const r=await api('PATCH',`/blocks/${id}/children`,{children:await mkImgs(),...(kids[0]?{after:last||kids[0].id}:{})});
            last=r.results[imgs.length-1]?.id||last; for(const b of old)await api('DELETE',`/blocks/${b.id}`); ch=true; }
          const co=kids.find(b=>b.type==='callout'&&b.callout.icon?.emoji==='📌');
          if(notes&&co&&plain(co.callout.rich_text)!==notes){await api('PATCH',`/blocks/${co.id}`,{callout:{rich_text:[T(notes)]}});ch=true;}
          const card=N(pageId(call.notion)), want=new Set(ids.map(N)), have=kids.filter(b=>b.type==='link_to_page'&&N(b.link_to_page.page_id)!==card);
          const known=new Set(have.map(b=>N(b.link_to_page.page_id))), add=ids.filter(x=>!known.has(N(x)));
          if(add.length){await api('PATCH',`/blocks/${id}/children`,{children:add.map(link)});ch=true;}
          ch?(upd++,log(`✓ main page ${call.name}: updated`)):same++;
        }catch(e){failed++;log(`✗ main page ${call.name}: ${e.message}`);}
      }
    }catch(e){failed++;log(`✗ main page ${kind}: ${e.message}`);}
  }
  log(`main pages – created ${made}, updated ${upd}, up to date ${same}, failed ${failed}`);
  return {failed};
}
