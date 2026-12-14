// Gera o PNG do QR Code em alta resolução (para os slides).
//   npm run qr -- https://seu-app.vercel.app [saida.png]
// Fica em out/qr-presente-para-jesus.png (3000×3000, módulos vinho sobre creme, com margem de segurança).
import QRCode from "qrcode";
import { mkdirSync } from "node:fs";

const url = process.argv[2];
if (!url) {
  console.error("Uso: npm run qr -- https://seu-endereco.vercel.app [saida.png]");
  process.exit(1);
}
mkdirSync("out", { recursive: true });
const saida = process.argv[3] || "out/qr-presente-para-jesus.png";
await QRCode.toFile(saida, url, {
  width: 3000,
  margin: 4,
  errorCorrectionLevel: "M",
  color: { dark: "#3a0d15", light: "#f3e6cf" },
});
console.log(`QR Code de ${url} salvo em ${saida}`);
