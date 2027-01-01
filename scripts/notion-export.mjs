// Notion → offline playbook: copies every page below the playbook home (and every call card) to book/pages.json + book/img/.
// Env: NOTION_TOKEN. Read-only towards Notion. If anything fails, nothing in book/ is replaced.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'), OUT=process.env.OUT_DIR||path.join(ROOT,'book'), IMG=path.join(OUT,'img');
const TOKEN=process.env.NOTION_TOKEN, API=process.env.NOTION_API||'https://api.notion.com/v1';
const HOME=process.env.NOTION_HOME||'43444ee9fcb3811b88f4e406f3951dc2';
const id32=s=>String(s||'').replace(/-/g,''), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url,opt={},raw){
  for(let t=0;;t++){ let r,err; try{r=await fetch(url,opt);}catch(e){err=e;}
    if(r?.ok)return raw?r:r.json();
    if(t<5&&(err||r.status===429||r.status>=500)){await wait((+(r?.headers.get('retry-after'))||2**t)*1000);continue;}
    throw new Error(`${url.split('?')[0]}: ${err||r.status+' '+(await r.text()).slice(0,200)}`); }
}
const api=(m,u,b)=>get(API+u,{method:m,headers:{Authorization:`Bearer ${TOKEN}`,'Notion-Version':'2022-06-28','Content-Type':'application/json'},body:b&&JSON.stringify(b)});
async function kids(id){const o=[];let c='';do{const r=await api('GET',`/blocks/${id}/children?page_size=100${c&&'&start_cursor='+c}`);o.push(...r.results);c=r.has_more?r.next_cursor:'';}while(c);return o;}

fs.mkdirSync(IMG,{recursive:true});
const pages={}, files=new Map(), queue=[id32(HOME)], seen=new Set(queue), dbs={};
const add=id=>{id=id32(id);if(!seen.has(id)){seen.add(id);queue.push(id);}return id;};
async function image(b){
  const f=b[b.type], url=(f.file||f.external)?.url; if(!url)return '';
  const r=await get(url,{},true), buf=Buffer.from(await r.arrayBuffer()), ct=(r.headers.get('content-type')||'').split(';')[0];
  const ext={'image/svg+xml':'svg','image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'}[ct]||(new URL(url).pathname.match(/\.(svg|png|jpe?g|webp|gif)$/i)||[,'png'])[1].toLowerCase();
  const name=crypto.createHash('sha1').update(buf).digest('hex').slice(0,16)+'.'+ext;
  if(!fs.existsSync(path.join(IMG,name)))fs.writeFileSync(path.join(IMG,name),buf);
  files.set(name,buf.length); return name;
}
const col=c=>c&&c!=='default'?` class="c-${esc(c)}"`:'';
function rich(rt=[]){return rt.map(x=>{let h=esc(x.plain_text).replace(/\n/g,'<br>');const a=x.annotations||{};
  if(a.code)h=`<code>${h}</code>`;if(a.bold)h=`<b>${h}</b>`;if(a.italic)h=`<i>${h}</i>`;if(a.strikethrough)h=`<s>${h}</s>`;if(a.underline)h=`<u>${h}</u>`;
  if(a.color&&a.color!=='default')h=`<span${col(a.color)}>${h}</span>`;
  const l=x.href; if(l){const m=/^\/|notion\.(so|com|site)/.test(l)&&l.split(/[?#]/)[0].match(/([0-9a-f]{32})$/i); h=m?`<a data-page="${m[1].toLowerCase()}" href="${esc(l.startsWith('/')?'https://www.notion.so'+l:l)}">${h}</a>`:/^(https?:|mailto:)/i.test(l)?`<a href="${esc(l)}">${h}</a>`:h;}
  return h;}).join('');}
const unknown={};
async function render(list){
  let o='',li='';
  for(const b of list){
    const t=b.type,d=b[t]||{},want=t==='bulleted_list_item'?'ul':t==='numbered_list_item'?'ol':'';
    if(li&&li!==want){o+=`</${li}>`;li='';} if(want&&li!==want){o+=`<${want}>`;li=want;}
    const nested=b.has_children&&!['child_page','child_database','table'].includes(t); const inner=nested?await render(await kids(b.id)):'';
    const x=rich(d.rich_text),c=col(d.color);
    if(want)o+=`<li${c}>${x}${inner}</li>`;
    else if(t==='paragraph')o+=x||inner?`<p${c}>${x}</p>${inner&&`<div class="in">${inner}</div>`}`:'';
    else if(/^heading_\d$/.test(t)){const h=`h${+t.slice(-1)+1}`;o+=d.is_toggleable?`<details open><summary><${h}${c}>${x}</${h}></summary>${inner}</details>`:`<${h}${c}>${x}</${h}>`;}
    else if(t==='toggle')o+=`<details><summary${c}>${x}</summary>${inner}</details>`;
    else if(t==='to_do')o+=`<p${c}>${d.checked?'☑':'☐'} ${x}</p>${inner}`;
    else if(t==='callout')o+=`<aside${c}>${d.icon?.emoji?`<span class="ic">${esc(d.icon.emoji)}</span>`:''}<div>${x&&`<p>${x}</p>`}${inner}</div></aside>`;
    else if(t==='quote')o+=`<blockquote${c}>${x}${inner}</blockquote>`;
    else if(t==='code')o+=`<pre>${x}</pre>`;
    else if(t==='equation')o+=`<p><code>${esc(d.expression)}</code></p>`;
    else if(t==='divider')o+='<hr>';
    else if(t==='image'){const n=await image(b),cap=rich((d.caption||[]).filter(z=>!/· sync /.test(z.plain_text)));o+=n?`<figure><img loading="lazy" src="img/${n}" alt="${esc((d.caption||[]).map(z=>z.plain_text).join('')||'Playbook image')}">${cap&&`<figcaption>${cap}</figcaption>`}</figure>`:'';}
    else if(t==='table'){const rows=await kids(b.id);o+=`<div class="tb"><table>${rows.map((r,i)=>`<tr>${r.table_row.cells.map((z,j)=>{const g=(d.has_column_header&&!i)||(d.has_row_header&&!j)?'th':'td';return `<${g}>${rich(z)}</${g}>`;}).join('')}</tr>`).join('')}</table></div>`;}
    else if(t==='column_list')o+=`<div class="cols">${inner}</div>`;
    else if(t==='column'||t==='synced_block'||t==='template')o+=t==='column'?`<div>${inner}</div>`:inner;
    else if(t==='child_page')o+=`<a class="pg" data-page="${add(b.id)}">${esc(d.title)}</a>`;
    else if(t==='link_to_page'){const p=d.page_id||d.database_id;if(p)o+=`<a class="pg" data-page="${id32(p)}">Open page</a>`;}
    else if(t==='child_database'){o+=`<a class="pg" data-db="${await database(id32(b.id),d.title)}">${esc(d.title)}</a>`;}
    else if(['embed','bookmark','link_preview','video','file','pdf'].includes(t)){const u=d.url||d.external?.url;o+=u?`<p><a href="${esc(u)}">${esc(rich(d.caption).replace(/<[^>]+>/g,'')||u)}</a></p>`:`<p class="c-gray">${t} – only in Notion</p>`;}
    else if(!['table_of_contents','breadcrumb'].includes(t)){unknown[t]=(unknown[t]||0)+1;o+=inner;}
  }
  return o+(li&&`</${li}>`);
}
const val=p=>{const v=p[p.type];return p.type==='title'||p.type==='rich_text'?v.map(x=>x.plain_text).join(''):p.type==='select'||p.type==='status'?v?.name:p.type==='multi_select'?v.map(x=>x.name).join(', '):p.type==='number'?v:undefined;};
async function database(id,title){
  if(dbs[id])return id; dbs[id]={title,rows:[]}; let c;
  do{const r=await api('POST',`/databases/${id}/query`,{page_size:100,...(c&&{start_cursor:c})});
    for(const p of r.results){if(p.properties.Archived?.checkbox)continue; const props={};for(const k in p.properties){const v=val(p.properties[k]);if(v!=null&&v!=='')props[k]=v;} dbs[id].rows.push({id:add(p.id),props});} c=r.has_more?r.next_cursor:null;}while(c);
  dbs[id].rows.sort((a,b)=>(a.props.Order??1e9)-(b.props.Order??1e9)); return id;
}
async function page(id){
  const p=await api('GET',`/pages/${id}`), tp=Object.values(p.properties).find(x=>x.type==='title');
  const list=await kids(id);
  pages[id]={title:tp?val(tp):'Untitled',icon:p.icon?.emoji||'',edited:p.last_edited_time,html:await render(list)};
}
if(!TOKEN){console.error('NOTION_TOKEN is not set');process.exit(1);}
let running=0,fail=null;
while(queue.length||running){                       // three pages at a time (Notion allows about 3 requests per second)
  if(fail)throw fail;
  if(queue.length&&running<3){running++;const id=queue.shift();page(id).catch(e=>{e.message=`page ${id}: ${e.message}`;fail=e;}).finally(()=>running--);}
  else await wait(20);
  if(!queue.length&&!running&&fail)throw fail;
}
const sorted=Object.fromEntries(Object.keys(pages).sort().map(k=>[k,pages[k]]));
const out={home:id32(HOME),updated:Object.values(pages).map(p=>p.edited).sort().pop(),pages:sorted,dbs,files:[...files].sort((a,b)=>a[0]<b[0]?-1:1)};
fs.writeFileSync(path.join(OUT,'pages.json'),JSON.stringify(out,null,1));
for(const f of fs.readdirSync(IMG))if(!files.has(f))fs.unlinkSync(path.join(IMG,f));
console.log(`done – ${Object.keys(pages).length} pages, ${files.size} images, ${(([...files.values()].reduce((a,b)=>a+b,0))/1e6).toFixed(1)} MB`, Object.keys(unknown).length?'· not supported: '+JSON.stringify(unknown):'');
