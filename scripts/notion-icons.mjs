// Minimal page icons: swaps the playbook's emojis for Notion's own grey line icons (call cards + call sub-pages).
// Only these emojis (and missing icons on the call sub-pages) are touched; any other icon somebody picks stays.
export const NATIVE={'⚡':'flash','🌀':'shuffle','🛡️':'shield','🧱':'grid','🏷️':'tag','🧠':'brain'};
export const TYPE={Front:'grid',Tag:'tag',Stunt:'shuffle',Blitz:'flash',Coverage:'shield'};
export const DB='43444ee9fcb381b7a40dc02ca543b612';
export const native=name=>({type:'icon',icon:{name,color:'gray'}});
export async function syncIcons({api,log,DRY}){
  if(DRY)return {failed:0}; let n=0,failed=0;
  try{ let cur; do{
      const r=await api('POST',`/databases/${DB}/query`,{page_size:100,...(cur?{start_cursor:cur}:{})}); cur=r.has_more?r.next_cursor:null;
      for(const p of r.results){const name=p.icon?.type==='emoji'&&NATIVE[p.icon.emoji]; if(!name)continue;
        try{await api('PATCH',`/pages/${p.id}`,{icon:native(name)},'2026-03-11');n++;}catch(e){failed++;log(`✗ icon ${p.id}: ${e.message}`);}}
    }while(cur);
  }catch(e){failed++;log(`✗ icons: ${e.message}`);}
  log(`icons – replaced ${n}, failed ${failed}`); return {failed};
}
