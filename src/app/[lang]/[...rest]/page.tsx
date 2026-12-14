import { notFound } from "next/navigation";

// Cualquier ruta que no exista dentro de /es o /ca muestra la página 404 traducida (ver not-found.tsx).
export default function CatchAll() {
  notFound();
}
