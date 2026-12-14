// Apaga SÓ as mensagens de teste (as criadas por `npm run seed`). As reais ficam.
//   ADMIN_PIN=SEU_PIN npm run unseed
//   SITE_URL=https://seu-app.vercel.app ADMIN_PIN=SEU_PIN npm run unseed
const BASE = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const PIN = process.env.ADMIN_PIN;
if (!PIN) {
  console.error("Defina ADMIN_PIN. Ex.: ADMIN_PIN=SEU_PIN npm run unseed");
  process.exit(1);
}
const r = await fetch(`${BASE}/api/admin/limpar`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-admin-pin": PIN },
  body: JSON.stringify({ confirmar: "LIMPAR", apenasTestes: true }),
});
if (!r.ok) {
  console.error("Falha:", r.status, await r.text());
  process.exit(1);
}
console.log(`Apagadas ${(await r.json()).apagadas} mensagens de teste em ${BASE}.`);
