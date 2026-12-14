import { useId } from "react";

/** Estrela de oito pontas (ícone do Especial VIDA): 4 pontas longas em cruz + 4 diagonais. */
export default function Estrela8({ size = 48, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  const pts: string[] = [];
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8 - Math.PI / 2;
    const r = k % 2 === 1 ? 9 : k % 4 === 0 ? 46 : 31;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`);
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e2ac" />
          <stop offset="0.5" stopColor="#dfbc7c" />
          <stop offset="1" stopColor="#a7823e" />
        </linearGradient>
      </defs>
      <polygon points={pts.join(" ")} fill={`url(#${id})`} />
      <circle cx="50" cy="50" r="4" fill="#3a0d15" opacity="0.35" />
    </svg>
  );
}
