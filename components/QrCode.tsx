"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR Code gerado aqui mesmo (biblioteca `qrcode`), em SVG: nítido em qualquer tamanho do telão. */
export default function QrCode({ url, tamanho }: { url: string; tamanho: number }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    if (!url) return;
    QRCode.toString(url, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: "#3a0d15", light: "#0000" },
    })
      .then(setSvg)
      .catch(() => {});
  }, [url]);
  return (
    <div
      style={{ width: tamanho, height: tamanho }}
      className="[&>svg]:h-full [&>svg]:w-full"
      role="img"
      aria-label="QR Code para deixar seu presente para Jesus"
      // O SVG é gerado pela nossa própria biblioteca a partir da URL do site, não de texto de usuário.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
