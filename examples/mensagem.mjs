import { Natus } from "@natuscorporate/sdk";
const natus = new Natus();   // lê NATUS_API_KEY e NATUS_API_URL
try {
  const r = await natus.message({ empresa: { nome: "Clínica Sorriso", segmento: "odontologia", cidade: "Niterói" }, oferta: "Captação de pacientes por WhatsApp", canal: "whatsapp" });
  console.log(r.mensagem); console.log("créditos restantes:", r.creditos);
} catch (e) { console.log("ERRO:", e.message); }
