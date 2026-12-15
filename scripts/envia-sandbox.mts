// Comprueba tu cuenta de Envia (entorno de PRUEBAS): lista los transportistas y servicios disponibles para envíos
// nacionales desde España, pide un presupuesto de ejemplo con cada uno y verifica los códigos de provincia.
// No genera etiquetas ni cobra nada. Úsalo para saber qué poner en ENVIA_CARRIER y ENVIA_SERVICE.
// Ejecutar con: npm run envia:probar   (lee ENVIA_API_KEY de .env.local)
import {
  buildEnviaConfig,
  listCarriers,
  PROVINCE_CODES,
  rateShipment,
  type EnviaAddress,
} from "@/lib/envia";

const token = process.env.ENVIA_API_KEY?.trim();
if (!token) {
  console.error("Falta ENVIA_API_KEY en .env.local (crea una cuenta de pruebas en https://accounts-sandbox.envia.com/signup).");
  process.exit(1);
}
if ((process.env.ENVIA_ENV?.trim() || "test") !== "test") {
  console.error('Por seguridad este script solo funciona con ENVIA_ENV="test".');
  process.exit(1);
}
const config = buildEnviaConfig({ token, env: "test", carrier: "", service: "" });

/** El formato de `services` no está documentado: se acepta una lista de textos o de objetos con service/name/code. */
function firstServiceCode(services: unknown): string {
  const first = Array.isArray(services) ? services[0] : undefined;
  if (typeof first === "string") return first;
  if (first && typeof first === "object") {
    const o = first as Record<string, unknown>;
    return String(o.service ?? o.name ?? o.code ?? "");
  }
  return "";
}

// 1) Transportistas habilitados en tu cuenta para España -> España.
const carriers = await listCarriers(config);
console.log(`Transportistas disponibles (ES → ES): ${carriers.length}`);
for (const c of carriers) console.log(`  - ${c.name}: ${JSON.stringify(c.services)}`);

// 2) Presupuesto de ejemplo Madrid -> Barcelona con cada transportista (direcciones de ejemplo, no reales).
const origin: EnviaAddress = { name: "Prueba Origen", phone: "+34600000000", street: "Calle de Alcalá", number: "1", city: "Madrid", state: "M", country: "ES", postalCode: "28014" };
const destination: EnviaAddress = { name: "Prueba Destino", phone: "+34611111111", street: "Carrer de Mallorca", number: "1", city: "Barcelona", state: "B", country: "ES", postalCode: "08014" };
for (const c of carriers) {
  if (!c.name) continue;
  const firstService = firstServiceCode(c.services);
  try {
    const rates = await rateShipment(
      { ...config, carrier: c.name, service: firstService },
      { origin, destination, weightGrams: 1000, declaredValueCents: 1190 },
    );
    console.log(`  presupuesto ${c.name}: ${JSON.stringify(rates).slice(0, 300)}`);
  } catch (err) {
    console.log(`  presupuesto ${c.name}: ✗ ${err instanceof Error ? err.message : err}`);
  }
}

// 3) ¿Nuestros códigos de provincia existen en el catálogo de Envia?
try {
  const res = await fetch(`${config.queriesApi}/state?country_code=ES`, { headers: { authorization: `Bearer ${token}` } });
  const text = await res.text();
  const missing = PROVINCE_CODES.filter((code) => !text.includes(`"${code}"`));
  console.log(missing.length === 0 ? "✓ Todos los códigos de provincia existen en el catálogo de Envia." : `✗ Códigos que no aparecen en el catálogo: ${missing.join(", ")}`);
} catch (err) {
  console.log(`No se pudo leer el catálogo de provincias: ${err instanceof Error ? err.message : err}`);
}
