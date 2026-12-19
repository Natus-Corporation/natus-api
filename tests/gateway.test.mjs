import worker from '../gateway/worker.mjs';
let ok=0,bad=0; const t=(n,c)=>{ c?ok++:(bad++,console.log('FALHOU:',n)); };
// KV simulado
const store=new Map(); const KV={ get:async(k,tipo)=>{const v=store.get(k); if(v==null) return null; return tipo==='json'?JSON.parse(v):v;}, put:async(k,v)=>{store.set(k,String(v));} };
const env={KV, GOOGLE_PLACES_KEY:'g', ANTHROPIC_KEY:'a', ADMIN_TOKEN:'adm-secreto-123', LIMITE_MAPS_DIA:'5', CADASTROS_DIA:'3'};
// rede simulada
let maps=0, claude=0, falhaMaps=false;
globalThis.fetch=async(u,o)=>{ u=String(u);
  if(u.includes('places.googleapis.com')){ maps++; if(falhaMaps) return new Response('{"error":{"message":"x"}}',{status:500});
    return new Response(JSON.stringify({places:[{id:'1',displayName:{text:'Clínica Sorriso'},formattedAddress:'Rua A, Niterói',nationalPhoneNumber:'(21) 99999-1234',websiteUri:'https://clinicasorriso.com.br',addressComponents:[]},{id:'2',displayName:{text:'Odonto Bloqueada'},formattedAddress:'Rua B',nationalPhoneNumber:'(21) 98888-0000',addressComponents:[]}],nextPageToken:'tok2'}),{status:200}); }
  if(u.includes('api.anthropic.com')){ claude++; return new Response(JSON.stringify({content:[{type:'text',text:'Olá! Vi a Clínica Sorriso... Se preferir não receber mensagens, responda SAIR.'}]}),{status:200}); }
  if(u.includes('brasilapi')||u.includes('minhareceita')) return new Response(JSON.stringify({razao_social:'CLINICA SORRISO LTDA',descricao_situacao_cadastral:'ATIVA',porte:'DEMAIS',capital_social:5000,qsa:[]}),{status:200});
  if(u.includes('clinicasorriso.com.br')) return new Response('<html><footer>CLINICA SORRISO LTDA CNPJ 11.222.333/0001-81 <a href="https://instagram.com/clinicasorriso">ig</a> Trabalhe conosco</footer><script src="https://connect.facebook.net/x/fbevents.js"></script></html>',{status:200,headers:{'content-type':'text/html'}});
  return new Response('nope',{status:404}); };
const call=(path,{method='GET',body,key,adm,ip='1.1.1.1'}={})=>worker.fetch(new Request('https://api.test'+path,{method,headers:{'content-type':'application/json','cf-connecting-ip':ip,...(key?{authorization:'Bearer '+key}:{}),...(adm?{authorization:'Bearer '+adm}:{})},body:body?JSON.stringify(body):undefined}),env);
const J=async r=>r.json();

// sem chave
t('sem chave → 401',(await call('/v1/me')).status===401);
t('chave malformada → 401',(await call('/v1/me',{key:'abc'})).status===401);
// cadastro
let r=await call('/v1/signup',{method:'POST',body:{email:'dev@exemplo.com'}}); let d=await J(r);
t('signup 201',r.status===201 && /^nk_live_[0-9a-f]{40}$/.test(d.chave) && d.creditos===500); const key=d.chave;
t('signup duplicado → 409',(await call('/v1/signup',{method:'POST',body:{email:'DEV@exemplo.com'}})).status===409);
t('signup e-mail ruim → 400',(await call('/v1/signup',{method:'POST',body:{email:'x'}})).status===400);
t('chave guardada com hash (não em texto)',![...store.keys()].some(k=>k.includes(key)) && ![...store.values()].some(v=>v.includes(key)));
// me
d=await J(await call('/v1/me',{key})); t('me: 500 créditos',d.creditos===500);
// cnpj
r=await call('/v1/cnpj/11222333000181',{key}); d=await J(r); t('cnpj ok e cobra 2',r.status===200&&d.razao==='CLINICA SORRISO LTDA'&&d.creditos===498);
r=await call('/v1/cnpj/11222333000180',{key}); t('cnpj inválido → 400 sem cobrar',r.status===400 && (await J(await call('/v1/me',{key}))).creditos===498);
// busca
r=await call('/v1/companies/search',{method:'POST',key,body:{query:'dentista Niterói'}}); d=await J(r);
t('busca ok',r.status===200&&d.empresas.length===2&&d.proxima_pagina==='tok2'&&d.creditos===438);
// não contatar
await call('/v1/optout',{method:'POST',key,body:{telefone:'(21) 98888-0000'}});
d=await J(await call('/v1/companies/search',{method:'POST',key,body:{query:'dentista Niterói'}}));
t('optout remove telefone',d.empresas[1].telefone===''&&d.empresas[1].nao_contatar===true&&d.empresas[0].telefone!=='');
// falha do Maps devolve créditos
falhaMaps=true; const antes=(await J(await call('/v1/me',{key}))).creditos;
r=await call('/v1/companies/search',{method:'POST',key,body:{query:'x'}}); t('falha Maps → 502',r.status===502);
t('falha Maps devolve créditos',(await J(await call('/v1/me',{key}))).creditos===antes); falhaMaps=false;
// enrich
r=await call('/v1/companies/enrich',{method:'POST',key,body:{site:'clinicasorriso.com.br'}}); d=await J(r);
t('enrich lê site + CNPJ',r.status===200&&d.site.ok&&d.site.pixel&&d.site.instagram[0]==='clinicasorriso'&&d.cnpj&&d.cnpj.razao==='CLINICA SORRISO LTDA');
r=await call('/v1/companies/enrich',{method:'POST',key,body:{site:'http://127.0.0.1/admin'}}); d=await J(r);
t('enrich bloqueia SSRF',d.site&&d.site.ok===false);
// mensagem
r=await call('/v1/outreach/message',{method:'POST',key,body:{empresa:{nome:'Clínica Sorriso'},oferta:'Captação de pacientes',canal:'whatsapp'}}); d=await J(r);
t('mensagem ok',r.status===200&&/SAIR/.test(d.mensagem));
// prospect combo
const before=(await J(await call('/v1/me',{key}))).creditos;
r=await call('/v1/prospect',{method:'POST',key,body:{query:'dentista Niterói',limite:2,mensagem:{oferta:'Captação'}}}); d=await J(r);
t('prospect traz dados e mensagem',r.status===200&&d.total===2&&d.empresas.some(e=>e.dados&&e.dados.cnpj)&&d.empresas.every(e=>e.mensagem));
t('prospect cobra só o usado (60+2*15=90)',before-d.creditos===90);
// teto diário do Maps (limite 5: já usou 4 buscas bem sucedidas... )
let ultimo; for(let i=0;i<4;i++) ultimo=await call('/v1/companies/search',{method:'POST',key,body:{query:'y'+i}});
t('teto diário do Maps → 503',ultimo.status===503);
// sem créditos
const k2=await J(await call('/v1/admin/chaves',{method:'POST',adm:'adm-secreto-123',body:{email:'pobre@x.com',creditos:1}}));
r=await call('/v1/cnpj/11222333000181',{key:k2.chave}); t('sem créditos → 402',r.status===402);
// admin
t('admin sem token → 401',(await call('/v1/admin/creditos',{method:'POST',body:{email:'pobre@x.com',creditos:10}})).status===401);
t('admin com token credita',(await J(await call('/v1/admin/creditos',{method:'POST',adm:'adm-secreto-123',body:{email:'pobre@x.com',creditos:100}}))).creditos===101);
// cadastros por dia (limite 3: dev + pobre via admin não conta → mais 3)
let c409=0; for(const e of ['a@a.com','b@b.com','c@c.com']) { const x=await call('/v1/signup',{method:'POST',body:{email:e},ip:'9.9.'+e}); if(x.status===503) c409++; }
t('teto de cadastros por dia',c409>=1);
t('rota desconhecida → 404',(await call('/v1/nada',{key})).status===404);
console.log(`${ok} ok, ${bad} falhas`); process.exit(bad?1:0);
