import type { LegalSet } from "./types";

// ESBORRANYS orientatius en català. No substitueixen l'assessorament legal.
// TODO: que una persona nativa i el teu assessor legal revisin aquestes traduccions abans de publicar.
export const legalCa: LegalSet = {
  aviso: {
    title: "Avís legal",
    blocks: [
      { type: "h2", text: "1. Dades identificatives" },
      {
        type: "p",
        text: "En compliment de la Llei 34/2002, de serveis de la societat de la informació i de comerç electrònic (LSSI-CE), s'informa que el titular d'aquest lloc web és:",
      },
      {
        type: "ul",
        items: [
          "Titular: {{legalName}}",
          "NIF: {{taxId}}",
          "Domicili: {{address}}",
          "Correu electrònic: {{email}}",
          "Telèfon: {{phone}}",
          "Dades registrals: {{registry}}",
          "Lloc web: {{domain}}",
        ],
      },
      { type: "h2", text: "2. Objecte i condicions d'ús" },
      {
        type: "p",
        text: "Aquest lloc web permet conèixer i comprar els productes de {{siteName}}. L'accés és gratuït, excepte el cost de la connexió. Qui l'utilitza es compromet a fer-ho de manera lícita, sense danyar el lloc ni els drets de tercers.",
      },
      { type: "h2", text: "3. Propietat intel·lectual i industrial" },
      {
        type: "p",
        text: "Els textos, imatges, marques, logotips i el disseny del lloc pertanyen al titular o a tercers que n'han autoritzat l'ús. Queda prohibida la seva reproducció o distribució sense autorització expressa.",
      },
      { type: "h2", text: "4. Responsabilitat" },
      {
        type: "p",
        text: "El titular procura que la informació sigui correcta i estigui actualitzada, però no garanteix l'absència d'errors ni la disponibilitat ininterrompuda del lloc. No es responsabilitza del contingut de llocs de tercers enllaçats.",
      },
      { type: "h2", text: "5. Legislació aplicable" },
      {
        type: "p",
        text: "Aquest avís es regeix per la legislació espanyola. Per a les compres de consumidors s'estarà al que disposa la normativa de protecció de consumidors i usuaris.",
      },
    ],
  },

  privacidad: {
    title: "Política de privacitat",
    blocks: [
      { type: "h2", text: "1. Responsable del tractament" },
      {
        type: "ul",
        items: [
          "Responsable: {{legalName}} (NIF {{taxId}})",
          "Domicili: {{address}}",
          "Contacte: {{email}}",
        ],
      },
      { type: "h2", text: "2. Quines dades tractem i per què" },
      {
        type: "ul",
        items: [
          "**Gestió de comandes:** nom, correu electrònic, telèfon i adreça d'enviament, per tramitar, cobrar, enviar i atendre incidències de la teva compra.",
          "**Facturació i obligacions legals:** les dades necessàries per emetre factures i complir la normativa fiscal i mercantil.",
          "**Comunicacions sobre la teva comanda:** confirmació i factura per correu electrònic.",
        ],
      },
      {
        type: "p",
        text: "No fem servir les teves dades per enviar-te publicitat tret que ho acceptis expressament. No prenem decisions automatitzades que et puguin afectar.",
      },
      { type: "h2", text: "3. Base jurídica" },
      {
        type: "ul",
        items: [
          "Execució del contracte de compravenda (art. 6.1.b RGPD).",
          "Compliment d'obligacions legals, com les fiscals (art. 6.1.c RGPD).",
        ],
      },
      { type: "h2", text: "4. Destinataris" },
      {
        type: "p",
        text: "Per prestar el servei compartim les dades imprescindibles amb proveïdors que actuen com a encarregats del tractament:",
      },
      {
        type: "ul",
        items: [
          "Banco de Sabadell, S.A. i la seva plataforma de pagaments, per processar el pagament (les dades de la teva targeta les gestiona el banc; no les veiem ni les emmagatzemem).",
          "Resend, per a l'enviament de correus electrònics transaccionals.",
          "Proveïdors d'allotjament i base de dades: [INDICAR PROVEÏDORS].",
          "L'empresa de transport que lliura la comanda: [INDICAR TRANSPORTISTA].",
          "Assessoria fiscal o comptable, si n'hi ha: [INDICAR].",
        ],
      },
      {
        type: "p",
        text: "Alguns d'aquests proveïdors poden tractar dades fora de l'Espai Econòmic Europeu; en aquest cas s'emparen en garanties adequades, com les clàusules contractuals tipus o el Marc de Privacitat de Dades UE-EUA.",
      },
      { type: "h2", text: "5. Termini de conservació" },
      {
        type: "p",
        text: "Conservem les dades mentre duri la relació i, després, durant els terminis exigits per la normativa mercantil i tributària (amb caràcter general, fins a 6 anys), bloquejades i només a disposició de les autoritats.",
      },
      { type: "h2", text: "6. Els teus drets" },
      {
        type: "p",
        text: "Pots exercir els drets d'accés, rectificació, supressió, oposició, limitació del tractament i portabilitat escrivint a {{email}}, indicant el dret que exerceixes i acreditant la teva identitat. Si consideres que no hem atès la teva sol·licitud, pots reclamar davant l'Agència Espanyola de Protecció de Dades (www.aepd.es).",
      },
    ],
  },

  cookies: {
    title: "Política de galetes",
    blocks: [
      { type: "h2", text: "1. Què fem servir" },
      {
        type: "p",
        text: "Aquest lloc només utilitza emmagatzematge **estrictament necessari** per funcionar. No fem servir galetes d'analítica, publicitat ni seguiment.",
      },
      {
        type: "ul",
        items: [
          "**Cistella de la compra** (emmagatzematge local del navegador, `tienda-aceite-cart-v1`): recorda els productes que afegeixes a la cistella. Es guarda al teu dispositiu i s'esborra en completar la compra.",
          "**Idioma** (galeta `NEXT_LOCALE`, 1 any): recorda l'idioma que tries amb el selector (castellà o català).",
        ],
      },
      { type: "h2", text: "2. Pagament" },
      {
        type: "p",
        text: "El pagament es fa en una pàgina de Banc Sabadell, que té la seva pròpia política de galetes i de privacitat.",
      },
      { type: "h2", text: "3. Consentiment" },
      {
        type: "p",
        text: "L'emmagatzematge estrictament necessari no requereix el teu consentiment. Si en el futur afegim eines d'analítica, publicitat o altres de no necessàries, et demanarem permís abans d'activar-les i actualitzarem aquesta política.",
      },
      { type: "h2", text: "4. Com esborrar-les" },
      {
        type: "p",
        text: "Pots eliminar les dades del lloc des de la configuració del teu navegador. Si ho fas, es buidarà la teva cistella i s'oblidarà el teu idioma.",
      },
      { type: "p", text: "Contacte: {{email}}" },
    ],
  },

  condiciones: {
    title: "Condicions generals de venda",
    blocks: [
      { type: "h2", text: "1. Venedor" },
      {
        type: "p",
        text: "{{legalName}}, NIF {{taxId}}, amb domicili a {{address}}. Contacte: {{email}} · {{phone}}.",
      },
      { type: "h2", text: "2. Productes i preus" },
      {
        type: "p",
        text: "Els preus es mostren en euros i inclouen l'IVA aplicable. Les despeses d'enviament s'indiquen abans de pagar. Les fotografies i descripcions són orientatives; la collita i les característiques de l'oli poden variar lleugerament entre campanyes.",
      },
      { type: "h2", text: "3. Procés de compra" },
      {
        type: "p",
        text: "Afegeix els productes a la cistella, revisa la comanda i prem «Pagar». Seràs redirigit a la passarel·la de pagament, on introduiràs les dades d'enviament i de pagament. El contracte es formalitza quan es confirma el pagament i reps el correu de confirmació de la comanda.",
      },
      { type: "h2", text: "4. Mitjans de pagament" },
      {
        type: "p",
        text: "El pagament es processa de manera segura a la passarel·la de pagament de Banc Sabadell. Els mitjans de pagament disponibles es mostren a la passarel·la. No emmagatzemem les dades de la teva targeta.",
      },
      { type: "h2", text: "5. Enviaments" },
      {
        type: "ul",
        items: [
          "Àmbit: actualment només Espanya peninsular.",
          "Despeses d'enviament: {{shippingBase}} (més un suplement per a comandes de més de 5 kg); gratuïts a partir de {{freeFrom}}.",
          "Termini de lliurament: [INDICAR TERMINI, p. ex. 24-72 hores laborables des de la confirmació].",
          "Transportista: [INDICAR].",
        ],
      },
      {
        type: "p",
        text: "Revisa el paquet en rebre'l. Si presenta danys, indica-ho a l'albarà i avisa'ns tan aviat com puguis.",
      },
      { type: "h2", text: "6. Dret de desistiment" },
      {
        type: "p",
        text: "Com a consumidor, tens dret a desistir del contracte en un termini de 14 dies naturals des de la recepció de la comanda, sense necessitat de justificació. Consulta les condicions i el model de formulari a la pàgina de [desistiment](/desistimiento).",
      },
      { type: "h2", text: "7. Garantia legal" },
      {
        type: "p",
        text: "Els productes estan coberts per la garantia legal de conformitat prevista en la normativa de consumidors i usuaris. Si reps un producte que no s'ajusta al que has contractat, contacta amb nosaltres a {{email}}.",
      },
      { type: "h2", text: "8. Atenció al client i reclamacions" },
      {
        type: "p",
        text: "Pots contactar amb nosaltres a {{email}}. [Indicar si el negoci disposa de fulls de reclamacions o d'un altre canal exigible a la seva comunitat autònoma.]",
      },
      { type: "h2", text: "9. Legislació i jurisdicció" },
      {
        type: "p",
        text: "Aquestes condicions es regeixen per la legislació espanyola. Per a consumidors, seran competents els jutjats del seu domicili, d'acord amb la normativa aplicable.",
      },
    ],
  },

  desistimiento: {
    title: "Dret de desistiment i devolucions",
    blocks: [
      { type: "h2", text: "El teu dret" },
      {
        type: "p",
        text: "Tens dret a desistir d'aquest contracte en un termini de 14 dies naturals sense necessitat de justificació. El termini venç 14 dies naturals després del dia en què tu, o un tercer que designis (diferent del transportista), adquiriu la possessió material dels béns.",
      },
      { type: "h2", text: "Com exercir-lo" },
      {
        type: "p",
        text: "Per exercir el dret de desistiment has de notificar-nos-ho mitjançant una declaració inequívoca (per exemple, un correu electrònic) a {{legalName}}, {{address}}, {{email}}. Pots fer servir el model de formulari que hi ha més avall, encara que no és obligatori.",
      },
      { type: "h2", text: "Devolució i reemborsament" },
      {
        type: "ul",
        items: [
          "Si desisteixes, et reemborsarem tots els pagaments rebuts, incloses les despeses d'enviament estàndard, sense demores indegudes i com a màxim 14 dies naturals des que ens informis de la teva decisió. Podem retenir el reemborsament fins a rebre els béns o fins que demostris que els has retornat.",
          "Farem servir el mateix mitjà de pagament que vas utilitzar en la compra.",
          "Has de retornar-nos els béns sense demora indeguda i, en qualsevol cas, en un termini de 14 dies naturals des que ens comuniquis el desistiment. [INDICAR qui assumeix el cost de devolució: per defecte, el consumidor, si se l'ha informat prèviament.]",
          "Respons de la disminució de valor dels béns resultant d'una manipulació diferent de la necessària per comprovar-ne la naturalesa i el funcionament.",
          "[REVISAR AMB L'ASSESSOR: excepcions aplicables a productes alimentaris, com els precintats que no siguin aptes per a la devolució per raons de protecció de la salut o d'higiene si s'han desprecintat després del lliurament.]",
        ],
      },
      { type: "h2", text: "Model de formulari de desistiment" },
      { type: "p", text: "(Només ha d'emplenar i enviar aquest formulari si desitja desistir del contracte.)" },
      {
        type: "form",
        lines: [
          "A l'atenció de {{legalName}}, {{address}}, {{email}}:",
          "Pel present us comunico que desisteixo del meu contracte de venda del bé següent: ______________________",
          "Comanda feta el / rebuda el (*): ______________________",
          "Nom del consumidor: ______________________",
          "Domicili del consumidor: ______________________",
          "Signatura del consumidor (només si aquest formulari es notifica en paper): ______",
          "Data: ______________________",
        ],
        note: "(*) Ratlleu allò que no correspongui.",
      },
    ],
  },
};
