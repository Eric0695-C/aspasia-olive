import type { LegalSet } from "./types";

// BORRADORES orientativos en español. No sustituyen el asesoramiento legal.
export const legalEs: LegalSet = {
  aviso: {
    title: "Aviso legal",
    blocks: [
      { type: "h2", text: "1. Datos identificativos" },
      {
        type: "p",
        text: "En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de que el titular de este sitio web es:",
      },
      {
        type: "ul",
        items: [
          "Titular: {{legalName}}",
          "NIF: {{taxId}}",
          "Domicilio: {{address}}",
          "Correo electrónico: {{email}}",
          "Teléfono: {{phone}}",
          "Datos registrales: {{registry}}",
          "Sitio web: {{domain}}",
        ],
      },
      { type: "h2", text: "2. Objeto y condiciones de uso" },
      {
        type: "p",
        text: "Este sitio web permite conocer y comprar los productos de {{siteName}}. El acceso es gratuito, salvo el coste de la conexión. Quien lo utiliza se compromete a hacerlo de forma lícita, sin dañar el sitio ni los derechos de terceros.",
      },
      { type: "h2", text: "3. Propiedad intelectual e industrial" },
      {
        type: "p",
        text: "Los textos, imágenes, marcas, logotipos y el diseño del sitio pertenecen al titular o a terceros que han autorizado su uso. Queda prohibida su reproducción o distribución sin autorización expresa.",
      },
      { type: "h2", text: "4. Responsabilidad" },
      {
        type: "p",
        text: "El titular procura que la información sea correcta y esté actualizada, pero no garantiza la ausencia de errores ni la disponibilidad ininterrumpida del sitio. No se responsabiliza del contenido de sitios de terceros enlazados.",
      },
      { type: "h2", text: "5. Legislación aplicable" },
      {
        type: "p",
        text: "Este aviso se rige por la legislación española. Para las compras de consumidores se estará a lo dispuesto en la normativa de protección de consumidores y usuarios.",
      },
    ],
  },

  privacidad: {
    title: "Política de privacidad",
    blocks: [
      { type: "h2", text: "1. Responsable del tratamiento" },
      {
        type: "ul",
        items: [
          "Responsable: {{legalName}} (NIF {{taxId}})",
          "Domicilio: {{address}}",
          "Contacto: {{email}}",
        ],
      },
      { type: "h2", text: "2. Qué datos tratamos y para qué" },
      {
        type: "ul",
        items: [
          "**Gestión de pedidos:** nombre, email, teléfono y dirección de envío, para tramitar, cobrar, enviar y atender incidencias de tu compra.",
          "**Facturación y obligaciones legales:** los datos necesarios para emitir facturas y cumplir la normativa fiscal y mercantil.",
          "**Comunicaciones sobre tu pedido:** confirmación y factura por email.",
        ],
      },
      {
        type: "p",
        text: "No usamos tus datos para enviarte publicidad salvo que lo aceptes expresamente. No tomamos decisiones automatizadas que te afecten.",
      },
      { type: "h2", text: "3. Base jurídica" },
      {
        type: "ul",
        items: [
          "Ejecución del contrato de compraventa (art. 6.1.b RGPD).",
          "Cumplimiento de obligaciones legales, como las fiscales (art. 6.1.c RGPD).",
        ],
      },
      { type: "h2", text: "4. Destinatarios" },
      {
        type: "p",
        text: "Para prestar el servicio compartimos los datos imprescindibles con proveedores que actúan como encargados del tratamiento:",
      },
      {
        type: "ul",
        items: [
          "Banco de Sabadell, S.A. y su plataforma de pagos, para procesar el pago (los datos de tu tarjeta los gestiona el banco; no los vemos ni almacenamos).",
          "Resend, para el envío de emails transaccionales.",
          "Proveedores de alojamiento y base de datos: [INDICAR PROVEEDORES].",
          "La empresa de transporte que entrega el pedido: [INDICAR TRANSPORTISTA].",
          "Asesoría fiscal o contable, si la hay: [INDICAR].",
        ],
      },
      {
        type: "p",
        text: "Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo; en ese caso se apoyan en garantías adecuadas como las cláusulas contractuales tipo o el Marco de Privacidad de Datos UE-EE. UU.",
      },
      { type: "h2", text: "5. Plazo de conservación" },
      {
        type: "p",
        text: "Conservamos los datos mientras dure la relación y, después, durante los plazos exigidos por la normativa mercantil y tributaria (con carácter general, hasta 6 años), bloqueados y solo a disposición de las autoridades.",
      },
      { type: "h2", text: "6. Tus derechos" },
      {
        type: "p",
        text: "Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a {{email}}, indicando el derecho que ejerces y acreditando tu identidad. Si consideras que no hemos atendido tu solicitud, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).",
      },
    ],
  },

  cookies: {
    title: "Política de cookies",
    blocks: [
      { type: "h2", text: "1. Qué usamos" },
      {
        type: "p",
        text: "Este sitio solo utiliza almacenamiento **estrictamente necesario** para funcionar. No usamos cookies de analítica, publicidad ni seguimiento.",
      },
      {
        type: "ul",
        items: [
          "**Carrito de compra** (almacenamiento local del navegador, `tienda-aceite-cart-v1`): recuerda los productos que añades al carrito. Se guarda en tu dispositivo y se borra al completar la compra.",
          "**Idioma** (cookie `NEXT_LOCALE`, 1 año): recuerda el idioma que eliges con el selector (español o catalán).",
        ],
      },
      { type: "h2", text: "2. Pago" },
      {
        type: "p",
        text: "El pago se realiza en una página de Banco Sabadell, que tiene su propia política de cookies y de privacidad.",
      },
      { type: "h2", text: "3. Consentimiento" },
      {
        type: "p",
        text: "El almacenamiento estrictamente necesario no requiere tu consentimiento. Si en el futuro añadimos herramientas de analítica, publicidad u otras no necesarias, te pediremos permiso antes de activarlas y actualizaremos esta política.",
      },
      { type: "h2", text: "4. Cómo borrarlas" },
      {
        type: "p",
        text: "Puedes eliminar los datos del sitio desde la configuración de tu navegador. Si lo haces, se vaciará tu carrito y se olvidará tu idioma.",
      },
      { type: "p", text: "Contacto: {{email}}" },
    ],
  },

  condiciones: {
    title: "Condiciones generales de venta",
    blocks: [
      { type: "h2", text: "1. Vendedor" },
      {
        type: "p",
        text: "{{legalName}}, NIF {{taxId}}, con domicilio en {{address}}. Contacto: {{email}} · {{phone}}.",
      },
      { type: "h2", text: "2. Productos y precios" },
      {
        type: "p",
        text: "Los precios se muestran en euros e incluyen el IVA aplicable. Los gastos de envío se indican antes de pagar. Las fotografías y descripciones son orientativas; la cosecha y las características del aceite pueden variar ligeramente entre campañas.",
      },
      { type: "h2", text: "3. Proceso de compra" },
      {
        type: "p",
        text: "Añade los productos al carrito, revisa el pedido y pulsa «Pagar». Se te redirigirá a la pasarela de pago, donde introducirás los datos de envío y de pago. El contrato se formaliza cuando se confirma el pago y recibes el correo de confirmación del pedido.",
      },
      { type: "h2", text: "4. Medios de pago" },
      {
        type: "p",
        text: "El pago se procesa de forma segura en la pasarela de pago de Banco Sabadell. Los medios de pago disponibles se muestran en la pasarela. No almacenamos los datos de tu tarjeta.",
      },
      { type: "h2", text: "5. Envíos" },
      {
        type: "ul",
        items: [
          "Ámbito: actualmente solo España peninsular.",
          "Gastos de envío: {{shippingBase}} (más un suplemento para pedidos de más de 5 kg); gratis a partir de {{freeFrom}}.",
          "Plazo de entrega: [INDICAR PLAZO, p. ej. 24-72 horas laborables desde la confirmación].",
          "Transportista: [INDICAR].",
        ],
      },
      {
        type: "p",
        text: "Revisa el paquete al recibirlo. Si presenta daños, indícalo en el albarán y avísanos lo antes posible.",
      },
      { type: "h2", text: "6. Derecho de desistimiento" },
      {
        type: "p",
        text: "Como consumidor, tienes derecho a desistir del contrato en un plazo de 14 días naturales desde la recepción del pedido, sin necesidad de justificación. Consulta las condiciones y el modelo de formulario en la página de [desistimiento](/desistimiento).",
      },
      { type: "h2", text: "7. Garantía legal" },
      {
        type: "p",
        text: "Los productos están cubiertos por la garantía legal de conformidad prevista en la normativa de consumidores y usuarios. Si recibes un producto que no se ajusta a lo contratado, contacta con nosotros en {{email}}.",
      },
      { type: "h2", text: "8. Atención al cliente y reclamaciones" },
      {
        type: "p",
        text: "Puedes contactar con nosotros en {{email}}. [Indicar si el negocio dispone de hojas de reclamaciones u otro canal exigible en su comunidad autónoma.]",
      },
      { type: "h2", text: "9. Legislación y jurisdicción" },
      {
        type: "p",
        text: "Estas condiciones se rigen por la legislación española. Para consumidores, serán competentes los juzgados de su domicilio, conforme a la normativa aplicable.",
      },
    ],
  },

  desistimiento: {
    title: "Derecho de desistimiento y devoluciones",
    blocks: [
      { type: "h2", text: "Tu derecho" },
      {
        type: "p",
        text: "Tienes derecho a desistir de este contrato en un plazo de 14 días naturales sin necesidad de justificación. El plazo vence 14 días naturales después del día en que tú, o un tercero que designes (distinto del transportista), adquiráis la posesión material de los bienes.",
      },
      { type: "h2", text: "Cómo ejercerlo" },
      {
        type: "p",
        text: "Para ejercer el derecho de desistimiento debes notificárnoslo mediante una declaración inequívoca (por ejemplo, un correo electrónico) a {{legalName}}, {{address}}, {{email}}. Puedes usar el modelo de formulario de más abajo, aunque no es obligatorio.",
      },
      { type: "h2", text: "Devolución y reembolso" },
      {
        type: "ul",
        items: [
          "Si desistes, te reembolsaremos todos los pagos recibidos, incluidos los gastos de envío estándar, sin demoras indebidas y a más tardar 14 días naturales desde que nos informes de tu decisión. Podemos retener el reembolso hasta recibir los bienes o hasta que demuestres que los has devuelto.",
          "Usaremos el mismo medio de pago que empleaste en la compra.",
          "Debes devolvernos los bienes sin demora indebida y, en cualquier caso, en un plazo de 14 días naturales desde que nos comuniques el desistimiento. [INDICAR quién asume el coste de devolución: por defecto, el consumidor, si se le informó previamente.]",
          "Respondes de la disminución de valor de los bienes resultante de una manipulación distinta a la necesaria para comprobar su naturaleza y funcionamiento.",
          "[REVISAR CON ASESOR: excepciones aplicables a productos alimentarios, como los precintados que no sean aptos para su devolución por razones de protección de la salud o de higiene si han sido desprecintados tras la entrega.]",
        ],
      },
      { type: "h2", text: "Modelo de formulario de desistimiento" },
      { type: "p", text: "(Solo debe cumplimentar y enviar este formulario si desea desistir del contrato.)" },
      {
        type: "form",
        lines: [
          "A la atención de {{legalName}}, {{address}}, {{email}}:",
          "Por la presente le comunico que desisto de mi contrato de venta del siguiente bien: ______________________",
          "Pedido el / recibido el (*): ______________________",
          "Nombre del consumidor: ______________________",
          "Domicilio del consumidor: ______________________",
          "Firma del consumidor (solo si el presente formulario se notifica en papel): ______",
          "Fecha: ______________________",
        ],
        note: "(*) Táchese lo que no proceda.",
      },
    ],
  },
};
