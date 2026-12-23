// Los textos legales son datos (no JSX) para poder tenerlos en varios idiomas con la misma estructura.
// Sintaxis dentro de los textos:
//   {{variable}}        -> datos del negocio (ver LegalPage: legalName, taxId, address, email, phone, registry, domain, siteName, shippingBase, shippingFar, shippingStep; y taxIdParen / taxIdComma, que valen "" mientras no haya NIF)
//   **negrita**
//   `código`
//   [texto](/ruta)      -> enlace interno; se le antepone el idioma (/es o /ca)

export type LegalBlock =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "form"; lines: string[]; note?: string }; // recuadro con el formulario de desistimiento

export type LegalDoc = { title: string; blocks: LegalBlock[] };

export const legalDocKeys = ["aviso", "privacidad", "cookies", "condiciones", "desistimiento"] as const;
export type LegalDocKey = (typeof legalDocKeys)[number];
export type LegalSet = Record<LegalDocKey, LegalDoc>;
