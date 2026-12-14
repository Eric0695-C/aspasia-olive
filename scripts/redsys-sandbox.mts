// Comprueba contra el entorno de PRUEBAS de Redsys que nuestra firma y nuestros parámetros son aceptados.
// No crea pedidos ni toca la base de datos. Úsalo cuando el banco entregue las claves reales del TPV de pruebas.
// Ejecutar con: npm run redsys:probar   (lee REDSYS_* de .env.local)
import { buildPaymentForm, getRedsysConfig } from "@/lib/redsys";

const config = getRedsysConfig();
if (config.env !== "test") {
  console.error('Por seguridad este script solo funciona con REDSYS_ENV="test".');
  process.exit(1);
}

const orderNumber = Number(String(Date.now()).slice(-8)); // número de operación distinto en cada prueba
const form = buildPaymentForm(
  { orderNumber, amountCents: 1190, lang: "es", description: "Prueba de integración", siteUrl: "https://example.com" },
  config,
);

const res = await fetch(form.url, {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams(form.fields),
  redirect: "manual",
});
const html = await res.text();
const errors = [...new Set(html.match(/SIS\d{4}/g) ?? [])];
const title = html.match(/<title>([^<]*)/i)?.[1]?.trim();

console.log(`Comercio ${config.merchantCode}, terminal ${config.terminal}, operación ${orderNumber}`);
console.log(`HTTP ${res.status} · "${title ?? "sin título"}"`);
if (res.status === 200 && errors.length === 0) {
  console.log("✓ Redsys aceptó la petición firmada (se muestra su pantalla de pago).");
} else {
  console.error(`✗ Redsys la rechazó. Códigos: ${errors.join(", ") || "ninguno visible"} (SIS0042 = firma incorrecta, SIS0009/0026 = comercio o terminal).`);
  process.exit(1);
}
