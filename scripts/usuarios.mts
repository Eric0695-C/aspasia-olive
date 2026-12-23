// Gestión de accesos al panel de administración desde la línea de comandos (para crear el primer propietario
// o recuperar el acceso si nadie puede entrar). Actúa sobre la base de datos de .env.local.
//
//   npm run usuarios                                  lista las personas
//   npm run usuarios crear ana "Ana López"            crea un operador (pedidos, envíos y stock)
//   npm run usuarios crear-propietario eric "Eric C."  crea un propietario (además gestiona personas)
//   npm run usuarios promover ana                     convierte a un operador existente en propietario
//   (OJO: npm se queda con las opciones --algo; por eso el rol va como comando y no como opción)
//   npm run usuarios reset ana                        contraseña temporal nueva (cierra sus sesiones)
//   npm run usuarios desactivar ana | activar ana
//
// La contraseña temporal se muestra UNA vez; en su primer acceso la persona debe elegir la suya.
import { createStaffUser, findStaffByUsername, listStaffUsers, logActivity, resetPassword, setUserActive } from "@/lib/admin/auth";
import { getDb } from "@/lib/db";
import { staffUsers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const db = getDb();
const [command = "lista", ...rest] = process.argv.slice(2);
const flags = rest.filter((a) => a.startsWith("--"));
const args = rest.filter((a) => !a.startsWith("--"));

function show(username: string, name: string, password: string) {
  console.log(`\nAcceso para ${name}:\n  Usuario:             ${username}\n  Contraseña temporal: ${password}\n`);
  console.log("Pásaselo por un canal privado. Al entrar tendrá que elegir una contraseña propia.");
}

async function main() {
  switch (command) {
    case "lista": {
      const users = await listStaffUsers(db);
      if (users.length === 0) console.log("No hay nadie todavía. Crea el primer propietario con: npm run usuarios crear-propietario <usuario> \"<Nombre>\"");
      for (const u of users) {
        console.log(`${u.username.padEnd(16)} ${u.displayName.padEnd(24)} ${u.role === "owner" ? "propietario" : "operador   "} ${u.active ? "activa    " : "DESACTIVADA"} ${u.lastLoginAt ? `último acceso ${u.lastLoginAt.toISOString().slice(0, 16)}` : "sin accesos"}`);
      }
      return;
    }
    case "crear":
    case "crear-propietario": {
      const [username, ...nameParts] = args;
      const name = nameParts.join(" ");
      if (!username || !name) throw new Error('Uso: npm run usuarios crear <usuario> "<Nombre>"   (o crear-propietario)');
      const result = await createStaffUser(db, { username, displayName: name, role: command === "crear-propietario" || flags.includes("--propietario") ? "owner" : "staff" });
      if (!result.ok) throw new Error(result.error);
      show(result.user.username, result.user.displayName, result.tempPassword);
      return;
    }
    case "promover": {
      const user = await findStaffByUsername(db, args[0] ?? "");
      if (!user) throw new Error(`No existe el usuario «${args[0] ?? ""}».`);
      await db.update(staffUsers).set({ role: "owner" }).where(eq(staffUsers.id, user.id));
      await logActivity(db, user, "ascendido a propietario desde la consola");
      console.log(`${user.username}: ahora es propietario. Si tiene la sesión abierta, que salga y vuelva a entrar.`);
      return;
    }
    case "reset": {
      const user = await findStaffByUsername(db, args[0] ?? "");
      if (!user) throw new Error(`No existe el usuario «${args[0] ?? ""}».`);
      const result = await resetPassword(db, user.id);
      if (!result.ok) throw new Error(result.error);
      show(user.username, user.displayName, result.tempPassword);
      return;
    }
    case "activar":
    case "desactivar": {
      const user = await findStaffByUsername(db, args[0] ?? "");
      if (!user) throw new Error(`No existe el usuario «${args[0] ?? ""}».`);
      const result = await setUserActive(db, user.id, command === "activar");
      if (!result.ok) throw new Error(result.error);
      console.log(`${user.username}: ${command === "activar" ? "activada" : "desactivada"}.`);
      return;
    }
    default:
      throw new Error(`Comando desconocido «${command}». Usa: lista, crear, crear-propietario, promover, reset, activar, desactivar.`);
  }
}

try {
  await main();
  process.exit(0);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
