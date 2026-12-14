import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Cinzel, Cormorant_Garamond, Nunito } from "next/font/google";
import "./globals.css";

// Cinzel: caixa alta de alto contraste, a mais próxima do "VIDA" da arte.
const cinzel = Cinzel({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-cinzel", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
// Nunito e Bebas Neue: tipografia de apoio do manual da Doca.
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--font-nunito", display: "swap" });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-bebas", display: "swap" });

export const metadata: Metadata = {
  title: "Presente para Jesus · Especial de Natal VIDA",
  description: "Deixe sua mensagem para Jesus. Ela vai aparecer no telão do Especial de Natal VIDA, na Doca Church.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3a0d15",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${cinzel.variable} ${cormorant.variable} ${nunito.variable} ${bebas.variable}`}>
      <body>{children}</body>
    </html>
  );
}
