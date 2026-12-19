// @natuscorporate/core — motor de enriquecimento de empresas da Natus (MIT)
// Extraído do worker de produção da Natus: leitura de site, validação e consulta de CNPJ,
// parser do Google Places. Roda em Cloudflare Workers, Node 18+, Deno e Bun (só usa fetch).

// ---- cache plugável: por padrão não guarda nada. Em Workers use setCache(cacheDaBorda); em Node, um Map. ----
let _cache = { get: async () => null, put: async () => {} };
export function setCache(c) { _cache = c; }
const cacheGet = key => _cache.get(key);
const cachePut = (key, obj, seg) => _cache.put(key, obj, seg);

const IG_RESERVADOS = new Set(["p", "reel", "reels", "explore", "stories", "accounts", "tv", "share", "about", "developer", "developers", "direct", "legal", "web", "sharer", "instagram", "_u", "privacy", "terms"]);
export const soDig = s => String(s || "").replace(/\D/g, "");
export function cnpjValido(c) {
  c = soDig(c); if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const dv = n => { let s = 0, pos = n - 7; for (let i = 0; i < n; i++) { s += +c[i] * pos--; if (pos < 2) pos = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === +c[12] && dv(13) === +c[13];
}
// v22.11 · frases do próprio site sobre quem produz: guarda o trecho, para o selo mostrar a prova
const PROD_PROPRIA = /f[áa]brica pr[óo]pria|produ[çc][ãa]o pr[óo]pria|fabrica[çc][ãa]o pr[óo]pria|nossas? f[áa]bricas?|f[áa]brica (localizada|instalada|situada|no estado)|nosso parque (fabril|industrial)|parque fabril|unidades? fabr(il|is)|unidades? industria(l|is)|planta industrial|linha de produ[çc][ãa]o|capacidade (produtiva|de produ[çc][ãa]o)|ind[úu]stria pr[óo]pria|somos (uma )?(f[áa]brica|fabricantes?|ind[úu]stria)|empresa fabricante|fabricante (nacional|brasileir[oa])|(uma das|a|o) maior(es)? fabricantes?|especializad[oa] na fabrica[çc][ãa]o|l[íi]der na fabrica[çc][ãa]o|\bfabricamos\b|\bproduzimos (nossos?|nossas?|todos? os|todas? as)\b/i;
const PROD_TERCEIROS = /somos (um |uma |os |as )?(revendedor(a|es)?|distribuidor(a|es)?|representantes?|importador(a|es)?)\b|\brevendemos\b|distribuidora de|(?<!\be )distribui[çc][ãa]o de|atacado e varejo|revenda de|representa[çc][õo]es comerciais|produ[çc][ãa]o terceirizada|fabrica[çc][ãa]o terceirizada|terceirizamos a (produ[çc][ãa]o|fabrica[çc][ãa]o)/i;
const trechoProd = (txt, re) => { const m = txt.match(re); if (!m) return ""; const i = Math.max(0, m.index - 40); return txt.slice(i, m.index + m[0].length + 50).trim().slice(0, 120); };
export function analisarHTML(h) {
  const low = h.toLowerCase();
  const pixel = /connect\.facebook\.net\/[^"']*fbevents\.js|fbq\(\s*['"]init/.test(low);
  const gads = /googleadservices\.com|googleads\.g\.doubleclick\.net|[\s'"=]aw-\d{6,}/.test(low);
  const gtm = /googletagmanager\.com\/(gtm|gtag)/.test(low);
  const ig = {};
  for (const m of h.matchAll(/instagram\.com\/([A-Za-z0-9._]{2,30})/gi)) { const u = m[1].replace(/\.+$/, "").toLowerCase(); if (!IG_RESERVADOS.has(u)) ig[u] = (ig[u] || 0) + 1; }
  const wa = new Set();
  for (const m of h.matchAll(/(?:wa\.me\/|whatsapp\.com\/send\/?\?(?:[^"'\s<>]*?&(?:amp;)?)?phone=|whatsapp:\/\/send\?phone=)\+?(\d{10,15})/gi)) wa.add(m[1]);   // v22.40 · número de fora tem até 15 dígitos
  const txt = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&([aeiou])(acute|circ|tilde);|&(c|C)cedil;/gi, (m, v, t, c) => c ? (c === "C" ? "Ç" : "ç") : v.normalize("NFD") + ({ acute: "\u0301", circ: "\u0302", tilde: "\u0303" })[t.toLowerCase()]).normalize("NFC").replace(/\s+/g, " ");
  const emails = new Set();
  for (const m of h.matchAll(/mailto:([^"'?\s<>]+@[^"'?\s<>]+)/gi)) { try { emails.add(decodeURIComponent(m[1]).toLowerCase()); } catch (e) {} }
  for (const m of txt.matchAll(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g)) { const e = m[0].toLowerCase(); if (!/\.(png|jpe?g|gif|webp|svg)$|sentry|wixpress|example|seudominio|email\.com$/.test(e)) emails.add(e); }
  const cnpjs = new Set();
  for (const m of txt.matchAll(/(\d{2}\.?\d{3}\.?\d{3}\/\d{4}[-.]?\d{2})|cnpj[^0-9]{0,20}(\d[\d.\/\s-]{12,20}\d)/gi)) { const d = soDig(m[1] || m[2]); if (cnpjValido(d)) cnpjs.add(d); }
  for (const m of h.matchAll(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g)) { const d = soDig(m[0]); if (cnpjValido(d)) cnpjs.add(d); }   // v22.13 · muitos sites guardam o rodapé em script ou atributo
  for (const m of h.matchAll(/"(?:taxID|vatID)"\s*:\s*"([^"]{14,24})"/gi)) { const d = soDig(m[1]); if (cnpjValido(d)) cnpjs.add(d); }   // v22.12 · dados estruturados do site
  const carreiras = /trabalhe conosco|vagas abertas|nossas vagas|carreiras|fa[çc]a parte do (nosso )?time|junte-se ao (nosso )?time|we'?re hiring|join our team|open positions|trabaja con nosotros|[úu]nete a nuestro equipo/i.test(txt) || /href=["'][^"']*(trabalhe-conosco|trabalheconosco|carreiras|\/vagas|\/careers|\/jobs|trabaja-con-nosotros|empleo)/i.test(h);
  return { pixel, gads, gtm, carreiras, prodPropria: trechoProd(txt, PROD_PROPRIA), prodTerceiros: trechoProd(txt, PROD_TERCEIROS), instagram: Object.entries(ig).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 4), whatsapp: [...wa].slice(0, 3), emails: [...emails].slice(0, 4), cnpjs: [...cnpjs].slice(0, 3), links: [...new Set([...h.matchAll(/href=["']([^"'#]{2,200})["']/gi)].map(m => m[1]))].slice(0, 80) };
}
export function siteLiberado(u) {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!h.includes(".") || h.length > 253) return false;
  if (/^[\d.]+$/.test(h) || /^\[|:/.test(h) || /^0x/i.test(h)) return false; // IP no lugar do nome
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example|onion)$/.test(h)) return false;
  if (/(^|\.)(workers\.dev|pages\.dev)$/.test(h)) return false;
  return true;
}
export async function lerPagina(raw, ms = 7000) {
  let u; try { u = new URL(/^https?:/i.test(raw) ? raw : "https://" + raw); } catch (e) { return { ok: false, motivo: "endereço inválido" }; }
  if (!siteLiberado(u)) return { ok: false, motivo: "endereço inválido" };
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const cab = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", accept: "text/html,application/xhtml+xml,*/*;q=0.8", "accept-language": "pt-BR,pt;q=0.9,en;q=0.8,es;q=0.7" };   // v22.42 · site de fora que não tem português abre em inglês ou espanhol
    let r, alvo = u;
    for (let salto = 0; ; salto++) {
      r = await fetch(alvo.toString(), { redirect: "manual", signal: ctrl.signal, headers: cab });
      if (r.status < 300 || r.status >= 400 || !r.headers.get("location")) break;
      if (salto >= 4) return { ok: false, motivo: "redirecionamentos demais" };
      try { alvo = new URL(r.headers.get("location"), alvo); } catch (e) { return { ok: false, motivo: "endereço inválido" }; }
      if (!siteLiberado(alvo)) return { ok: false, motivo: "endereço inválido" };
    }
    if (!r.ok) return { ok: false, motivo: "HTTP " + r.status };
    if (!/html|text/i.test(r.headers.get("content-type") || "text/html")) return { ok: false, motivo: "não é página" };
    const reader = r.body.getReader(), dec = new TextDecoder(); let h = "";
    while (h.length < 700000) { const { value, done } = await reader.read(); if (done) break; h += dec.decode(value, { stream: true }); }
    try { reader.cancel(); } catch (e) {}
    return { ok: true, url: alvo.toString(), ...analisarHTML(h) };
  } catch (e) { return { ok: false, motivo: e.name === "AbortError" ? "site demorou demais" : "site não abriu" }; }
  finally { clearTimeout(t); }
}
// v22.12 · CNPJ e produção própria costumam estar em Contato, Sobre ou Privacidade: abre até 3 páginas internas só quando a inicial não trouxe tudo
const PAG_EXTRA = /contato|fale-conosco|sobre|quem-somos|institucional|empresa|fabrica|privacidade|politica|termos|troca|devoluc|privacy|terms|refund|policies|contact|about|team|contacto|nosotros|quienes-somos|contactos|sobre-nos/i;   // v22.40 · + sites em inglês e espanhol
const pagPeso = u => /privacidade|politica|termos|troca|devoluc|privacy|terms|refund|policies/i.test(u) ? 2 : /institucional|quem-somos|sobre/i.test(u) ? 1 : 0;   // v22.36 · sem CNPJ na página inicial, as páginas legais vêm primeiro
export async function lerSite(raw) {
  let a = await lerPagina(raw);
  if (!a.ok && /não abriu|demorou/.test(a.motivo || "")) {   // v22.13 · há sites que só respondem com ou sem o www
    try { const u = new URL(/^https?:/i.test(raw) ? raw : "https://" + raw); u.hostname = u.hostname.startsWith("www.") ? u.hostname.slice(4) : "www." + u.hostname; const b = await lerPagina(u.toString()); if (b.ok) a = b; } catch (e) {}
  }
  if (!a.ok) return a;
  const links = a.links || []; delete a.links;
  if (a.cnpjs.length && (a.prodPropria || a.prodTerceiros)) return a;
  const base = new URL(a.url), extras = [...new Set(links.map(h => { try { const u = new URL(h, base); u.hash = ""; return u.host === base.host && u.toString() !== a.url && PAG_EXTRA.test(u.pathname) ? u.toString() : ""; } catch (e) { return ""; } }).filter(Boolean))].sort((x, y) => a.cnpjs.length ? 0 : pagPeso(y) - pagPeso(x)).slice(0, 3);
  for (const r of await Promise.all(extras.map(u => lerPagina(u, 4000)))) {
    if (!r.ok) continue;
    a.cnpjs = [...new Set([...a.cnpjs, ...r.cnpjs])].slice(0, 4);
    a.emails = [...new Set([...a.emails, ...r.emails])].slice(0, 4);
    a.whatsapp = [...new Set([...a.whatsapp, ...r.whatsapp])].slice(0, 3);
    a.instagram = [...new Set([...a.instagram, ...r.instagram])].slice(0, 4);
    a.prodPropria = a.prodPropria || r.prodPropria; a.prodTerceiros = a.prodTerceiros || r.prodTerceiros;
  }
  return a;
}
const SITUACAO = { 1: "NULA", 2: "ATIVA", 3: "SUSPENSA", 4: "INAPTA", 8: "BAIXADA" };
export async function consultaCNPJ(c) {
  const k = "cnpj2:" + c; const cache = await cacheGet(k); if (cache) return cache;
  for (const u of [`https://brasilapi.com.br/api/cnpj/v1/${c}`, `https://minhareceita.org/${c}`]) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(u, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": "natus-api/1.0 (+https://github.com/Natus-Corporation/natus-api)" } });
      if (r.status === 404) { const out = { ok: false, motivo: "CNPJ não encontrado na Receita" }; await cachePut(k, out, 7 * 86400); return out; }
      if (!r.ok) continue;
      const d = await r.json();
      const sit = d.descricao_situacao_cadastral || (typeof d.situacao_cadastral === "number" ? SITUACAO[d.situacao_cadastral] : d.situacao_cadastral) || "";
      const out = { ok: true, cnpj: c, fonte: u, razao: d.razao_social || "", fantasia: d.nome_fantasia || "", situacao: String(sit).toUpperCase(), abertura: d.data_inicio_atividade || "",
        porte: d.porte || d.descricao_porte || "", capital: +d.capital_social || 0, cnae: d.cnae_fiscal_descricao || "", cnaes2: (d.cnaes_secundarios || []).map(x => x.descricao || x.cnae_fiscal_descricao || "").filter(Boolean).slice(0, 12), municipio: d.municipio || "", uf: d.uf || "",
        socios: (d.qsa || []).map(s => ({ nome: s.nome_socio || s.nome || "", qual: s.qualificacao_socio || s.qualificacao || "" })).filter(s => s.nome).slice(0, 5),
        natureza: String(d.natureza_juridica || "").slice(0, 80), mei: d.opcao_pelo_mei == null ? null : !!d.opcao_pelo_mei, simples: d.opcao_pelo_simples == null ? null : !!d.opcao_pelo_simples,
        matriz: d.identificador_matriz_filial === 2 || /filial/i.test(d.descricao_identificador_matriz_filial || "") ? "filial" : d.identificador_matriz_filial === 1 || /matriz/i.test(d.descricao_identificador_matriz_filial || "") ? "matriz" : "",
        tel: [d.ddd_telefone_1, d.ddd_telefone_2].map(soDig).filter(x => x.length >= 10 && x.length <= 11).slice(0, 2), email: String(d.email || "").toLowerCase().slice(0, 120) };   // v22.36
      await cachePut(k, out, 30 * 86400);
      return out;
    } catch (e) {} finally { clearTimeout(t); }
  }
  return { ok: false, motivo: "consulta de CNPJ indisponível agora" };
}

const MAPS_PAISES = { US: "en", CA: "en", GB: "en", IE: "en", AU: "en", AE: "en", PT: "pt-PT", ES: "es", MX: "es", AR: "es", CL: "es", CO: "es", PE: "es", PY: "es", UY: "es" };
export const paisMaps = v => { const c = String(v || "").toUpperCase(); return c !== "BR" && MAPS_PAISES[c] ? c : ""; };
export const MAPS_CAMPOS = "places.id,places.displayName,places.formattedAddress,places.addressComponents,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.businessStatus,places.rating,places.userRatingCount,places.primaryType,places.types,nextPageToken";
export const mapsCorpo = (q, pais, token) => JSON.stringify({ textQuery: q, languageCode: pais ? MAPS_PAISES[pais] : "pt-BR", regionCode: pais || "BR", pageSize: 20, ...(token ? { pageToken: token } : {}) });
// um lugar do Google no formato do painel. No exterior: telefone internacional (+código do país), bairro ou cidade, e o país do endereço.
function lugarMaps(g, pais) {
  const comp = g.addressComponents || [], tem = t => comp.find(c => (c.types || []).includes(t));
  const bairro = ((tem("sublocality") || tem("sublocality_level_1") || (pais ? tem("neighborhood") || tem("locality") || tem("postal_town") : null)) || {}).longText || "";
  const o = { id: g.id, nome: g.displayName && g.displayName.text || "", endereco: g.formattedAddress || "", bairro, telefone: (pais ? g.internationalPhoneNumber : "") || g.nationalPhoneNumber || "", site: g.websiteUri || "", maps: g.googleMapsUri || "", status: g.businessStatus || "", nota: g.rating || null, avaliacoes: g.userRatingCount || 0, tipo: g.primaryType || "", tipos: g.types || [] };
  if (pais) o.pais = ((tem("country") || {}).shortText || pais).toUpperCase();
  return o;
}
export const lugaresMaps = (d, pais) => (d.places || []).map(g => lugarMaps(g, pais)).filter(l => !pais || l.pais === pais);   // regionCode só puxa para o país: o que vier de fora sai
