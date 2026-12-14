import type { Metadata } from "next";

export const metadata: Metadata = { title: "Telão · Especial de Natal VIDA", robots: { index: false, follow: false } };

export default function TelaoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
