// Fotos del olivar del cliente (no son de producto). Los originales pesados están en /_originales (fuera de git).
// Los textos alternativos viven en el diccionario de cada idioma (src/lib/i18n).

export type Media = { src: string; width: number; height: number };

export const media = {
  // Recorte 4:5 de la foto de la botella con ella centrada (la foto original la tiene a la izquierda).
  heroBotella: { src: "/products/aspasia-hero.jpg", width: 1280, height: 1599 },
  hero: { src: "/images/hero-hojas.jpg", width: 2000, height: 1502 },
  banner: { src: "/images/banner.jpg", width: 2000, height: 1502 },
  rama: { src: "/images/rama.jpg", width: 1600, height: 1201 },
  olivo: { src: "/images/olivo.jpg", width: 1200, height: 1500 },
} satisfies Record<string, Media>;

/** Galería "Nuestro olivar". La primera es la grande. */
export const gallery = [
  { key: "hileras", src: "/images/g-hileras.jpg", width: 1600, height: 1201 },
  { key: "olivos", src: "/images/g-olivos.jpg", width: 1200, height: 901 },
  { key: "roca", src: "/images/g-roca.jpg", width: 1200, height: 901 },
  { key: "rama", src: "/images/g-rama.jpg", width: 1000, height: 751 },
  { key: "joven", src: "/images/g-joven.jpg", width: 1000, height: 751 },
] as const satisfies readonly (Media & { key: string })[];
