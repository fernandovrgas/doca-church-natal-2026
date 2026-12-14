// Cria 30 mensagens de teste e aprova todas, aos poucos, para você ver o telão funcionando ao vivo.
//
// Uso (com o app rodando):
//   ADMIN_PIN=SEU_PIN npm run seed                          → contra http://localhost:3000
//   SITE_URL=https://seu-app.vercel.app ADMIN_PIN=SEU_PIN npm run seed
// Opções:
//   --intervalo=1500   milissegundos entre uma aprovação e outra (padrão 1500; 0 = tudo de uma vez)
//   --pendentes=5      deixa as 5 últimas na fila de aprovação (para testar o painel)
// As mensagens ficam marcadas como "teste". Para apagar só elas: npm run unseed
const BASE = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const PIN = process.env.ADMIN_PIN;
if (!PIN) {
  console.error("Defina ADMIN_PIN. Ex.: ADMIN_PIN=SEU_PIN npm run seed");
  process.exit(1);
}
const arg = (nome, padrao) => {
  const a = process.argv.find((x) => x.startsWith(`--${nome}=`));
  return a ? Number(a.split("=")[1]) : padrao;
};
const intervalo = arg("intervalo", 1500);
const pendentes = arg("pendentes", 0);

const mensagens = [
  ["Jesus, eu quero te dizer que sou grata por cada manhã que Tu me deste este ano.", "Marta"],
  ["Obrigado por ter me segurado quando eu achei que não ia aguentar.", "Rafael"],
  ["Senhor, cuida da minha família e acende em casa a luz do Natal.", "Lúcia"],
  ["Eu te entrego o meu medo do ano que vem. Fica comigo.", ""],
  ["Pai, obrigado pela vida da minha filha. Ela é o meu maior presente.", "Anderson"],
  ["Jesus, eu estava longe e Tu me esperaste. Obrigada por não desistir de mim.", "Carol"],
  ["Que o meu coração tenha lugar para Ti, como a manjedoura teve.", "Pedro H."],
  ["Obrigado porque Tu vieste morar entre nós.", "Dona Neusa"],
  ["Eu quero te dizer que confio em Ti, mesmo sem entender tudo.", ""],
  ["Senhor, hoje eu só quero agradecer. Foi um ano difícil e Tu foste fiel.", "Joana"],
  ["Jesus, cura o meu pai. Eu sei que Tu ouves.", "Mateus"],
  ["Feliz aniversário, Jesus. Obrigado pelo maior presente de todos.", "Bia"],
  ["Tu és a luz que o meu mundo precisava. Obrigada por brilhar na minha escuridão.", "Fernanda"],
  ["Eu te amo, Jesus. Simples assim.", "Davi"],
  ["Obrigado pela igreja que Tu me deste. Aqui eu me sinto em casa.", "Sérgio"],
  ["Senhor, que a paz que só Tu dás visite cada casa de Passo Fundo neste Natal.", ""],
  ["Jesus, eu perdi alguém este ano. Segura a minha saudade nas Tuas mãos.", "Helena"],
  ["Obrigada por me ensinar a recomeçar.", "Patrícia"],
  ["Eu quero ser mais parecido com Tu. Começa em mim.", "Lucas"],
  ["Obrigado, Jesus, pelo emprego novo. Tu sabes o quanto eu orei por isso.", "Gustavo"],
  ["Pai, que a minha vida seja um presente para quem está ao meu redor.", "Isabela"],
  ["A Tua graça me alcançou onde eu estava. Obrigado.", "Tiago"],
  ["Senhor, eu declaro que este Natal é de esperança e não de medo.", "Rosa"],
  ["Jesus, eu vim pela primeira vez hoje. Se Tu estás aqui, fala comigo.", "Visitante"],
  ["Obrigada por transformar a minha dor em testemunho.", "Elisa"],
  ["Tu és o motivo de tudo. Obrigado por nascer para mim.", "Marcos"],
  ["Cuida de quem está sozinho hoje. E de mim também.", ""],
  ["Eu te entrego o meu casamento. Restaura o que só Tu consegues restaurar.", "Vanessa"],
  ["Obrigado pela Tua fidelidade que se renova a cada manhã.", "Ricardo"],
  ["Jesus, em Ti há vida. Eu quero viver a vida que vem de Ti.", "Amanda"],
];

const cab = { "content-type": "application/json", "x-admin-pin": PIN };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

console.log(`Criando ${mensagens.length} mensagens de teste em ${BASE} ...`);
const ids = [];
for (const [texto, nome] of mensagens) {
  const r = await fetch(`${BASE}/api/mensagens`, { method: "POST", headers: cab, body: JSON.stringify({ texto, nome, teste: true }) });
  if (!r.ok) {
    console.error("Falha ao criar:", r.status, await r.text());
    process.exit(1);
  }
}
// Descobre os ids das mensagens de teste (mais antigas primeiro).
const lista = await (await fetch(`${BASE}/api/admin/mensagens`, { headers: cab })).json();
const testes = lista.mensagens.filter((m) => m.teste && m.status === "pendente").sort((a, b) => a.criadoEm - b.criadoEm);
const aprovar = testes.slice(0, Math.max(0, testes.length - pendentes));
console.log(`Aprovando ${aprovar.length} (intervalo ${intervalo} ms); ${testes.length - aprovar.length} ficam na fila.`);
for (const m of aprovar) {
  const r = await fetch(`${BASE}/api/mensagens/${m.id}`, { method: "PATCH", headers: cab, body: JSON.stringify({ status: "aprovada" }) });
  if (!r.ok) console.error("Falha ao aprovar", m.id, r.status);
  if (intervalo) await dormir(intervalo);
}
console.log("Pronto. Para apagar só as de teste: npm run unseed");
void ids;
