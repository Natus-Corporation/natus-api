// @natuscorporate/sdk — cliente oficial da Natus API (MIT). Node 18+, Deno, Bun e navegadores.
export class NatusError extends Error {
  constructor(status, body) { super((body && body.erro) || "Erro " + status); this.status = status; this.codigo = body && body.codigo; this.detalhes = body; }
}
export class Natus {
  constructor({ apiKey = (typeof process !== "undefined" && process.env && process.env.NATUS_API_KEY) || "", baseUrl = (typeof process !== "undefined" && process.env && process.env.NATUS_API_URL) || "https://api.natuscorp.com" } = {}) {
    if (!apiKey) throw new Error("Informe apiKey ou defina NATUS_API_KEY");
    this.apiKey = apiKey; this.baseUrl = baseUrl.replace(/\/$/, "");
  }
  async #req(method, path, body) {
    const r = await fetch(this.baseUrl + path, { method, headers: { authorization: "Bearer " + this.apiKey, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new NatusError(r.status, d);
    return d;
  }
  me() { return this.#req("GET", "/v1/me"); }
  cnpj(cnpj) { return this.#req("GET", "/v1/cnpj/" + encodeURIComponent(String(cnpj).replace(/\D/g, ""))); }
  search(query, opts = {}) { return this.#req("POST", "/v1/companies/search", { query, ...opts }); }
  enrich({ site, cnpj } = {}) { return this.#req("POST", "/v1/companies/enrich", { site, cnpj }); }
  message({ empresa, oferta, canal, tom }) { return this.#req("POST", "/v1/outreach/message", { empresa, oferta, canal, tom }); }
  prospect(query, opts = {}) { return this.#req("POST", "/v1/prospect", { query, ...opts }); }
  optout(telefone) { return this.#req("POST", "/v1/optout", { telefone }); }
  static async signup(email, baseUrl = (typeof process !== "undefined" && process.env && process.env.NATUS_API_URL) || "https://api.natuscorp.com") {
    const r = await fetch(baseUrl + "/v1/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new NatusError(r.status, d); return d;
  }
}
export default Natus;
