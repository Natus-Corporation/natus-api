# @natuscorporate/core

Motor aberto da **Natus**: enriquecimento de empresas brasileiras. É o que roda por baixo da Natus API e funciona sozinho, em qualquer runtime com `fetch`, sem chave e sem conta.

```bash
npm i @natuscorporate/core
```

## O que tem

- **Leitor de sites** (`lerSite`): encontra Instagram, WhatsApp, e-mail, Pixel/Google Ads e vagas abertas.
- **CNPJ**: validação (`cnpjValido`) e consulta (`consultaCNPJ`).
- **Google Places**: monta a busca (`mapsCorpo`) e converte o resultado (`lugaresMaps`).
- **Proteção contra SSRF** (`siteLiberado`): bloqueia endereços internos antes de buscar uma página.

```js
import { lerSite, cnpjValido } from "@natuscorporate/core";

console.log(cnpjValido("00.000.000/0001-91"));
console.log(await lerSite("https://exemplo.com.br"));
```

Para a busca no Maps, o escopo da chave do Google e o custo são seus. Quem prefere uma chamada pronta usa o `@natuscorporate/sdk`.

## Links

- Documentação: https://api.natuscorp.com
- Código: https://github.com/Natus-Corporation/natus-api
- Licença: MIT
