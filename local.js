// Guarda tudo neste aparelho (IndexedDB), com a mesma forma de uso do banco do app original.
{
const abrirBanco=()=>new Promise((ok,no)=>{const r=indexedDB.open('meu-caixa',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const todos=b=>new Promise((ok,no)=>{const m=new Map(),r=b.transaction('docs').objectStore('docs').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok(m);m.set(c.key,c.value);c.continue()};r.onerror=()=>no(r.error)});
// uma transação só: ou grava tudo, ou nada
const gravar=(b,f)=>new Promise((ok,no)=>{const t=b.transaction('docs','readwrite',{durability:'strict'});f(t.objectStore('docs'));t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no({code:t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'})});
const mudou=()=>{try{localStorage.setItem('mudou','1');if(!localStorage.getItem('copia'))localStorage.setItem('copia',String(Date.now()))}catch{}};
const pronto=(async()=>{
  const b=await abrirBanco(),docs=await todos(b),ouvintes=new Set();navigator.storage?.persist?.().catch(()=>{});
  const avisar=()=>{for(const f of ouvintes)f()},um=p=>({id:p.split('/').pop(),exists:docs.has(p),data:()=>docs.get(p),metadata:{fromCache:false}});
  const ouvir=ler=>next=>{const f=()=>next(ler());ouvintes.add(f);queueMicrotask(()=>ouvintes.has(f)&&f());return()=>ouvintes.delete(f)};
  const consulta=(c,w=[])=>{const ler=()=>{const d=[...docs.keys()].filter(k=>k.startsWith(c+'/')&&w.every(([f,o,v])=>o==='in'?v.includes(docs.get(k)[f]):docs.get(k)[f]===v)).sort().map(um);return{docs:d,size:d.length,empty:!d.length,metadata:{fromCache:false}}};
    return{where:(f,o,v)=>consulta(c,[...w,[f,o,v]]),get:async()=>ler(),onSnapshot:ouvir(ler)}};
  return{collection:c=>consulta(c),
    doc:p=>({set:async d=>{d=JSON.parse(JSON.stringify(d));await gravar(b,s=>s.put(d,p));docs.set(p,d);if(p!=='config/trava')mudou();avisar()},delete:async()=>{await gravar(b,s=>s.delete(p));docs.delete(p);if(p!=='config/trava')mudou();avisar()},onSnapshot:ouvir(()=>um(p))}),
    copiar:()=>Object.fromEntries([...docs].filter(([p])=>p!=='config/trava')),
    trocarTudo:async(novos,manterSenha)=>{const tr=manterSenha&&docs.get('config/trava');await gravar(b,s=>{s.clear();for(const[p,d]of Object.entries(novos))s.put(d,p);if(tr)s.put(tr,'config/trava')});docs.clear();for(const[p,d]of Object.entries(novos))docs.set(p,d);if(tr)docs.set('config/trava',tr);avisar()}};
})();pronto.catch(()=>{});
// no iPhone abre a folha de compartilhar (Salvar em Arquivos); no computador baixa
const entregar=async({filename,data,tipo='text/csv'})=>{const f=new File([data],filename,{type:tipo});
  if(navigator.maxTouchPoints>0&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){throw{code:e?.name==='AbortError'?'declined':'unavailable'}}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)};
window.caixa={abrir:()=>pronto,entregar};
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
