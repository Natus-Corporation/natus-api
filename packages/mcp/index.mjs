#!/usr/bin/env node
// Servidor MCP da Natus API: dá ao Claude (e a qualquer cliente MCP) as ferramentas de prospecção B2B.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Natus } from "@natuscorporate/sdk";

const natus = () => new Natus({ baseUrl: process.env.NATUS_API_URL || undefined });
const ok = d => ({ content: [{ type: "text", text: JSON.stringify(d, null, 2) }] });
const falha = e => ({ isError: true, content: [{ type: "text", text: (e && e.message) || String(e) }] });
const run = fn => async a => { try { return ok(await fn(a)); } catch (e) { return falha(e); } };

export function criarServidor() {
  const s = new McpServer({ name: "natus", version: "1.0.0" });
  s.tool("natus_saldo", "Mostra créditos restantes e a tabela de preços da Natus API.", {}, run(() => natus().me()));
  s.tool("natus_buscar_empresas", "Busca empresas no Google Maps (ex.: 'clínica odontológica em Niterói RJ'). Gasta 60 créditos por página de até 20 empresas.", { query: z.string().min(3), pagina_token: z.string().optional() }, run(a => natus().search(a.query, a.pagina_token ? { pagina_token: a.pagina_token } : {})));
  s.tool("natus_enriquecer_empresa", "Lê o site da empresa (Instagram, WhatsApp, e-mail, anúncios, vagas) e confirma o CNPJ na Receita. 5 créditos.", { site: z.string().optional(), cnpj: z.string().optional() }, run(a => natus().enrich(a)));
  s.tool("natus_consultar_cnpj", "Consulta um CNPJ na Receita Federal (razão social, situação, sócios, porte). 2 créditos.", { cnpj: z.string().min(11) }, run(a => natus().cnpj(a.cnpj)));
  s.tool("natus_escrever_mensagem", "Escreve a primeira mensagem de prospecção para uma empresa. 10 créditos.", { nome: z.string(), oferta: z.string(), segmento: z.string().optional(), cidade: z.string().optional(), canal: z.enum(["whatsapp", "instagram", "email"]).optional(), tom: z.enum(["direto", "consultivo", "informal"]).optional() }, run(a => natus().message({ empresa: { nome: a.nome, segmento: a.segmento, cidade: a.cidade }, oferta: a.oferta, canal: a.canal, tom: a.tom })));
  s.tool("natus_prospectar", "Faz tudo de uma vez: busca empresas, lê o site, confirma o CNPJ e (opcional) escreve a mensagem. Máx. 20 empresas.", { query: z.string().min(3), limite: z.number().int().min(1).max(20).optional(), oferta: z.string().optional(), canal: z.enum(["whatsapp", "instagram"]).optional() }, run(a => natus().prospect(a.query, { limite: a.limite, ...(a.oferta ? { mensagem: { oferta: a.oferta, canal: a.canal } } : {}) })));
  s.tool("natus_nao_contatar", "Marca um telefone como 'não contatar' (vale para toda a Natus API). Use sempre que alguém pedir para sair.", { telefone: z.string() }, run(a => natus().optout(a.telefone)));
  return s;
}
// Roda como servidor só quando executado direto (funciona no Windows, Mac, Linux e via npx/symlink).
const direto = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (direto) await criarServidor().connect(new StdioServerTransport());
