// Catálogo. Los precios van en CÉNTIMOS de euro e INCLUYEN IVA
// (en España el precio al consumidor se muestra con IVA).
// El stock real y los pedidos viven en la base de datos (src/lib/db). Aquí solo el catálogo.
// TODO: reemplazar estos 2 productos de ejemplo por los reales del cliente (nombre, origen, cosecha, precio y peso).

import type { Locale } from "@/lib/i18n/config";

type Localized = Record<Locale, string>;

/** Foto de producto servida desde /public. La primera de la lista es la principal. */
export type ProductImage = {
  src: string; // ruta bajo /public, ej. "/products/aspasia-olivos.jpg"
  width: number;
  height: number;
  alt: Localized;
};

export type LocalizedProductImage = Omit<ProductImage, "alt"> & { alt: string };

export type Product = {
  slug: string; // igual en todos los idiomas
  images: ProductImage[]; // vacío = aún sin fotos (la web muestra una botella ilustrada)
  name: Localized;
  variety: string; // nombre propio de la variedad (Picual, Arbequina...)
  origin: Localized;
  harvest: Localized;
  format: string; // ej. "500 ml"
  description: Localized;
  priceCents: number; // IVA incluido
  weightGrams: number; // para tarifas de envío por peso
  initialStock: number; // stock inicial para el seed; el stock real vive en la base de datos
  /** Producto que se puede comprar con su enlace directo pero no sale en la portada ni en el sitemap (pruebas de pago). */
  hidden?: boolean;
};

/** Producto ya traducido a un idioma: es lo que reciben las páginas y los componentes. */
export type LocalizedProduct = {
  slug: string;
  images: LocalizedProductImage[];
  name: string;
  variety: string;
  origin: string;
  harvest: string;
  format: string;
  description: string;
  priceCents: number;
  weightGrams: number;
};

const ASPASIA_FOTOS: ProductImage[] = [
  {
    src: "/products/aspasia-olivos.jpg",
    width: 1204,
    height: 1599,
    alt: {
      es: "Botella de aceite de oliva virgen extra Aspasia de 500 ml entre ramas de olivo con aceitunas",
      ca: "Ampolla d'oli d'oliva verge extra Aspasia de 500 ml entre branques d'olivera amb olives",
    },
  },
  {
    // Foto del hero de la portada (el orden importa: la portada usa la 1.ª, la 2.ª y la 4.ª).
    src: "/products/aspasia-olivas.jpg",
    width: 960,
    height: 1200,
    alt: {
      es: "Botella de aceite de oliva virgen extra Aspasia de 500 ml entre una rama de olivo con aceitunas negras y hierba en el olivar",
      ca: "Ampolla d'oli d'oliva verge extra Aspasia de 500 ml entre una branca d'olivera amb olives negres i herba a l'oliverar",
    },
  },
  {
    src: "/products/aspasia-campo.jpg",
    width: 1204,
    height: 1599,
    alt: {
      es: "Botella de aceite de oliva virgen extra Aspasia de 500 ml con un olivar al fondo",
      ca: "Ampolla d'oli d'oliva verge extra Aspasia de 500 ml amb un oliverar al fons",
    },
  },
  {
    src: "/products/aspasia-jardin.jpg",
    width: 1204,
    height: 1599,
    alt: {
      es: "Botella de aceite de oliva virgen extra Aspasia de 500 ml sobre una piedra en un jardín, con la etiqueta en primer plano",
      ca: "Ampolla d'oli d'oliva verge extra Aspasia de 500 ml sobre una pedra en un jardí, amb l'etiqueta en primer pla",
    },
  },
];

// TODO: estas imágenes parecen renders/ilustraciones (caja bag-in-box "Mas Rigau" de 2 L), no fotos del envase real,
// y el nombre y el formato no coinciden con los datos de ejemplo de este producto (Arbequina, 500 ml).
// Antes de publicar: usar fotos reales y poner el nombre, formato, precio y peso correctos.
const MAS_RIGAU_FOTOS: ProductImage[] = [
  {
    src: "/products/mas-rigau-olivos.jpg",
    width: 1312,
    height: 1199,
    alt: {
      es: "Caja de aceite de oliva virgen extra Mas Rigau de 2 litros con grifo, entre olivos y un cuenco de aceitunas",
      ca: "Caixa d'oli d'oliva verge extra Mas Rigau de 2 litres amb aixeta, entre oliveres i un bol d'olives",
    },
  },
  {
    src: "/products/mas-rigau-caja.jpg",
    width: 1312,
    height: 1199,
    alt: {
      es: "Caja Mas Rigau de aceite de oliva virgen extra sobre una mesa de madera, con una botella de aceite al fondo",
      ca: "Caixa Mas Rigau d'oli d'oliva verge extra sobre una taula de fusta, amb una ampolla d'oli al fons",
    },
  },
  {
    src: "/products/mas-rigau-lateral.jpg",
    width: 1024,
    height: 1536,
    alt: {
      es: "Lateral de la caja Mas Rigau con el dibujo de una rama de olivo y el grifo dosificador",
      ca: "Lateral de la caixa Mas Rigau amb el dibuix d'una branca d'olivera i l'aixeta dosificadora",
    },
  },
];

// Datos comunes a los dos formatos.
const ORIGEN = { es: "Sant Feliu de Guíxols (Baix Empordà)", ca: "Sant Feliu de Guíxols (Baix Empordà)" };
const COSECHA = { es: "Noviembre 2026", ca: "Novembre 2026" };

export const products: Product[] = [
  {
    slug: "aove-picual-500ml",
    // Las fotos son de la botella real "Aspasia" (etiqueta en catalán, elaborada en Sant Feliu de Guíxols, Girona).
    images: ASPASIA_FOTOS,
    name: {
      es: "Aceite de oliva virgen extra Aspasia",
      ca: "Oli d'oliva verge extra Aspasia",
    },
    variety: "Manzanilla, Gordal, Picual",
    origin: ORIGEN,
    harvest: COSECHA,
    format: "500 ml",
    description: {
      es: "Aceite de oliva virgen extra de primera presión en frío, de aceitunas Manzanilla, Gordal y Picual de nuestra finca en Sant Feliu de Guíxols.",
      ca: "Oli d'oliva verge extra de primera premsada en fred, d'olives Manzanilla, Gordal i Picual de la nostra finca a Sant Feliu de Guíxols.",
    },
    priceCents: 1200,
    weightGrams: 1000,
    initialStock: 120,
  },
  {
    slug: "aove-bag-in-box-2l",
    images: MAS_RIGAU_FOTOS,
    name: {
      es: "Aceite de oliva virgen extra Aspasia en bag in box",
      ca: "Oli d'oliva verge extra Aspasia en bag in box",
    },
    variety: "Manzanilla, Gordal, Picual",
    origin: ORIGEN,
    harvest: COSECHA,
    format: "Bag in box 2 L",
    description: {
      es: "El mismo aceite de oliva virgen extra de primera presión en frío, de aceitunas Manzanilla, Gordal y Picual de nuestra finca, en caja bag in box de 2 litros con grifo dosificador.",
      ca: "El mateix oli d'oliva verge extra de primera premsada en fred, d'olives Manzanilla, Gordal i Picual de la nostra finca, en caixa bag in box de 2 litres amb aixeta dosificadora.",
    },
    priceCents: 3600,
    weightGrams: 2500, // 2 L ≈ 1,85 kg de aceite + caja y bolsa (estimado; pesar el envase real)
    initialStock: 120,
  },
  // PRODUCTO DE PRUEBA (oculto): sirve para probar el pago real de punta a punta con un importe mínimo.
  // Enlace directo: /es/producto/prueba-pago. BORRAR este bloque (y el stock) cuando termine la prueba.
  {
    slug: "prueba-pago",
    images: [],
    name: { es: "Producto de prueba (no comprar)", ca: "Producte de prova (no comprar)" },
    variety: "—",
    origin: ORIGEN,
    harvest: COSECHA,
    format: "Prueba",
    description: {
      es: "Producto interno para probar el pago. No se envía.",
      ca: "Producte intern per provar el pagament. No s'envia.",
    },
    priceCents: 100,
    weightGrams: 100,
    initialStock: 3,
    hidden: true,
  },
];

/** Productos que se muestran en la portada y en el sitemap (sin los ocultos de prueba). */
export const listedProducts = products.filter((p) => !p.hidden);

export function localizeProduct(p: Product, lang: Locale): LocalizedProduct {
  return {
    slug: p.slug,
    images: p.images.map((img) => ({ ...img, alt: img.alt[lang] })),
    name: p.name[lang],
    variety: p.variety,
    origin: p.origin[lang],
    harvest: p.harvest[lang],
    format: p.format,
    description: p.description[lang],
    priceCents: p.priceCents,
    weightGrams: p.weightGrams,
  };
}

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}
