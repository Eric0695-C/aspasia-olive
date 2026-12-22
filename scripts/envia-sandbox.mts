// Consulta tu cuenta de Envia (pruebas o producción): lista los transportistas y servicios disponibles para envíos
// nacionales desde España y pide presupuestos con cada uno. SOLO CONSULTA: no genera etiquetas ni cobra nada
// (usa únicamente /available-carrier y /ship/rate). Úsalo para decidir qué poner en ENVIA_CARRIER y ENVIA_SERVICE.
// Ejecutar con: npm run envia:probar   (lee ENVIA_API_KEY y ENVIA_ENV de .env.local)
//   npm run envia:probar -- correosExpress cttExpress   -> solo esos transportistas
import {
  buildEnviaConfig,
  listCarriers,
  PROVINCE_CODES,
  originAddress,
  rateShipment,
  type EnviaAddress,
} from "@/lib/envia";
import { getShippingOrigin } from "@/lib/site";

const token = process.env.ENVIA_API_KEY?.trim();
if (!token) {
  console.error("Falta ENVIA_API_KEY en .env.local.");
  process.exit(1);
}
const envName = process.env.ENVIA_ENV?.trim() || "test";
if (envName !== "test" && envName !== "live") {
  console.error('ENVIA_ENV debe ser "test" o "live".');
  process.exit(1);
}
const config = buildEnviaConfig({ token, env: envName, carrier: "", service: "" });
const only = process.argv.slice(2).map((s) => s.toLowerCase());
console.log(`Entorno: ${envName}${envName === "live" ? " (datos reales; este script no genera etiquetas)" : ""}\n`);

/** El formato de `services` no está documentado: se acepta una lista de textos o de objetos con service/name/code. */
function serviceCodes(services: unknown): string[] {
  if (!Array.isArray(services)) return [];
  return services
    .map((s) => {
      if (typeof s === "string") return s;
      if (s && typeof s === "object") {
        const o = s as Record<string, unknown>;
        return String(o.service ?? o.name ?? o.code ?? "");
      }
      return "";
    })
    .filter(Boolean);
}

// 1) Transportistas habilitados en tu cuenta para España -> España.
const carriers = (await listCarriers(config)).filter((c) => c.name && (only.length === 0 || only.includes(c.name.toLowerCase())));
console.log(`Transportistas disponibles (ES → ES): ${carriers.length}`);
for (const c of carriers) console.log(`  - ${c.name}: ${JSON.stringify(c.services)}`);

// 2) Presupuestos desde TU dirección de origen a destinos de ejemplo (no son pedidos reales).
const origin: EnviaAddress = originAddress(getShippingOrigin());
const dest = (city: string, postalCode: string, state: string): EnviaAddress => ({
  name: "Prueba Destino", phone: "+34611111111", street: "Calle Mayor", number: "1", city, state, country: "ES", postalCode,
});
const destinations = [
  dest("Barcelona", "08014", "B"),
  dest("Madrid", "28014", "M"),
  dest("Sevilla", "41001", "SE"),
  dest("Palma", "07001", "PM"),
  dest("Las Palmas de Gran Canaria", "35001", "GC"),
];
const parcels = [
  { label: "1 botella (≈1,5 kg)", weightGrams: 1500, declaredValueCents: 1200 },
  { label: "bag-in-box 2 L (≈2,5 kg)", weightGrams: 2500, declaredValueCents: 3600 },
];

function price(rate: Record<string, unknown>): string {
  const total = rate.totalPrice;
  const eta = rate.deliveryEstimate ?? rate.deliveryDate ?? "";
  return `${typeof total === "number" ? total.toFixed(2) + " €" : "?"}${eta ? ` (${eta})` : ""}`;
}

for (const parcel of parcels) {
  console.log(`\n== ${parcel.label} desde ${origin.city} ==`);
  for (const c of carriers) {
    for (const service of serviceCodes(c.services)) {
      const cells: string[] = [];
      for (const d of destinations) {
        try {
          const rates = await rateShipment(
            { ...config, carrier: c.name!, service },
            { origin, destination: d, weightGrams: parcel.weightGrams, declaredValueCents: parcel.declaredValueCents },
          );
          cells.push(`${d.city}: ${rates[0] ? price(rates[0]) : "sin tarifa"}`);
        } catch (err) {
          cells.push(`${d.city}: ✗ ${err instanceof Error ? err.message.replace(/^Envia: /, "").slice(0, 60) : err}`);
        }
      }
      console.log(`  ${c.name}/${service}\n    ${cells.join("\n    ")}`);
    }
  }
}

// 3) ¿Nuestros códigos de provincia existen en el catálogo de Envia?
try {
  const res = await fetch(`${config.queriesApi}/state?country_code=ES`, { headers: { authorization: `Bearer ${token}` } });
  const text = await res.text();
  const missing = PROVINCE_CODES.filter((code) => !text.includes(`"${code}"`));
  console.log(missing.length === 0 ? "\n✓ Todos los códigos de provincia existen en el catálogo de Envia." : `\n✗ Códigos que no aparecen en el catálogo: ${missing.join(", ")}`);
} catch (err) {
  console.log(`\nNo se pudo leer el catálogo de provincias: ${err instanceof Error ? err.message : err}`);
}
