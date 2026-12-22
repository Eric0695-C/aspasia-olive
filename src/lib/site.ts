// Datos del negocio usados en la web, los textos legales, los emails y las facturas.
// Si falta algún dato fiscal (taxId, domicilio…) no se emiten facturas (ver getIssuer) y las páginas legales omiten el NIF.

export const SITE_NAME = "Aspasia Olive";

export const BUSINESS = {
  /** Razón social o nombre y apellidos del autónomo */
  legalName: "ASPASIA DE MILETO SL",
  /** NIF/CIF de ASPASIA DE MILETO SL (Tarjeta de Identificación Fiscal). Aparece en las páginas legales y en las facturas. */
  taxId: "B66188145",
  /** Domicilio fiscal completo */
  address: "Rambla Arquitecte Joan Bordas, 33, 17220 Sant Feliu de Guíxols (Girona)",
  email: "aspasia@aden.org",
  phone: "+34 607 25 23 52",
  /** Solo para sociedades: datos del Registro Mercantil. Dejá "" si sos autónomo. */
  registry: "",
  /** Dominio principal de la web (www y el .es redirigen aquí), sin https:// */
  domain: "aspasiaolive.com",
} as const;

/**
 * Dirección desde la que se recoge/entrega el paquete al transportista (la que sale como remitente en la etiqueta).
 * Si falta algún valor, no se puede generar la etiqueta con Envia.
 */
export const SHIPPING_ORIGIN = {
  name: "Aspasia Olive",
  phone: "+34 607 25 23 52",
  street: "Rambla Arquitecte Joan Bordas",
  number: "33",
  city: "Sant Feliu de Guíxols",
  /** 5 cifras: de aquí se deduce la provincia */
  postalCode: "17220",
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
