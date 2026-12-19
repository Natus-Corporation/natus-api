# @natuscorporate/sdk

Cliente oficial da **Natus API**: prospecção B2B por API para o Brasil (busca no Google Maps, leitura do site, confirmação de CNPJ na Receita e primeira mensagem escrita por IA).

Funciona em Node 18+, Deno, Bun e navegadores. Sem dependências.

```bash
npm i @natuscorporate/sdk
```

## Chave grátis

500 créditos, sem cartão (≈ 60 empresas com site e CNPJ):

```js
import { Natus } from "@natuscorporate/sdk";

const { chave } = await Natus.signup("voce@empresa.com");
```

Guarde a chave: defina `NATUS_API_KEY` ou passe `apiKey` ao criar o cliente.

## Uso

```js
import { Natus } from "@natuscorporate/sdk";

const natus = new Natus({ apiKey: process.env.NATUS_API_KEY });

// tudo de uma vez: busca, lê o site, confirma o CNPJ e escreve a mensagem
const r = await natus.prospect("clínica odontológica em Niterói RJ", {
  limite: 5,
  mensagem: { oferta: "Captação de pacientes por WhatsApp" },
});

console.log(await natus.me());               // créditos e tabela de preços
console.log(await natus.cnpj("00.000.000/0001-91"));
```

## Métodos

| Método | O que faz |
|---|---|
| `me()` | Créditos restantes e preços |
| `search(query, opts)` | Busca empresas no Google Maps |
| `enrich({ site, cnpj })` | Lê o site e confirma o CNPJ |
| `cnpj(cnpj)` | Consulta um CNPJ na Receita |
| `message({ empresa, oferta, canal, tom })` | Escreve a primeira mensagem |
| `prospect(query, opts)` | Busca + enriquecimento + mensagem numa chamada |
| `optout(telefone)` | Marca um telefone como "não contatar" |
| `Natus.signup(email)` | Cria uma chave grátis |

Erros chegam como `NatusError`, com `status`, `codigo` e `detalhes`. Falhas não cobram crédito.

## Links

- Documentação e chave grátis: https://api.natuscorp.com
- Código: https://github.com/Natus-Corporation/natus-api
- Licença: MIT
