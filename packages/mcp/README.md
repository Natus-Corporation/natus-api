# @natuscorporate/mcp

Servidor **MCP** da Natus API. Dá ao Claude (e a outros clientes MCP) ferramentas de prospecção B2B para o Brasil: busca de empresas no Google Maps, leitura do site, consulta de CNPJ e primeira mensagem de contato.

## Instalação

1. Pegue uma chave grátis (500 créditos, sem cartão) em https://api.natuscorp.com
2. Adicione ao seu cliente MCP:

```json
{
  "mcpServers": {
    "natus": {
      "command": "npx",
      "args": ["-y", "@natuscorporate/mcp"],
      "env": { "NATUS_API_KEY": "nk_live_..." }
    }
  }
}
```

Requer Node 18+.

## Ferramentas

| Ferramenta | O que faz |
|---|---|
| `natus_saldo` | Créditos restantes e preços |
| `natus_buscar_empresas` | Busca empresas no Google Maps |
| `natus_enriquecer_empresa` | Lê o site e confirma o CNPJ |
| `natus_consultar_cnpj` | Consulta um CNPJ na Receita |
| `natus_escrever_mensagem` | Escreve a primeira mensagem |
| `natus_prospectar` | Faz tudo de uma vez (até 20 empresas) |
| `natus_nao_contatar` | Marca um telefone como "não contatar" |

Os créditos são da sua conta na Natus API. Falhas não cobram crédito.

## Links

- Documentação: https://api.natuscorp.com
- Código: https://github.com/Natus-Corporation/natus-api
- Licença: MIT
