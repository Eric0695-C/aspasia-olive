import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// El catálogo (nombre, precio, descripción) vive en src/lib/products.ts.
// En la base de datos guardamos lo que cambia con cada venta: stock y pedidos.

export const orderStatus = pgEnum("order_status", ["pending", "paid", "expired", "failed"]);

export const stock = pgTable("stock", {
  slug: text("slug").primaryKey(),
  // Puede quedar negativo si se vende de más (carrera entre dos pagos): el pedido se marca needs_review.
  quantity: integer("quantity").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Número de pedido legible para el cliente. OJO: no es el número de factura.
    number: integer("number").notNull().generatedAlwaysAsIdentity({ startWith: 1001 }),
    status: orderStatus("status").notNull().default("pending"),
    // Idioma en que el cliente hizo el pedido ("es" o "ca"): se usa para emails y factura.
    locale: text("locale").notNull().default("es"),
    // Código de autorización que devuelve el banco al cobrar (sirve para localizar la operación en su portal).
    paymentRef: text("payment_ref"),

    subtotalCents: integer("subtotal_cents").notNull(), // IVA incluido
    shippingCents: integer("shipping_cents").notNull(),
    totalCents: integer("total_cents").notNull(),

    // Datos del cliente: los rellena el formulario de la tienda al crear el pedido (el banco no los recoge).
    email: text("email"),
    name: text("name"),
    phone: text("phone"),
    shipLine1: text("ship_line1"),
    shipLine2: text("ship_line2"),
    shipCity: text("ship_city"),
    shipState: text("ship_state"),
    shipPostalCode: text("ship_postal_code"),
    shipCountry: text("ship_country"),

    // true si hay que revisarlo a mano (sin stock suficiente o importe distinto al esperado).
    needsReview: boolean("needs_review").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    // Se rellena cuando se enviaron los emails de confirmación; null = pendiente de enviar.
    emailsSentAt: timestamp("emails_sent_at", { withTimezone: true }),

    // Envío: lo rellena el administrador al entregar el paquete al transportista. null = sin enviar.
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    // PDF de la etiqueta cuando se generó con Envia (para poder reimprimirla).
    labelUrl: text("label_url"),
    // Recogida pedida a Envia/transportista para este paquete: número de confirmación y día (AAAA-MM-DD).
    pickupConfirmation: text("pickup_confirmation"),
    pickupDate: text("pickup_date"),
  },
  (t) => [index("orders_status_idx").on(t.status)],
);

// Contador por serie para numerar facturas de forma correlativa y sin huecos.
export const invoiceCounters = pgTable("invoice_counters", {
  series: text("series").primaryKey(),
  lastNumber: integer("last_number").notNull(),
});

// Factura simplificada de un pedido. Una vez emitida NO se modifica ni se borra:
// los errores se corrigen con una factura rectificativa (pendiente de implementar).
export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: "restrict" }),
    series: text("series").notNull(), // ej. "F2026"
    number: integer("number").notNull(), // correlativo dentro de la serie
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),

    // Copia de los datos del emisor en el momento de emitir.
    issuerName: text("issuer_name").notNull(),
    issuerTaxId: text("issuer_tax_id").notNull(),
    issuerAddress: text("issuer_address").notNull(),

    vatRateBps: integer("vat_rate_bps").notNull(),
    baseCents: integer("base_cents").notNull(),
    taxCents: integer("tax_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
  },
  (t) => [uniqueIndex("invoices_series_number_idx").on(t.series, t.number)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productSlug: text("product_slug").notNull(),
    // Copia del nombre y precio en el momento de la compra (el catálogo puede cambiar después).
    name: text("name").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

// ---------------------------------------------------------------------------------------------
// Panel de administración: personas que gestionan stock y envíos, con usuario y contraseña propios.
// ---------------------------------------------------------------------------------------------

// owner: además gestiona a las demás personas. staff: pedidos, envíos y stock.
export const staffRole = pgEnum("staff_role", ["owner", "staff"]);

export const staffUsers = pgTable("staff_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  // En minúsculas: "ana", "ana.lopez"...
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  role: staffRole("role").notNull().default("staff"),
  // scrypt$N$r$p$sal$hash (nunca la contraseña en claro).
  passwordHash: text("password_hash").notNull(),
  // true con una contraseña temporal: en el primer acceso se obliga a elegir una propia.
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  active: boolean("active").notNull().default(true),
  // Intentos fallidos seguidos y bloqueo temporal (frena adivinar contraseñas).
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Sesiones en servidor: la cookie lleva un código aleatorio y aquí solo se guarda su hash (se pueden revocar).
export const staffSessions = pgTable(
  "staff_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("staff_sessions_user_idx").on(t.userId)],
);

// Quién hizo qué (etiquetas, envíos, cambios de stock, altas de personas).
export const staffActivity = pgTable(
  "staff_activity",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id").references(() => staffUsers.id, { onDelete: "set null" }),
    // Copia del usuario por si luego se borra la cuenta.
    username: text("username").notNull(),
    action: text("action").notNull(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    detail: text("detail"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("staff_activity_order_idx").on(t.orderId), index("staff_activity_created_idx").on(t.createdAt)],
);
