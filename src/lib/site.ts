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
  /** Dominio principal de la web (el .com redirige aquí), sin https:// */
  domain: "aspasiaolive.es",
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
