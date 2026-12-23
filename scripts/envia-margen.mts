// Comprueba si la tarifa de envío de la tienda cubre lo que cobra Envia. SOLO CONSULTA: pide presupuestos reales
// (no genera etiquetas ni cobra). Úsalo cada vez que Envia cambie precios o cambies la tarifa (src/lib/shipping.ts).
// Ejecutar con: npm run envia:margen   (lee ENVIA_API_KEY, ENVIA_ENV, ENVIA_CARRIER y ENVIA_SERVICE de .env.local)
//
// Compara, en euros SIN IVA:
//   ingreso = envío cobrado al cliente / 1,04   (el transporte lleva el 4 % del aceite)
//   coste   = precio de Envia / 1,21            (Envia cobra 21 % de IVA, que la empresa se deduce)
import { getEnviaConfig, originAddress, provinceCode, rateShipment, type EnviaAddress } from "@/lib/envia";
import { formatEUR } from "@/lib/money";
import { getProduct } from "@/lib/products";
import { parcelWeightGrams, shippingCents } from "@/lib/shipping";
import { getShippingOrigin } from "@/lib/site";

const config = getEnviaConfig();
if (!config) {
  console.error("Faltan ENVIA_API_KEY, ENVIA_ENV, ENVIA_CARRIER o ENVIA_SERVICE en .env.local.");
  process.exit(1);
}
const PICUAL = "aove-picual-500ml";
const BAG = "aove-bag-in-box-2l";
for (const slug of [PICUAL, BAG]) if (!getProduct(slug)) throw new Error(`No existe el producto ${slug}; actualiza el script.`);
console.log(`Entorno: ${config.env} · ${config.carrier}/${config.service}\n`);

const origin: EnviaAddress = originAddress(getShippingOrigin());
const SKIP = new Set(["07", "35", "38", "51", "52"]); // fuera de la Península
const prefixes = Array.from({ length: 52 }, (_, i) => String(i + 1).padStart(2, "0")).filter((p) => !SKIP.has(p));

const carts = [
  { label: "1 botella", lines: [[PICUAL, 1]] },
  { label: "2 botellas", lines: [[PICUAL, 2]] },
  { label: "4 botellas", lines: [[PICUAL, 4]] },
  { label: "1 bag-in-box", lines: [[BAG, 1]] },
  { label: "1 bag + 2 botellas", lines: [[BAG, 1], [PICUAL, 2]] },
  { label: "6 botellas", lines: [[PICUAL, 6]] },
  { label: "2 bag-in-box", lines: [[BAG, 2]] },
] as const;

const net = (cents: number, rate: number) => cents / rate;
let worst = Infinity;
for (const cart of carts) {
  const products = cart.lines.map(([slug, qty]) => ({ p: getProduct(slug)!, qty }));
  const subtotal = products.reduce((n, l) => n + l.p.priceCents * l.qty, 0);
  const grams = products.reduce((n, l) => n + l.p.weightGrams * l.qty, 0);
  const parcel = parcelWeightGrams(grams);
  const results = await Promise.all(
    prefixes.map(async (prefix) => {
      const postalCode = `${prefix}001`;
      const destination: EnviaAddress = {
        name: "Prueba Destino", phone: "+34611111111", street: "Calle Mayor", number: "1",
        city: "Capital", state: provinceCode(postalCode)!, country: "ES", postalCode,
      };
      try {
        const [rate] = await rateShipment(config, { origin, destination, weightGrams: parcel, declaredValueCents: subtotal });
        const total = (rate as { totalPrice?: number } | undefined)?.totalPrice;
        if (typeof total !== "number") return { prefix, error: "sin tarifa" };
        const income = net(shippingCents(subtotal, grams, postalCode), 1.04);
        const cost = net(Math.round(total * 100), 1.21);
        return { prefix, margin: income - cost, income, cost };
      } catch (err) {
        return { prefix, error: err instanceof Error ? err.message.slice(0, 60) : String(err) };
      }
    }),
  );
  const ok = results.filter((r): r is { prefix: string; margin: number; income: number; cost: number } => "margin" in r);
  const bad = results.filter((r) => "error" in r);
  ok.sort((a, b) => a.margin - b.margin);
  const loss = ok.filter((r) => r.margin < 0);
  worst = Math.min(worst, ok[0]?.margin ?? worst);
  const avg = ok.reduce((n, r) => n + r.margin, 0) / (ok.length || 1);
  console.log(
    `${cart.label.padEnd(20)} paquete ${(parcel / 1000).toFixed(1)} kg · peor ${formatEUR(Math.round(ok[0]?.margin ?? 0))} (CP ${ok[0]?.prefix}) · medio ${formatEUR(Math.round(avg))}` +
      (loss.length ? `  ✗ PIERDE en ${loss.length} provincias: ${loss.map((r) => r.prefix).join(",")}` : "  ✓ sin pérdidas") +
      (bad.length ? `  (sin tarifa en ${bad.length}: ${bad.map((r) => r.prefix).join(",")})` : ""),
  );
}
console.log(worst >= 0 ? "\n✓ La tarifa cubre el coste de Envia en todos los casos probados." : "\n✗ Hay destinos donde la tarifa NO cubre el coste de Envia: revisa src/lib/shipping.ts.");
