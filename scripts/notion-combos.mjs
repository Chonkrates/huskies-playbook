// Combo sub-pages: one Notion page per tested combination (front · stunt/blitz · coverage) that the call matrix marks ✓.
// The page lives under the stunt/blitz card (under the front card when no stunt/blitz is called);
// the front and coverage cards get a link to it. Everything managed here sits below the heading "Combos" at the end of a card.
export const HEAD='Combos';
const SITE='https://chonkrates.github.io/huskies-playbook/';
const FORMS=['2x2','3x1'];

// ✓ in the call matrix = no rule warnings in 2x2 and in 3x1 (strength left)
export function testedCombos(E){
  const PB=E.PB, out=[]; E.setStr('L');
  for(const f in PB.fronts)for(const p in PB.pressures)for(const c in PB.coverages){
    if(c==='none')continue;
    const r=FORMS.map(o=>E.renderPass(f,p,c,o)); if(r.some(x=>x.warns.length))continue;
    const F=PB.fronts[f],P=PB.pressures[p],C=PB.coverages[c];
    const title=[F.name,p!=='none'?P.name:null,C.name].filter(Boolean).join(' · ');
    const home=p!=='none'?P.notion:F.notion, links=[p!=='none'?F.notion:null,C.notion].filter(Boolean);
    out.push({f,p,c,title,home,links,imgs:r.map((x,i)=>({svg:x.svg,form:FORMS[i],name:`${f}_${p}_${c}_${FORMS[i]}.svg`.replace(/[^\w.]/g,'')}))});
  }
  return out;
}

export async function syncCombos({api,upload,hash,pageId,log,DRY}){
  return async function(E){
    const combos=testedCombos(E); let made=0,upd=0,same=0,gone=0,failed=0;
    if(DRY){ for(const k of combos)log(`[dry] combo ${k.title}`); log(`[dry] ${combos.length} combos`); return {failed:0,combos,idOf:{}}; }
    const list=async id=>{let all=[],cur; do{const r=await api('GET',`/blocks/${id}/children?page_size=100${cur?'&start_cursor='+cur:''}`); all=all.concat(r.results); cur=r.has_more?r.next_cursor:null;}while(cur); return all;};
    const txt=b=>((b[b.type]||{}).rich_text||[]).map(x=>x.plain_text).join('');
    // the managed region of a card: everything after our heading
    async function region(pid){
      let kids=await list(pid); let h=kids.findIndex(b=>b.type==='heading_2'&&txt(b)===HEAD);
      if(h<0){ await api('PATCH',`/blocks/${pid}/children`,{children:[
        {type:'divider',divider:{}},
        {type:'heading_2',heading_2:{rich_text:[{type:'text',text:{content:HEAD}}]}},
        {type:'paragraph',paragraph:{rich_text:[{type:'text',text:{content:'Tested combinations from the call matrix – drawn and kept up to date by the Play Maker.'},annotations:{color:'gray'}}]}}]});
        kids=await list(pid); h=kids.findIndex(b=>b.type==='heading_2'&&txt(b)===HEAD); }
      return kids.slice(h+1);
    }
    const imgBlocks=async (k,tag)=>{const ch=[]; for(const i of k.imgs){const id=await upload(i.name,i.svg);
      ch.push({type:'image',image:{type:'file_upload',file_upload:{id},caption:[{type:'text',text:{content:`${i.form} · strength left · Play Maker`}},{type:'text',text:{content:` · sync ${tag}`},annotations:{color:'gray'}}]}});} return ch;};
    const pmLink=k=>({type:'paragraph',paragraph:{rich_text:[{type:'text',text:{content:'Open in the Play Maker →',link:{url:`${SITE}?${new URLSearchParams({f:k.f,p:k.p,c:k.c,o:'2x2',s:'L'})}`}}}]}});
    // 1) combo pages under their home card
    const byHome={}; for(const k of combos)(byHome[k.home]??=[]).push(k);
    const idOf={};
    for(const home in byHome){
      const pid=pageId(home);
      try{
        const reg=await region(pid), pages={};
        for(const b of reg)if(b.type==='child_page')pages[b.child_page.title]=b.id;
        for(const k of byHome[home]){
          const tag=k.imgs.map(i=>hash(i.svg)).join('.');
          try{
            if(pages[k.title]){ const id=pages[k.title]; idOf[k.title]=id;
              const kids=await list(id), old=kids.filter(b=>b.type==='image');
              if(old.map(b=>(b.image.caption||[]).map(x=>x.plain_text).join('')).join('|').includes(`sync ${tag}`)){same++;continue;}
              const body={children:await imgBlocks(k,tag)};
              await api('PATCH',`/blocks/${id}/children`,body);   // new images at the end …
              for(const b of old)await api('DELETE',`/blocks/${b.id}`);
              // … then move the text below them: re-append the non-image blocks we own (Play Maker link)
              for(const b of kids.filter(b=>b.type==='paragraph'&&txt(b).startsWith('Open in the Play Maker')))await api('DELETE',`/blocks/${b.id}`);
              await api('PATCH',`/blocks/${id}/children`,{children:[pmLink(k)]});
              upd++; log(`✓ combo ${k.title}: redrawn`);
            } else {
              const pg=await api('POST','/pages',{parent:{page_id:pid},icon:{type:'emoji',emoji:'🧩'},
                properties:{title:{title:[{type:'text',text:{content:k.title}}]}},children:[...await imgBlocks(k,tag),pmLink(k)]});
              idOf[k.title]=pg.id; made++; log(`✓ combo ${k.title}: created`);
            }
          }catch(e){failed++;log(`✗ combo ${k.title}: ${e.message}`);}
        }
        // combos that are no longer ✓ go to the trash (only pages inside our region)
        const want=new Set(byHome[home].map(k=>k.title));
        for(const t in pages)if(!want.has(t)){await api('PATCH',`/pages/${pages[t]}`,{archived:true});gone++;log(`– combo ${t}: no longer ✓, moved to trash`);}
      }catch(e){failed++;log(`✗ combos on ${home}: ${e.message}`);}
    }
    // 2) links on the front and coverage cards
    const byLink={}; for(const k of combos)for(const l of k.links)(byLink[l]??=[]).push(k);
    for(const card in byLink){
      const pid=pageId(card);
      try{
        const reg=await region(pid), have={};
        for(const b of reg)if(b.type==='link_to_page')have[(b.link_to_page.page_id||'').replace(/-/g,'')]=b.id;
        const want=byLink[card].map(k=>idOf[k.title]).filter(Boolean), wantN=new Set(want.map(x=>x.replace(/-/g,'')));
        const add=want.filter(x=>!have[x.replace(/-/g,'')]).map(page_id=>({type:'link_to_page',link_to_page:{type:'page_id',page_id}}));
        if(add.length)await api('PATCH',`/blocks/${pid}/children`,{children:add});
        for(const n in have)if(!wantN.has(n))await api('DELETE',`/blocks/${have[n]}`);
        if(add.length)log(`✓ links on ${card.split('/').pop()}: +${add.length}`);
      }catch(e){failed++;log(`✗ links on ${card}: ${e.message}`);}
    }
    log(`combos – created ${made}, redrawn ${upd}, up to date ${same}, removed ${gone}, failed ${failed}`);
    return {failed,combos,idOf};
  };
}
