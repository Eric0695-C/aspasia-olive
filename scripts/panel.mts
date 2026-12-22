// Mini panel LOCAL de pedidos y stock. Ejecutar con: npm run panel   (abre http://127.0.0.1:4100)
// Usa la base de datos de DATABASE_URL (.env.local): si es la de producción, son pedidos reales.
// Solo escucha en 127.0.0.1 (nadie más puede entrar) y no está publicado en la web.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { getDb } from "@/lib/db";
import type { Database } from "@/lib/db/orders";
import { handlePanel } from "@/lib/panel";

const port = Number(process.env.PANEL_PORT || 4100);
const ctx = {
  db: getDb() as unknown as Database,
  csrf: randomBytes(24).toString("hex"),
  hosts: [`127.0.0.1:${port}`, `localhost:${port}`],
};

const server = createServer(async (req, res) => {
  try {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += (chunk as Buffer).length;
      if (size > 100_000) {
        res.writeHead(413).end("Demasiado grande");
        return;
      }
      chunks.push(chunk as Buffer);
    }
    const hasBody = req.method !== "GET" && req.method !== "HEAD";
    const request = new Request(`http://${req.headers.host ?? "invalid"}${req.url}`, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: hasBody ? Buffer.concat(chunks) : undefined,
    });
    const response = await handlePanel(request, ctx);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error(err);
    res.writeHead(500).end("Error interno");
  }
});

server.on("error", (err: NodeJS.ErrnoException) => {
  console.error(err.code === "EADDRINUSE" ? `El puerto ${port} está ocupado (¿ya tienes el panel abierto?). Usa PANEL_PORT=otro.` : err);
  process.exit(1);
});
server.listen(port, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log(`Panel en ${url}   (Ctrl+C para cerrarlo)`);
  if (process.platform === "win32" && !process.argv.includes("--no-abrir")) {
    spawn("cmd", ["/c", "start", "", url], { stdio: "ignore", detached: true }).unref();
  }
});
