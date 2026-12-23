import type { LegalSet } from "./types";

// Textos legales en español. Los datos del negocio ({{legalName}}, {{taxId}}...) vienen de src/lib/site.ts.
export const legalEs: LegalSet = {
  aviso: {
    title: "Aviso legal",
    blocks: [
      { type: "p", text: "Última actualización: 22 de diciembre de 2026." },
      { type: "h2", text: "1. Datos identificativos del titular" },
      {
        type: "p",
        text: "En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de que el titular de este sitio web es:",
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
      { type: "h2", text: "2. Objeto" },
      {
        type: "p",
        text: "Este sitio web tiene por objeto dar a conocer y comercializar a distancia los productos de {{siteName}}, aceite de oliva virgen extra procedente de nuestra finca. Estas condiciones regulan el acceso y el uso del sitio; la compra de productos se rige además por las [condiciones generales de venta](/condiciones).",
      },
      { type: "h2", text: "3. Condiciones de acceso y uso" },
      {
        type: "p",
        text: "El acceso al sitio es gratuito, sin perjuicio del coste de la conexión a internet que cada usuario tenga contratada. Quien accede se compromete a hacer un uso lícito, diligente y de buena fe, y en particular a no:",
      },
      {
        type: "ul",
        items: [
          "Realizar actividades ilícitas o contrarias a la buena fe y al orden público.",
          "Introducir o difundir virus u otros programas que puedan dañar el sitio, los equipos de terceros o la información.",
          "Intentar acceder a zonas restringidas, o eludir las medidas de seguridad del sitio.",
          "Suplantar la identidad de otra persona o facilitar datos falsos al comprar.",
          "Usar el sitio con fines de extracción masiva de datos (scraping) o de forma que perjudique su funcionamiento.",
        ],
      },
      { type: "h2", text: "4. Propiedad intelectual e industrial" },
      {
        type: "p",
        text: "Los contenidos del sitio (textos, fotografías, vídeos, diseño, estructura, código, marcas, nombres comerciales y logotipos) son propiedad del titular o de terceros que han autorizado su uso, y están protegidos por la normativa de propiedad intelectual e industrial. Se permite su visualización y la impresión para uso personal y privado. Queda prohibida su reproducción, distribución, comunicación pública o transformación con fines comerciales sin autorización expresa y por escrito del titular.",
      },
      { type: "h2", text: "5. Enlaces" },
      {
        type: "p",
        text: "El sitio puede contener enlaces a páginas de terceros (por ejemplo, la pasarela de pago del banco o el seguimiento del transportista). El titular no controla ni se responsabiliza de su contenido, políticas o disponibilidad. Quien quiera enlazar a este sitio puede hacerlo a su página principal sin que ello implique relación, aprobación ni patrocinio del titular.",
      },
      { type: "h2", text: "6. Responsabilidad" },
      {
        type: "p",
        text: "El titular procura que la información del sitio sea veraz y esté actualizada, pero no garantiza la ausencia de errores ni la disponibilidad ininterrumpida del servicio, que puede interrumpirse por mantenimiento, fallos técnicos o causas ajenas a su control. No responde de los daños derivados del uso indebido del sitio por parte de los usuarios ni de los contenidos de sitios de terceros enlazados. Todo ello se entiende sin perjuicio de los derechos que la ley reconoce a los consumidores y que no pueden excluirse.",
      },
      { type: "h2", text: "7. Protección de datos y cookies" },
      {
        type: "p",
        text: "El tratamiento de los datos personales se explica en la [política de privacidad](/privacidad) y el uso de cookies y almacenamiento local, en la [política de cookies](/cookies).",
      },
      {
        type: "p",
        text: "**Información sobre el pago electrónico.** En virtud del cumplimiento de la normativa EMVCo, MasterCard, VISA y la Directiva Europea PSD2, durante la operación de pago electrónico comunicaremos información referida a la conexión empleada en la sesión al banco emisor de la tarjeta para proceder a la validación de la operación de pago realizada por el usuario.",
      },
      { type: "h2", text: "8. Reclamaciones" },
      {
        type: "p",
        text: "Las personas consumidoras pueden dirigir sus quejas y reclamaciones a {{email}}. Disponemos de hojas de reclamaciones a su disposición.",
      },
      { type: "h2", text: "9. Modificaciones" },
      {
        type: "p",
        text: "El titular puede modificar en cualquier momento este aviso legal, así como la información y los servicios del sitio. Las modificaciones se publicarán en esta página y serán aplicables desde su publicación.",
      },
      { type: "h2", text: "10. Legislación aplicable y jurisdicción" },
      {
        type: "p",
        text: "Este aviso legal se rige por la legislación española. Si eres consumidor, serán competentes los juzgados y tribunales de tu domicilio, de acuerdo con la normativa de protección de consumidores y usuarios. En los demás casos, los del domicilio del titular.",
      },
    ],
  },

  privacidad: {
    title: "Política de privacidad",
    blocks: [
      { type: "p", text: "Última actualización: 14 de diciembre de 2026." },
      {
        type: "p",
        text: "En {{siteName}} tratamos tus datos personales de acuerdo con el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos y garantía de los derechos digitales (LOPDGDD). Esta política te explica qué datos tratamos, para qué y qué derechos tienes.",
      },
      { type: "h2", text: "1. Responsable del tratamiento" },
      {
        type: "ul",
        items: [
          "Responsable: {{legalName}}{{taxIdParen}}",
          "Domicilio: {{address}}",
          "Correo electrónico de contacto: {{email}}",
          "Teléfono: {{phone}}",
        ],
      },
      { type: "h2", text: "2. Qué datos tratamos y de dónde proceden" },
      {
        type: "p",
        text: "Tratamos únicamente los datos que tú nos facilitas al hacer un pedido o al escribirnos:",
      },
      {
        type: "ul",
        items: [
          "**Datos identificativos y de contacto:** nombre y apellidos, correo electrónico y teléfono.",
          "**Datos de entrega:** dirección, código postal, localidad y provincia.",
          "**Datos del pedido y de facturación:** productos comprados, importe, fecha y número de factura.",
          "**Datos de pago:** el pago se realiza en la pasarela del banco. Los datos de tu tarjeta los gestiona el banco; nosotros no los vemos ni los almacenamos y solo recibimos la confirmación de que el pago se ha autorizado.",
          "**Datos de tus comunicaciones:** el contenido de los mensajes que nos envías.",
        ],
      },
      { type: "h2", text: "3. Para qué los usamos y con qué base jurídica" },
      {
        type: "ul",
        items: [
          "**Gestionar tu pedido** (cobrarlo, prepararlo, enviarlo y atender incidencias o devoluciones). Base: ejecución del contrato de compraventa, art. 6.1.b RGPD.",
          "**Emitir facturas y cumplir obligaciones fiscales, contables y de consumo.** Base: cumplimiento de obligaciones legales, art. 6.1.c RGPD.",
          "**Enviarte los correos del pedido:** confirmación, factura y aviso de envío. Son comunicaciones necesarias para el servicio, no publicidad. Base: art. 6.1.b RGPD.",
          "**Atender tus consultas y reclamaciones.** Base: tu solicitud (art. 6.1.b RGPD) o nuestro interés legítimo en atenderte (art. 6.1.f RGPD).",
          "**Prevenir el fraude y garantizar la seguridad** de la tienda y de los pagos. Base: interés legítimo, art. 6.1.f RGPD.",
        ],
      },
      {
        type: "p",
        text: "No usamos tus datos para enviarte publicidad ni boletines salvo que nos lo pidas y lo aceptes expresamente. No elaboramos perfiles ni tomamos decisiones automatizadas que te produzcan efectos jurídicos. Para comprar debes ser mayor de edad; no tratamos conscientemente datos de menores.",
      },
      {
        type: "p",
        text: "Los datos marcados como necesarios para tramitar el pedido son obligatorios: sin ellos no podemos completar la compra ni el envío.",
      },
      { type: "h2", text: "4. A quién comunicamos tus datos" },
      {
        type: "p",
        text: "No vendemos ni cedemos tus datos. Solo los compartimos con proveedores que nos prestan servicios y que actúan como encargados del tratamiento, con los que tenemos contrato, y con las administraciones cuando la ley lo exige:",
      },
      {
        type: "ul",
        items: [
          "**Banco de Sabadell, S.A.** (plataforma de pagos Redsys): procesar el pago.",
          "**Resend:** envío de los correos transaccionales del pedido.",
          "**Vercel Inc.** (alojamiento de la web) y **Neon** (base de datos): almacenar y servir la tienda. Los datos se guardan en servidores de la Unión Europea.",
          "**Empresa de transporte y plataforma de gestión de envíos:** entregar el pedido en tu dirección. Los envíos se realizan a través de la plataforma Envia (envia.com) y el transportista que entrega el pedido queda sujeto a disponibilidad.",
          "**Administraciones públicas, jueces y tribunales**, cuando exista una obligación legal.",
        ],
      },
      { type: "h2", text: "5. Transferencias internacionales" },
      {
        type: "p",
        text: "Algunos de estos proveedores pertenecen a grupos con sede fuera del Espacio Económico Europeo (por ejemplo, en Estados Unidos). En ese caso, la transferencia se ampara en garantías adecuadas: el Marco de Privacidad de Datos UE-EE. UU. o las cláusulas contractuales tipo aprobadas por la Comisión Europea. Puedes pedirnos más información en {{email}}.",
      },
      { type: "h2", text: "6. Cuánto tiempo conservamos tus datos" },
      {
        type: "ul",
        items: [
          "Datos del pedido y de facturación: durante el tiempo exigido por la normativa fiscal y mercantil (con carácter general, hasta 6 años), bloqueados y solo a disposición de las autoridades.",
          "Consultas y comunicaciones: el tiempo necesario para atenderlas y, después, mientras puedan derivarse responsabilidades.",
        ],
      },
      { type: "h2", text: "7. Seguridad" },
      {
        type: "p",
        text: "Aplicamos medidas técnicas y organizativas razonables para proteger tus datos: conexión cifrada (https), acceso restringido a la información de los pedidos y proveedores que cumplen estándares de seguridad reconocidos.",
      },
      { type: "h2", text: "8. Tus derechos" },
      {
        type: "p",
        text: "Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a {{email}} e indicando el derecho que ejerces y acreditando tu identidad. Responderemos en el plazo máximo de un mes. Si has dado tu consentimiento para algo, puedes retirarlo en cualquier momento.",
      },
      {
        type: "p",
        text: "Si consideras que tus datos no se tratan correctamente, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es).",
      },
      { type: "h2", text: "9. Cambios en esta política" },
      {
        type: "p",
        text: "Podemos actualizar esta política para adaptarla a cambios legales o del servicio. La versión vigente es siempre la publicada en esta página.",
      },
    ],
  },

  cookies: {
    title: "Política de cookies",
    blocks: [
      { type: "p", text: "Última actualización: 14 de diciembre de 2026." },
      { type: "h2", text: "1. Qué son las cookies" },
      {
        type: "p",
        text: "Las cookies y tecnologías similares (como el almacenamiento local del navegador) son pequeños archivos que un sitio web guarda en tu dispositivo para recordar información. Se rigen por el artículo 22.2 de la LSSI-CE y por la guía de la Agencia Española de Protección de Datos.",
      },
      { type: "h2", text: "2. Qué usamos en este sitio" },
      {
        type: "p",
        text: "Este sitio solo utiliza almacenamiento **estrictamente necesario** para prestar el servicio que tú solicitas. **No usamos cookies de analítica, publicidad ni seguimiento**, ni propias ni de terceros.",
      },
      {
        type: "ul",
        items: [
          "`tienda-aceite-cart-v1`: almacenamiento local del navegador, propio. Recuerda los productos que añades al carrito. Se guarda en tu dispositivo y se borra al completar la compra. Finalidad: técnica (carrito).",
          "`NEXT_LOCALE`: cookie propia, duración de 1 año. Recuerda el idioma que eliges con el selector (español o catalán). Finalidad: personalización necesaria del servicio.",
        ],
      },
      { type: "h2", text: "3. Cookies de terceros en el pago" },
      {
        type: "p",
        text: "Al pagar, se te redirige a la pasarela de pago de Banco de Sabadell (plataforma Redsys), que es una página ajena a este sitio y tiene su propia política de cookies y de privacidad. Son cookies técnicas y de seguridad necesarias para procesar el pago.",
      },
      { type: "h2", text: "4. Consentimiento" },
      {
        type: "p",
        text: "El almacenamiento estrictamente necesario está exento de consentimiento. Si en el futuro incorporamos herramientas de analítica, publicidad u otras no necesarias, te pediremos permiso antes de activarlas, podrás aceptarlas o rechazarlas con la misma facilidad y actualizaremos esta política.",
      },
      { type: "h2", text: "5. Cómo gestionarlas o eliminarlas" },
      {
        type: "p",
        text: "Puedes bloquear o eliminar las cookies y los datos del sitio desde la configuración de tu navegador (Chrome, Firefox, Safari, Edge). Si lo haces, se vaciará tu carrito y se olvidará el idioma elegido; la web seguirá funcionando.",
      },
      { type: "h2", text: "6. Contacto y cambios" },
      {
        type: "p",
        text: "Si tienes dudas sobre esta política, escríbenos a {{email}}. Podemos actualizarla; la versión vigente es la publicada en esta página.",
      },
    ],
  },

  condiciones: {
    title: "Condiciones generales de venta",
    blocks: [
      { type: "p", text: "Última actualización: 22 de diciembre de 2026." },
      { type: "h2", text: "1. Identificación del vendedor" },
      {
        type: "p",
        text: "Vendedor: {{legalName}}{{taxIdComma}}, con domicilio en {{address}}. Contacto: {{email}} · {{phone}}. Estas condiciones regulan la compra de productos en {{domain}} y se aplican junto con el [aviso legal](/aviso-legal), la [política de privacidad](/privacidad) y la información de [desistimiento](/desistimiento). Al hacer un pedido declaras haberlas leído y aceptado.",
      },
      { type: "h2", text: "2. Quién puede comprar" },
      {
        type: "p",
        text: "Pueden comprar las personas mayores de edad con capacidad legal para contratar y con dirección de entrega en el ámbito de envío indicado en la cláusula 7.",
      },
      { type: "h2", text: "3. Productos" },
      {
        type: "p",
        text: "Vendemos aceite de oliva virgen extra. En la ficha de cada producto indicamos sus características principales: denominación, variedad, origen, campaña y formato. Las fotografías son ilustrativas; el aspecto del envase y el perfil sensorial del aceite pueden variar ligeramente entre campañas por tratarse de un producto agrícola. Los productos se ofrecen hasta agotar existencias; si un producto no está disponible, te lo indicaremos antes de cobrarlo o te reembolsaremos el importe.",
      },
      { type: "h2", text: "4. Precios e impuestos" },
      {
        type: "p",
        text: "Los precios se muestran en euros e incluyen el IVA aplicable. Los gastos de envío se muestran por separado y se detallan en el carrito antes de pagar. El precio que pagas es el vigente en el momento de hacer el pedido.",
      },
      { type: "h2", text: "5. Proceso de compra y formalización del contrato" },
      {
        type: "ul",
        items: [
          "Añade los productos al carrito y revisa el pedido (productos, cantidades, envío y total).",
          "Introduce tus datos de contacto y entrega, y acepta estas condiciones.",
          "Pulsa el botón de pago: serás redirigido a la pasarela de pago del banco.",
          "El contrato queda formalizado cuando el banco autoriza el pago y recibes el correo de confirmación del pedido, que incluye el resumen del pedido y la factura.",
        ],
      },
      {
        type: "p",
        text: "El contrato se celebra en español o en catalán, a elección del cliente, y se archiva en nuestro sistema. Puedes pedirnos copia escribiendo a {{email}}. Antes de pagar puedes corregir cualquier error volviendo atrás en el carrito.",
      },
      { type: "h2", text: "6. Medios de pago" },
      {
        type: "p",
        text: "El pago se procesa de forma segura en la pasarela de pago de Banco de Sabadell (plataforma Redsys), con autenticación reforzada (3D Secure) cuando tu banco la exige. Los medios disponibles se muestran en la propia pasarela. No almacenamos los datos de tu tarjeta. El cargo se realiza en el momento de confirmar el pedido.",
      },
      { type: "h2", text: "7. Envíos y entrega" },
      {
        type: "ul",
        items: [
          "**Ámbito:** actualmente solo España peninsular. No realizamos envíos a Baleares, Canarias, Ceuta, Melilla ni al extranjero.",
          "**País de envío y devolución:** enviamos desde España ({{address}}) y las devoluciones se reciben en esa misma dirección, en España.",
          "**Gastos de envío:** {{shippingBase}} por pedido ({{shippingFar}} si el destino es Andalucía, Galicia, Asturias o Extremadura) para paquetes de hasta 5 kg, más {{shippingStep}} por cada tramo adicional de 5 kg (o fracción) del paquete. Los gastos se muestran siempre desglosados en el carrito antes de pagar y están incluidos en el total que se carga en tu tarjeta. De momento no ofrecemos envío gratuito.",
          "**Aduanas, aranceles e impuestos adicionales:** ninguno. Solo vendemos con entrega en España peninsular, por lo que el envío no tiene trámites aduaneros ni costes de aduana; el IVA ya está incluido en los precios y en los gastos de envío.",
          "**Costes de devolución:** consulta la página de [desistimiento y devoluciones](/desistimiento).",
          "**Plazo de entrega:** depende de la disponibilidad del transportista y de tu dirección. Salvo pacto en contrario, nunca superará los 30 días naturales desde la celebración del contrato.",
          "**Transportista:** los envíos se realizan a través de Envia (envia.com) y el transportista queda sujeto a disponibilidad. Recibirás por correo el número de seguimiento cuando el pedido salga.",
          "**Entrega:** en la dirección que indiques. Si no hay nadie, el transportista dejará aviso o contactará contigo. Si el pedido no puede entregarse por causas que te sean imputables (dirección errónea, ausencia reiterada), podremos repercutirte los costes de un nuevo envío.",
        ],
      },
      {
        type: "p",
        text: "**Revisa el paquete al recibirlo.** Si presenta daños visibles, indícalo en el albarán del transportista, haz una foto y avísanos lo antes posible en {{email}} para que podamos reclamar al transportista y reponerte el producto.",
      },
      { type: "h2", text: "8. Derecho de desistimiento" },
      {
        type: "p",
        text: "Como consumidor, tienes derecho a desistir del contrato en un plazo de 14 días naturales desde la recepción del pedido, sin necesidad de justificación. Las condiciones, las excepciones y el modelo de formulario están en la página de [desistimiento y devoluciones](/desistimiento).",
      },
      { type: "h2", text: "9. Garantía legal de conformidad" },
      {
        type: "p",
        text: "Los productos están cubiertos por la garantía legal de conformidad prevista en el Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios. Si recibes un producto que no se ajusta a lo contratado (por ejemplo, un envase defectuoso o un aceite en mal estado), contacta con nosotros en {{email}} y lo repararemos, sustituiremos, rebajaremos el precio o resolveremos el contrato según corresponda. Ten en cuenta que el aceite es un producto con fecha de consumo preferente, que debe conservarse en un lugar fresco, seco y protegido de la luz.",
      },
      { type: "h2", text: "10. Facturación" },
      {
        type: "p",
        text: "Emitimos factura de cada pedido y te la enviamos por correo electrónico, en formato PDF, junto con la confirmación. Aceptas recibirla en formato electrónico.",
      },
      { type: "h2", text: "11. Atención al cliente y reclamaciones" },
      {
        type: "p",
        text: "Para cualquier consulta, incidencia o reclamación puedes escribirnos a {{email}} o llamarnos al {{phone}}. Disponemos de hojas de reclamaciones.",
      },
      { type: "h2", text: "12. Fuerza mayor" },
      {
        type: "p",
        text: "No seremos responsables de retrasos o incumplimientos causados por circunstancias fuera de nuestro control razonable (huelgas, inclemencias, incidencias graves del transporte, cosechas afectadas, etc.). En ese caso te informaremos y, si lo prefieres, podrás cancelar el pedido y recuperar el importe.",
      },
      { type: "h2", text: "13. Protección de datos" },
      {
        type: "p",
        text: "Tratamos tus datos conforme a nuestra [política de privacidad](/privacidad).",
      },
      { type: "h2", text: "14. Modificación de las condiciones" },
      {
        type: "p",
        text: "Podemos modificar estas condiciones. Se aplicará a cada pedido la versión vigente en el momento de realizarlo.",
      },
      { type: "h2", text: "15. Legislación y jurisdicción" },
      {
        type: "p",
        text: "Estas condiciones se rigen por la legislación española. Si eres consumidor, serán competentes los juzgados y tribunales de tu domicilio, conforme a la normativa aplicable.",
      },
    ],
  },

  desistimiento: {
    title: "Derecho de desistimiento y devoluciones",
    blocks: [
      { type: "p", text: "Última actualización: 22 de diciembre de 2026." },
      { type: "h2", text: "Tu derecho" },
      {
        type: "p",
        text: "Si eres consumidor, tienes derecho a desistir de este contrato en un plazo de 14 días naturales sin necesidad de justificación. El plazo vence 14 días naturales después del día en que tú, o un tercero que designes (distinto del transportista), adquiráis la posesión material de los bienes. Si el pedido se entrega en envíos separados, el plazo cuenta desde la recepción del último bien.",
      },
      { type: "h2", text: "Cómo ejercerlo" },
      {
        type: "p",
        text: "Para ejercer el derecho de desistimiento debes notificárnoslo mediante una declaración inequívoca (por ejemplo, un correo electrónico) a {{legalName}}, {{address}}, {{email}}. Puedes usar el modelo de formulario de más abajo, aunque no es obligatorio. Para cumplir el plazo basta con que envíes la comunicación antes de que venza. Te confirmaremos la recepción por correo.",
      },
      { type: "h2", text: "Devolución del producto" },
      {
        type: "ul",
        items: [
          "Debes devolvernos los bienes sin demora indebida y, en cualquier caso, en un plazo máximo de 14 días naturales desde que nos comuniques tu decisión.",
          "**Los costes directos de devolución corren a cargo del consumidor**, es decir, lo que te cobre el transportista o el servicio postal que elijas para enviarnos el producto. No cobramos ningún importe adicional (ni gastos de gestión, ni aduanas, que no existen en envíos dentro de España). Antes de enviarlo, escríbenos para indicarte cómo hacerlo.",
          "**Dirección y país de devolución:** el producto se devuelve a {{legalName}}, {{address}} (España). Solo aceptamos devoluciones enviadas desde España peninsular, que es el único ámbito en el que vendemos.",
          "Si el producto llega dañado o no es conforme, **los costes de devolución y de reposición corren a nuestro cargo** (ver más abajo).",
          "Embala bien el producto (es de vidrio o va en caja con grifo) y conserva el envase original. Respondes de la disminución de valor de los bienes resultante de una manipulación distinta a la necesaria para comprobar su naturaleza y funcionamiento.",
        ],
      },
      { type: "h2", text: "Reembolso" },
      {
        type: "ul",
        items: [
          "Te reembolsaremos todos los pagos recibidos, incluidos los gastos de envío estándar de la entrega inicial, sin demora indebida y a más tardar 14 días naturales desde que nos informes de tu decisión.",
          "Podemos retener el reembolso hasta haber recibido los bienes o hasta que presentes una prueba de su devolución, según qué condición se cumpla primero.",
          "Usaremos el mismo medio de pago que empleaste en la compra, sin coste adicional para ti. Si elegiste un tipo de entrega más caro que el estándar, no reembolsamos el coste adicional.",
        ],
      },
      { type: "h2", text: "Excepciones" },
      {
        type: "p",
        text: "De acuerdo con el artículo 103 del Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios, no hay derecho de desistimiento, entre otros casos, en los bienes precintados que no sean aptos para ser devueltos por razones de protección de la salud o de higiene y que hayan sido desprecintados tras la entrega. Por ello **no podemos aceptar la devolución de botellas o cajas abiertas, desprecintadas o ya iniciadas.**",
      },
      { type: "h2", text: "Producto dañado o no conforme" },
      {
        type: "p",
        text: "Esto no es un desistimiento: si el producto llega roto, en mal estado o no es el que pediste, escríbenos a {{email}} con una foto y te lo repondremos o reembolsaremos sin coste para ti. Consulta la garantía legal en las [condiciones de venta](/condiciones).",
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
