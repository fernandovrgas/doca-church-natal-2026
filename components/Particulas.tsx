/** Poeira de luz: partículas douradas pequenas subindo bem devagar. Posições fixas (sem aleatório
 *  em tempo de execução) para o servidor e o navegador gerarem exatamente o mesmo HTML. */
const N = 34;

function pseudo(i: number, k: number): number {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export default function Particulas({ largura = 1920 }: { largura?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: N }, (_, i) => {
        const tam = 3 + pseudo(i, 1) * 5;
        return (
          <span
            key={i}
            className="poeira"
            style={
              {
                left: `${pseudo(i, 2) * largura}px`,
                width: tam,
                height: tam,
                "--t": `${26 + pseudo(i, 3) * 26}s`,
                "--d": `${-pseudo(i, 4) * 40}s`, // atraso negativo: já começam espalhadas pela tela
                "--o": 0.18 + pseudo(i, 5) * 0.32,
                "--dx": `${(pseudo(i, 6) - 0.5) * 120}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
