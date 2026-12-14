// Botella ilustrada en SVG. Sirve de imagen provisional hasta tener fotos reales del producto.
// Cuando haya fotos, sustituir su uso en la home por <Image> y borrar este componente.

const TONES: Record<string, { glass: string; oil: string }> = {
  picual: { glass: "#3d4817", oil: "#6b7d24" },
  arbequina: { glass: "#7a5c12", oil: "#d9b44a" },
};
const FALLBACK = TONES.picual;

export function OliveBottle({ tone, label, className }: { tone: string; label: string; className?: string }) {
  const c = TONES[tone.toLowerCase()] ?? FALLBACK;
  return (
    <svg viewBox="0 0 120 240" role="img" aria-label={label} className={className}>
      <ellipse cx="60" cy="228" rx="36" ry="6" fill="#000" opacity=".12" />
      {/* tapón */}
      <rect x="50" y="6" width="20" height="20" rx="3" fill="#2b2b22" />
      {/* cuello y cuerpo */}
      <path
        d="M51 26h18v40c0 10 22 20 22 46v104a10 10 0 0 1-10 10H39a10 10 0 0 1-10-10V112c0-26 22-36 22-46z"
        fill={c.glass}
      />
      {/* aceite: brillo interior */}
      <path
        d="M54 30h12v36c0 12 20 22 20 46v100a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6V112c0-24 20-34 20-46z"
        fill={c.oil}
        opacity=".55"
      />
      {/* etiqueta */}
      <rect x="38" y="128" width="44" height="66" rx="3" fill="#fbfaf5" />
      <circle cx="60" cy="150" r="8" fill={c.glass} opacity=".9" />
      <rect x="44" y="166" width="32" height="3" rx="1.5" fill={c.glass} opacity=".7" />
      <rect x="48" y="173" width="24" height="3" rx="1.5" fill={c.glass} opacity=".4" />
      <rect x="50" y="180" width="20" height="3" rx="1.5" fill={c.glass} opacity=".4" />
      {/* reflejo */}
      <path d="M40 118v90" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".18" />
    </svg>
  );
}
