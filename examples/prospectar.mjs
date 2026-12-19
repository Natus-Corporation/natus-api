import { Natus } from "@natuscorporate/sdk";
const natus = new Natus();   // lê NATUS_API_KEY
const r = await natus.prospect("clínica odontológica em Niterói RJ", { limite: 5, mensagem: { oferta: "Captação de pacientes por WhatsApp", canal: "whatsapp" } });
for (const e of r.empresas) console.log(e.nome, "|", e.dados?.cnpj?.razao ?? "sem CNPJ", "|", e.mensagem ?? ("[sem mensagem: " + e.mensagem_erro + "]"));
console.log("créditos restantes:", r.creditos);
