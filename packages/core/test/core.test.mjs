import * as C from '../src/index.mjs';
let ok=0,bad=0; const t=(n,c)=>{ c?ok++:(bad++,console.log('FALHOU',n)); };
t('cnpj válido', C.cnpjValido('11.222.333/0001-81'));
t('cnpj inválido', !C.cnpjValido('11.222.333/0001-80'));
t('cnpj repetido', !C.cnpjValido('00000000000000'));
t('ssrf localhost', !C.siteLiberado(new URL('http://localhost/x')));
t('ssrf ip', !C.siteLiberado(new URL('http://127.0.0.1/')));
t('ssrf workers.dev', !C.siteLiberado(new URL('https://x.workers.dev/')));
t('site ok', C.siteLiberado(new URL('https://empresa.com.br/')));
const html=`<html><body><a href="https://instagram.com/loja.exemplo">ig</a><a href="https://wa.me/5521999991234">wa</a>
<a href="mailto:contato@empresa.com.br">m</a><footer>Empresa LTDA CNPJ 11.222.333/0001-81 · Trabalhe conosco · Fábrica própria em Betim</footer>
<script src="https://connect.facebook.net/en_US/fbevents.js"></script></body></html>`;
const a=C.analisarHTML(html);
t('instagram', a.instagram[0]==='loja.exemplo'); t('whatsapp', a.whatsapp[0]==='5521999991234');
t('email', a.emails.includes('contato@empresa.com.br')); t('cnpj site', a.cnpjs[0]==='11222333000181');
t('pixel', a.pixel===true); t('carreiras', a.carreiras===true); t('fábrica própria', /fábrica própria/i.test(a.prodPropria));
const l=C.lugaresMaps({places:[{id:'x',displayName:{text:'Loja A'},formattedAddress:'Rua 1',nationalPhoneNumber:'(21) 99999-1234',websiteUri:'https://a.com.br',addressComponents:[{types:['sublocality'],longText:'Centro'}]}]},'');
t('maps parse', l[0].nome==='Loja A' && l[0].bairro==='Centro' && l[0].site==='https://a.com.br');
// CNPJ com fetch simulado + cache
let calls=0; globalThis.fetch=async(u)=>{calls++; return new Response(JSON.stringify({razao_social:'EMPRESA LTDA',nome_fantasia:'Empresa',descricao_situacao_cadastral:'ATIVA',porte:'DEMAIS',capital_social:1000,qsa:[{nome_socio:'FULANO',qualificacao_socio:'Sócio-Administrador'}]}),{status:200});};
const m=new Map(); C.setCache({get:async k=>m.get(k)||null,put:async(k,o)=>{m.set(k,o)}});
const r1=await C.consultaCNPJ('11222333000181'), r2=await C.consultaCNPJ('11222333000181');
t('cnpj consulta', r1.ok && r1.razao==='EMPRESA LTDA' && r1.socios[0].nome==='FULANO'); t('cache evita 2ª chamada', calls===1);
console.log(`${ok} ok, ${bad} falhas`);
