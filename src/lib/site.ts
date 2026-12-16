// Datos del negocio usados en la web, los textos legales, los emails y las facturas.
// IMPORTANTE: reemplazá TODOS los valores entre corchetes por los datos reales.
// Mientras haya alguno sin completar, no se emitirán facturas (ver getIssuer).

export const SITE_NAME = "Aspasia Olive";

/**
 * Los textos legales de /aviso-legal, /privacidad, /cookies, /condiciones y /desistimiento son
 * BORRADORES orientativos. Mientras esto sea false, cada página muestra un aviso de borrador.
 * Ponelo en true SOLO cuando un asesor legal los haya revisado y adaptado a tu negocio.
 */
export const LEGAL_REVIEWED = false;

export const BUSINESS = {
  /** Razón social o nombre y apellidos del autónomo */
  legalName: "[RAZÓN SOCIAL]",
  /** NIF/CIF */
  taxId: "[NIF]",
  /** Domicilio fiscal completo */
  address: "[DOMICILIO FISCAL, CP, CIUDAD, PROVINCIA]",
  email: "[EMAIL DE CONTACTO]",
  phone: "[TELÉFONO]",
  /** Solo para sociedades: datos del Registro Mercantil. Dejá "" si sos autónomo. */
  registry: "",
  /** Dominio principal de la web (www y el .es redirigen aquí), sin https:// */
  domain: "aspasiaolive.com",
} as const;

/**
 * Dirección desde la que se recoge/entrega el paquete al transportista (la que sale como remitente en la etiqueta).
 * Mientras haya algún valor entre corchetes, el botón de generar etiqueta con Envia no funciona.
 */
export const SHIPPING_ORIGIN = {
  name: "Aspasia Olive",
  phone: "[TELÉFONO DE RECOGIDA]",
  street: "[CALLE DE RECOGIDA]",
  number: "[Nº]",
  city: "[CIUDAD]",
  /** 5 cifras: de aquí se deduce la provincia */
  postalCode: "[CÓDIGO POSTAL]",
} as const;

export type Issuer = { legalName: string; taxId: string; address: string };

const isPlaceholder = (v: string) => v.trim() === "" || v.includes("[");

/** Datos del emisor para facturas. Lanza si todavía hay datos sin completar. */
export function getIssuer(business: Pick<Issuer, "legalName" | "taxId" | "address"> = BUSINESS): Issuer {
  const { legalName, taxId, address } = business;
  if ([legalName, taxId, address].some(isPlaceholder)) {
    throw new Error("Datos fiscales sin completar en src/lib/site.ts: no se pueden emitir facturas");
  }
  return { legalName, taxId, address };
}

/** Dirección de origen para etiquetas. Lanza si todavía hay datos sin completar. */
export function getShippingOrigin(origin: Record<keyof typeof SHIPPING_ORIGIN, string> = SHIPPING_ORIGIN) {
  if (Object.values(origin).some(isPlaceholder)) {
    throw new Error("Dirección de recogida sin completar en SHIPPING_ORIGIN (src/lib/site.ts)");
  }
  return { ...origin };
}
