# Natus API

Prospecção B2B por API para o Brasil: **busca empresas no Google Maps, lê o site, confirma o CNPJ na Receita e escreve a primeira mensagem** — numa chamada.

```bash
curl https://api.natuscorp.com/v1/prospect \
  -H "Authorization: Bearer $NATUS_API_KEY" -H "content-type: application/json" \
  -d '{"query":"clínica odontológica em Niterói RJ","limite":5,"mensagem":{"oferta":"Captação de pacientes por WhatsApp"}}'
```

Chave grátis com **500 créditos** (≈ 60 empresas com site e CNPJ): `POST /v1/signup {"email":"..."}`. Sem cartão.

## O que tem aqui

| Pacote | O que é | Licença |
|---|---|---|
| [`@natuscorporate/core`](packages/core) | Motor aberto: leitor de sites (Instagram, WhatsApp, e-mail, Pixel/Google Ads, vagas), validação e consulta de CNPJ, parser do Google Places, proteção contra SSRF | MIT |
| [`@natuscorporate/sdk`](packages/sdk) | Cliente oficial (Node, Deno, Bun, navegador) | MIT |
| [`@natuscorporate/mcp`](packages/mcp) | Servidor MCP: dá ao Claude as ferramentas de prospecção | MIT |
| [`openapi.yaml`](openapi.yaml) | Contrato completo da API | MIT |
| `gateway/` | Gateway hospedado (chaves, créditos, limites). Referência para quem quiser rodar o próprio | MIT |

## SDK

```js
import { Natus } from "@natuscorporate/sdk";
const natus = new Natus({ apiKey: process.env.NATUS_API_KEY });

const { empresas } = await natus.search("pet shop em Niterói RJ");
const dados = await natus.enrich({ site: empresas[0].site });   // CNPJ, Instagram, WhatsApp, anúncios, vagas
const { mensagem } = await natus.message({ empresa: { nome: empresas[0].nome }, oferta: "Agendamento automático", canal: "whatsapp" });
```

## Claude / MCP

```json
{ "mcpServers": { "natus": { "command": "npx", "args": ["-y", "@natuscorporate/mcp"], "env": { "NATUS_API_KEY": "nk_live_..." } } } }
```

Depois peça ao Claude: *"Ache 10 escolas de idiomas em Niterói, confirme o CNPJ e escreva a primeira mensagem para cada uma."*

## Preços (1 crédito = R$ 0,01)

| Chamada | Créditos |
|---|---|
| `GET /v1/cnpj/{cnpj}` | 2 |
| `POST /v1/companies/enrich` | 5 (só CNPJ: 2) |
| `POST /v1/outreach/message` | 10 |
| `POST /v1/companies/search` (até 20 empresas) | 60 |
| `POST /v1/prospect` | 60 + 5 por empresa (+10 por mensagem) |
| `POST /v1/optout` | grátis |

Pré-pago, sem mensalidade e sem fidelidade. Créditos devolvidos automaticamente quando a chamada falha.

## Rodar o seu próprio gateway

```bash
npm install && npm test
cd gateway
wrangler kv namespace create natus-api      # cole o id no wrangler.toml
wrangler secret put GOOGLE_PLACES_KEY
wrangler secret put ANTHROPIC_KEY
wrangler secret put ADMIN_TOKEN
wrangler deploy
```

Você paga o Google e a Anthropic direto; o `@natuscorporate/core` roda sozinho em qualquer runtime com `fetch`.

## Uso responsável

Os dados vêm de fontes públicas (Google Maps, sites das próprias empresas, Receita Federal). Prospecção B2B precisa respeitar a **LGPD** e as regras do WhatsApp: identifique-se, ofereça saída (`SAIR`) e registre quem pedir em `/v1/optout`. Números marcados como "não contatar" saem dos resultados para todos os clientes. Disparo em massa para números não solicitados pode banir seu número. Termos do Google Maps: use os dados para prospectar, não para montar ou revender uma base própria.

## Licença

MIT. Marca "Natus" e o serviço hospedado são da Natus.
