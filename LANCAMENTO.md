# Kit de lançamento — Natus API

## 1. Colocar no ar (≈ 30 min)
1. Repositório: `github.com/Natus-Corporation/natus-api` (público). Rode `npm test` antes de subir. **Confira que não há chaves em nenhum arquivo** (`.dev.vars` está no `.gitignore`).
2. Cloudflare: `wrangler kv namespace create natus-api` → cole o id em `gateway/wrangler.toml`.
3. Segredos: `GOOGLE_PLACES_KEY`, `ANTHROPIC_KEY`, `ADMIN_TOKEN` (texto longo aleatório).
4. DNS: crie `api.natuscorp.com` no Cloudflare e ligue ao worker `natus-api` (descomente `routes`).
5. `wrangler deploy`. Teste: `curl -X POST https://api.natuscorp.com/v1/signup -d '{"email":"voce@..."}'`.
6. Alerta de gasto no Google Cloud (R$ 50) e recarga automática na Anthropic, como na Natus.
7. Vender crédito no começo: Pix manual + `POST /v1/admin/creditos`. Stripe só depois que 3 pessoas pagarem.

## 2. Thread para o X (copie e cole)
1/ Construí uma API de prospecção B2B para o Brasil e abri o código do motor.
Uma chamada: acha empresas no Google Maps, lê o site, confirma o CNPJ na Receita e escreve a 1ª mensagem. 🧵

2/ Antes (você faria na mão): Maps → abrir site → caçar CNPJ → consultar Receita → escrever mensagem.
Agora: POST /v1/prospect. [vídeo curto do terminal]

3/ Funciona dentro do Claude via MCP. Peça: "ache 10 escolas de idiomas em Niterói, confirme o CNPJ e escreva a abordagem". Ele faz.

4/ O motor é MIT (leitor de site, CNPJ, parser do Maps). Você pode rodar sozinho com as suas chaves. A API hospedada é pré-pago, sem mensalidade: 500 créditos grátis.

5/ Tem trava de LGPD: quem pede para sair entra na lista "não contatar" e some dos resultados de todo mundo.

6/ Código: github.com/Natus-Corporation/natus-api · Docs e chave grátis: api.natuscorp.com

## 3. Primeiros 30 dias — o que medir
- Cadastros, quem gasta os 500 créditos, quem compra o primeiro pacote.
- Volume mensal dos que pagam (isso decide se "API lucra mais que plataforma").
- Estrelas e instalações do `@natuscorporate/mcp`.
- Se em 30 dias ninguém pagar: a API vira vitrine, não produto. Não construir RH/análise antes disso.

## 4. Publicar os pacotes (opcional)
`npm publish --access public` em `packages/core`, `packages/sdk`, `packages/mcp` (precisa da organização `@natus` no npm). Enquanto isso, `npx` não funciona: use o caminho local do `packages/mcp/index.mjs`.
