/** true solo si el panel está activado a propósito (ADMIN_PANEL_ENABLED="true"). Por defecto, apagado. */
export function adminEnabled(): boolean {
  return process.env.ADMIN_PANEL_ENABLED?.trim().toLowerCase() === "true";
}
