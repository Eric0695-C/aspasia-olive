import type { LegalSet } from "./types";

// Textos legals en català (traducció de legalEs). Les dades del negoci ({{legalName}}, {{taxId}}...) vénen de src/lib/site.ts.
// TODO: que una persona nativa i, si és possible, un assessor jurídic revisin aquests textos abans de publicar.
export const legalCa: LegalSet = {
  aviso: {
    title: "Avís legal",
    blocks: [
      { type: "p", text: "Darrera actualització: 22 de desembre de 2026." },
      { type: "h2", text: "1. Dades identificatives del titular" },
      {
        type: "p",
        text: "En compliment de l'article 10 de la Llei 34/2002, de serveis de la societat de la informació i de comerç electrònic (LSSI-CE), s'informa que el titular d'aquest lloc web és:",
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
      { type: "h2", text: "2. Objecte" },
      {
        type: "p",
        text: "Aquest lloc web té per objecte donar a conèixer i comercialitzar a distància els productes de {{siteName}}, oli d'oliva verge extra procedent de la nostra finca. Aquestes condicions regulen l'accés i l'ús del lloc; la compra de productes es regeix a més per les [condicions generals de venda](/condiciones).",
      },
      { type: "h2", text: "3. Condicions d'accés i ús" },
      {
        type: "p",
        text: "L'accés al lloc és gratuït, sens perjudici del cost de la connexió a internet que cada usuari tingui contractada. Qui hi accedeix es compromet a fer-ne un ús lícit, diligent i de bona fe, i en particular a no:",
      },
      {
        type: "ul",
        items: [
          "Dur a terme activitats il·lícites o contràries a la bona fe i a l'ordre públic.",
          "Introduir o difondre virus o altres programes que puguin danyar el lloc, els equips de tercers o la informació.",
          "Intentar accedir a zones restringides, o eludir les mesures de seguretat del lloc.",
          "Suplantar la identitat d'una altra persona o facilitar dades falses en comprar.",
          "Utilitzar el lloc per extreure dades de manera massiva (scraping) o d'una manera que en perjudiqui el funcionament.",
        ],
      },
      { type: "h2", text: "4. Propietat intel·lectual i industrial" },
      {
        type: "p",
        text: "Els continguts del lloc (textos, fotografies, vídeos, disseny, estructura, codi, marques, noms comercials i logotips) són propietat del titular o de tercers que n'han autoritzat l'ús, i estan protegits per la normativa de propietat intel·lectual i industrial. Se'n permet la visualització i la impressió per a ús personal i privat. Queda prohibida la reproducció, distribució, comunicació pública o transformació amb finalitats comercials sense autorització expressa i per escrit del titular.",
      },
      { type: "h2", text: "5. Enllaços" },
      {
        type: "p",
        text: "El lloc pot contenir enllaços a pàgines de tercers (per exemple, la passarel·la de pagament del banc o el seguiment del transportista). El titular no en controla ni és responsable del contingut, les polítiques o la disponibilitat. Qui vulgui enllaçar amb aquest lloc pot fer-ho a la pàgina principal sense que això impliqui relació, aprovació ni patrocini del titular.",
      },
      { type: "h2", text: "6. Responsabilitat" },
      {
        type: "p",
        text: "El titular procura que la informació del lloc sigui veraç i estigui actualitzada, però no garanteix l'absència d'errors ni la disponibilitat ininterrompuda del servei, que pot interrompre's per manteniment, errors tècnics o causes alienes al seu control. No respon dels danys derivats de l'ús indegut del lloc per part dels usuaris ni dels continguts de llocs de tercers enllaçats. Tot això s'entén sens perjudici dels drets que la llei reconeix als consumidors i que no es poden excloure.",
      },
      { type: "h2", text: "7. Protecció de dades i galetes" },
      {
        type: "p",
        text: "El tractament de les dades personals s'explica a la [política de privacitat](/privacidad) i l'ús de galetes i d'emmagatzematge local, a la [política de galetes](/cookies).",
      },
      {
        type: "p",
        text: "**Informació sobre el pagament electrònic.** En virtut del compliment de la normativa EMVCo, MasterCard, VISA i la Directiva Europea PSD2, durant l'operació de pagament electrònic comunicarem informació referida a la connexió emprada a la sessió al banc emissor de la targeta per procedir a la validació de l'operació de pagament realitzada per l'usuari.",
      },
      { type: "h2", text: "8. Reclamacions" },
      {
        type: "p",
        text: "Les persones consumidores poden adreçar les queixes i reclamacions a {{email}}. Disposem de fulls de reclamació a la seva disposició.",
      },
      { type: "h2", text: "9. Modificacions" },
      {
        type: "p",
        text: "El titular pot modificar en qualsevol moment aquest avís legal, així com la informació i els serveis del lloc. Les modificacions es publicaran en aquesta pàgina i seran aplicables des de la publicació.",
      },
      { type: "h2", text: "10. Legislació aplicable i jurisdicció" },
      {
        type: "p",
        text: "Aquest avís legal es regeix per la legislació espanyola. Si ets consumidor, seran competents els jutjats i tribunals del teu domicili, d'acord amb la normativa de protecció de consumidors i usuaris. En els altres casos, els del domicili del titular.",
      },
    ],
  },

  privacidad: {
    title: "Política de privacitat",
    blocks: [
      { type: "p", text: "Darrera actualització: 14 de desembre de 2026." },
      {
        type: "p",
        text: "A {{siteName}} tractem les teves dades personals d'acord amb el Reglament (UE) 2016/679 (RGPD) i la Llei orgànica 3/2018 de protecció de dades personals i garantia dels drets digitals (LOPDGDD). Aquesta política t'explica quines dades tractem, per a què i quins drets tens.",
      },
      { type: "h2", text: "1. Responsable del tractament" },
      {
        type: "ul",
        items: [
          "Responsable: {{legalName}}{{taxIdParen}}",
          "Domicili: {{address}}",
          "Correu electrònic de contacte: {{email}}",
          "Telèfon: {{phone}}",
        ],
      },
      { type: "h2", text: "2. Quines dades tractem i d'on provenen" },
      {
        type: "p",
        text: "Tractem únicament les dades que tu ens facilites en fer una comanda o en escriure'ns:",
      },
      {
        type: "ul",
        items: [
          "**Dades identificatives i de contacte:** nom i cognoms, correu electrònic i telèfon.",
          "**Dades de lliurament:** adreça, codi postal, localitat i província.",
          "**Dades de la comanda i de facturació:** productes comprats, import, data i número de factura.",
          "**Dades de pagament:** el pagament es fa a la passarel·la del banc. Les dades de la teva targeta les gestiona el banc; nosaltres no les veiem ni les emmagatzemem i només rebem la confirmació que el pagament s'ha autoritzat.",
          "**Dades de les teves comunicacions:** el contingut dels missatges que ens envies.",
        ],
      },
      { type: "h2", text: "3. Per a què les fem servir i amb quina base jurídica" },
      {
        type: "ul",
        items: [
          "**Gestionar la teva comanda** (cobrar-la, preparar-la, enviar-la i atendre incidències o devolucions). Base: execució del contracte de compravenda, art. 6.1.b RGPD.",
          "**Emetre factures i complir obligacions fiscals, comptables i de consum.** Base: compliment d'obligacions legals, art. 6.1.c RGPD.",
          "**Enviar-te els correus de la comanda:** confirmació, factura i avís d'enviament. Són comunicacions necessàries per al servei, no publicitat. Base: art. 6.1.b RGPD.",
          "**Atendre les teves consultes i reclamacions.** Base: la teva sol·licitud (art. 6.1.b RGPD) o el nostre interès legítim a atendre't (art. 6.1.f RGPD).",
          "**Prevenir el frau i garantir la seguretat** de la botiga i dels pagaments. Base: interès legítim, art. 6.1.f RGPD.",
        ],
      },
      {
        type: "p",
        text: "No fem servir les teves dades per enviar-te publicitat ni butlletins tret que ens ho demanis i ho acceptis expressament. No elaborem perfils ni prenem decisions automatitzades que et produeixin efectes jurídics. Per comprar cal ser major d'edat; no tractem conscientment dades de menors.",
      },
      {
        type: "p",
        text: "Les dades marcades com a necessàries per tramitar la comanda són obligatòries: sense elles no podem completar la compra ni l'enviament.",
      },
      { type: "h2", text: "4. A qui comuniquem les teves dades" },
      {
        type: "p",
        text: "No venem ni cedim les teves dades. Només les compartim amb proveïdors que ens presten serveis i que actuen com a encarregats del tractament, amb els quals tenim contracte, i amb les administracions quan la llei ho exigeix:",
      },
      {
        type: "ul",
        items: [
          "**Banco de Sabadell, S.A.** (plataforma de pagaments Redsys): processar el pagament.",
          "**Resend:** enviament dels correus transaccionals de la comanda.",
          "**Vercel Inc.** (allotjament del web) i **Neon** (base de dades): emmagatzemar i servir la botiga. Les dades es guarden en servidors de la Unió Europea.",
          "**Empresa de transport i plataforma de gestió d'enviaments:** lliurar la comanda a la teva adreça. Els enviaments es fan a través de la plataforma Envia (envia.com) i el transportista que lliura la comanda queda subjecte a disponibilitat.",
          "**Administracions públiques, jutges i tribunals**, quan hi hagi una obligació legal.",
        ],
      },
      { type: "h2", text: "5. Transferències internacionals" },
      {
        type: "p",
        text: "Alguns d'aquests proveïdors pertanyen a grups amb seu fora de l'Espai Econòmic Europeu (per exemple, als Estats Units). En aquest cas, la transferència s'empara en garanties adequades: el Marc de Privacitat de Dades UE-EUA o les clàusules contractuals tipus aprovades per la Comissió Europea. Pots demanar-nos més informació a {{email}}.",
      },
      { type: "h2", text: "6. Quant de temps conservem les teves dades" },
      {
        type: "ul",
        items: [
          "Dades de la comanda i de facturació: durant el temps exigit per la normativa fiscal i mercantil (amb caràcter general, fins a 6 anys), bloquejades i només a disposició de les autoritats.",
          "Consultes i comunicacions: el temps necessari per atendre-les i, després, mentre se'n puguin derivar responsabilitats.",
        ],
      },
      { type: "h2", text: "7. Seguretat" },
      {
        type: "p",
        text: "Apliquem mesures tècniques i organitzatives raonables per protegir les teves dades: connexió xifrada (https), accés restringit a la informació de les comandes i proveïdors que compleixen estàndards de seguretat reconeguts.",
      },
      { type: "h2", text: "8. Els teus drets" },
      {
        type: "p",
        text: "Pots exercir els drets d'accés, rectificació, supressió, oposició, limitació del tractament i portabilitat escrivint a {{email}}, indicant el dret que exerceixes i acreditant la teva identitat. Respondrem en el termini màxim d'un mes. Si has donat el teu consentiment per a alguna cosa, el pots retirar en qualsevol moment.",
      },
      {
        type: "p",
        text: "Si consideres que les teves dades no es tracten correctament, pots presentar una reclamació davant l'Agència Espanyola de Protecció de Dades (www.aepd.es).",
      },
      { type: "h2", text: "9. Canvis en aquesta política" },
      {
        type: "p",
        text: "Podem actualitzar aquesta política per adaptar-la a canvis legals o del servei. La versió vigent és sempre la publicada en aquesta pàgina.",
      },
    ],
  },

  cookies: {
    title: "Política de galetes",
    blocks: [
      { type: "p", text: "Darrera actualització: 14 de desembre de 2026." },
      { type: "h2", text: "1. Què són les galetes" },
      {
        type: "p",
        text: "Les galetes (cookies) i les tecnologies similars (com l'emmagatzematge local del navegador) són petits fitxers que un lloc web desa al teu dispositiu per recordar informació. Es regeixen per l'article 22.2 de la LSSI-CE i per la guia de l'Agència Espanyola de Protecció de Dades.",
      },
      { type: "h2", text: "2. Què fem servir en aquest lloc" },
      {
        type: "p",
        text: "Aquest lloc només utilitza emmagatzematge **estrictament necessari** per prestar el servei que tu sol·icites. **No fem servir galetes d'analítica, publicitat ni seguiment**, ni pròpies ni de tercers.",
      },
      {
        type: "ul",
        items: [
          "`tienda-aceite-cart-v1`: emmagatzematge local del navegador, propi. Recorda els productes que afegeixes a la cistella. Es desa al teu dispositiu i s'esborra en completar la compra. Finalitat: tècnica (cistella).",
          "`NEXT_LOCALE`: galeta pròpia, durada d'1 any. Recorda l'idioma que tries amb el selector (castellà o català). Finalitat: personalització necessària del servei.",
        ],
      },
      { type: "h2", text: "3. Galetes de tercers en el pagament" },
      {
        type: "p",
        text: "Quan pagues, se't redirigeix a la passarel·la de pagament de Banco de Sabadell (plataforma Redsys), que és una pàgina aliena a aquest lloc i té la seva pròpia política de galetes i de privacitat. Són galetes tècniques i de seguretat necessàries per processar el pagament.",
      },
      { type: "h2", text: "4. Consentiment" },
      {
        type: "p",
        text: "L'emmagatzematge estrictament necessari està exempt de consentiment. Si en el futur incorporem eines d'analítica, publicitat o altres de no necessàries, et demanarem permís abans d'activar-les, les podràs acceptar o rebutjar amb la mateixa facilitat i actualitzarem aquesta política.",
      },
      { type: "h2", text: "5. Com gestionar-les o eliminar-les" },
      {
        type: "p",
        text: "Pots bloquejar o eliminar les galetes i les dades del lloc des de la configuració del navegador (Chrome, Firefox, Safari, Edge). Si ho fas, es buidarà la teva cistella i s'oblidarà l'idioma triat; el web continuarà funcionant.",
      },
      { type: "h2", text: "6. Contacte i canvis" },
      {
        type: "p",
        text: "Si tens dubtes sobre aquesta política, escriu-nos a {{email}}. Podem actualitzar-la; la versió vigent és la publicada en aquesta pàgina.",
      },
    ],
  },

  condiciones: {
    title: "Condicions generals de venda",
    blocks: [
      { type: "p", text: "Darrera actualització: 22 de desembre de 2026." },
      { type: "h2", text: "1. Identificació del venedor" },
      {
        type: "p",
        text: "Venedor: {{legalName}}{{taxIdComma}}, amb domicili a {{address}}. Contacte: {{email}} · {{phone}}. Aquestes condicions regulen la compra de productes a {{domain}} i s'apliquen juntament amb l'[avís legal](/aviso-legal), la [política de privacitat](/privacidad) i la informació de [desistiment](/desistimiento). En fer una comanda declares haver-les llegit i acceptat.",
      },
      { type: "h2", text: "2. Qui pot comprar" },
      {
        type: "p",
        text: "Poden comprar les persones majors d'edat amb capacitat legal per contractar i amb adreça de lliurament dins l'àmbit d'enviament indicat a la clàusula 7.",
      },
      { type: "h2", text: "3. Productes" },
      {
        type: "p",
        text: "Venem oli d'oliva verge extra. A la fitxa de cada producte indiquem les característiques principals: denominació, varietat, origen, campanya i format. Les fotografies són il·lustratives; l'aspecte de l'envàs i el perfil sensorial de l'oli poden variar lleugerament entre campanyes per tractar-se d'un producte agrícola. Els productes s'ofereixen fins a exhaurir existències; si un producte no està disponible, t'ho indicarem abans de cobrar-lo o et reemborsarem l'import.",
      },
      { type: "h2", text: "4. Preus i impostos" },
      {
        type: "p",
        text: "Els preus es mostren en euros i inclouen l'IVA aplicable. Les despeses d'enviament es mostren per separat i es detallen a la cistella abans de pagar. El preu que pagues és el vigent en el moment de fer la comanda.",
      },
      { type: "h2", text: "5. Procés de compra i formalització del contracte" },
      {
        type: "ul",
        items: [
          "Afegeix els productes a la cistella i revisa la comanda (productes, quantitats, enviament i total).",
          "Introdueix les teves dades de contacte i de lliurament, i accepta aquestes condicions.",
          "Prem el botó de pagament: seràs redirigit a la passarel·la de pagament del banc.",
          "El contracte queda formalitzat quan el banc autoritza el pagament i reps el correu de confirmació de la comanda, que inclou el resum de la comanda i la factura.",
        ],
      },
      {
        type: "p",
        text: "El contracte se celebra en castellà o en català, a elecció del client, i s'arxiva al nostre sistema. Pots demanar-nos-en còpia escrivint a {{email}}. Abans de pagar pots corregir qualsevol error tornant enrere a la cistella.",
      },
      { type: "h2", text: "6. Mitjans de pagament" },
      {
        type: "p",
        text: "El pagament es processa de manera segura a la passarel·la de pagament de Banco de Sabadell (plataforma Redsys), amb autenticació reforçada (3D Secure) quan el teu banc l'exigeix. Els mitjans disponibles es mostren a la mateixa passarel·la. No emmagatzemem les dades de la teva targeta. El càrrec es fa en el moment de confirmar la comanda.",
      },
      { type: "h2", text: "7. Enviaments i lliurament" },
      {
        type: "ul",
        items: [
          "**Àmbit:** actualment només Espanya peninsular. No fem enviaments a les Illes Balears, Canàries, Ceuta, Melilla ni a l'estranger.",
          "**País d'enviament i devolució:** enviem des d'Espanya ({{address}}) i les devolucions es reben en aquesta mateixa adreça, a Espanya.",
          "**Despeses d'enviament:** {{shippingBase}} per comanda ({{shippingFar}} si la destinació és Andalusia, Galícia, Astúries o Extremadura) per a paquets de fins a 5 kg, més {{shippingStep}} per cada tram addicional de 5 kg (o fracció) del paquet. Les despeses es mostren sempre desglossades al carret abans de pagar i estan incloses en el total que es carrega a la teva targeta. De moment no oferim enviament gratuït.",
          "**Duanes, aranzels i impostos addicionals:** cap. Només venem amb lliurament a l'Espanya peninsular, per la qual cosa l'enviament no té tràmits duaners ni costos de duana; l'IVA ja està inclòs en els preus i en les despeses d'enviament.",
          "**Costos de devolució:** consulta la pàgina de [desistiment i devolucions](/desistimiento).",
          "**Termini de lliurament:** depèn de la disponibilitat del transportista i de la teva adreça. Tret de pacte en contra, mai no superarà els 30 dies naturals des de la celebració del contracte.",
          "**Transportista:** els enviaments es fan a través d'Envia (envia.com) i el transportista queda subjecte a disponibilitat. Rebràs per correu el número de seguiment quan la comanda surti.",
          "**Lliurament:** a l'adreça que indiquis. Si no hi ha ningú, el transportista deixarà avís o es posarà en contacte amb tu. Si la comanda no es pot lliurar per causes que et siguin imputables (adreça errònia, absència reiterada), podrem repercutir-te els costos d'un nou enviament.",
        ],
      },
      {
        type: "p",
        text: "**Revisa el paquet en rebre'l.** Si presenta danys visibles, indica-ho a l'albarà del transportista, fes una foto i avisa'ns com més aviat millor a {{email}} perquè puguem reclamar al transportista i reposar-te el producte.",
      },
      { type: "h2", text: "8. Dret de desistiment" },
      {
        type: "p",
        text: "Com a consumidor, tens dret a desistir del contracte en un termini de 14 dies naturals des de la recepció de la comanda, sense necessitat de justificació. Les condicions, les excepcions i el model de formulari són a la pàgina de [desistiment i devolucions](/desistimiento).",
      },
      { type: "h2", text: "9. Garantia legal de conformitat" },
      {
        type: "p",
        text: "Els productes estan coberts per la garantia legal de conformitat prevista al Text refós de la Llei general per a la defensa dels consumidors i usuaris. Si reps un producte que no s'ajusta al que has contractat (per exemple, un envàs defectuós o un oli en mal estat), contacta amb nosaltres a {{email}} i el repararem, substituirem, rebaixarem el preu o resoldrem el contracte segons correspongui. Tingues en compte que l'oli és un producte amb data de consum preferent, que s'ha de conservar en un lloc fresc, sec i protegit de la llum.",
      },
      { type: "h2", text: "10. Facturació" },
      {
        type: "p",
        text: "Emetem factura de cada comanda i te l'enviem per correu electrònic, en format PDF, juntament amb la confirmació. Acceptes rebre-la en format electrònic.",
      },
      { type: "h2", text: "11. Atenció al client i reclamacions" },
      {
        type: "p",
        text: "Per a qualsevol consulta, incidència o reclamació pots escriure'ns a {{email}} o trucar-nos al {{phone}}. Disposem de fulls de reclamació.",
      },
      { type: "h2", text: "12. Força major" },
      {
        type: "p",
        text: "No serem responsables de retards o incompliments causats per circumstàncies fora del nostre control raonable (vagues, inclemències, incidències greus del transport, collites afectades, etc.). En aquest cas t'informarem i, si ho prefereixes, podràs cancel·lar la comanda i recuperar l'import.",
      },
      { type: "h2", text: "13. Protecció de dades" },
      {
        type: "p",
        text: "Tractem les teves dades segons la nostra [política de privacitat](/privacidad).",
      },
      { type: "h2", text: "14. Modificació de les condicions" },
      {
        type: "p",
        text: "Podem modificar aquestes condicions. S'aplicarà a cada comanda la versió vigent en el moment de fer-la.",
      },
      { type: "h2", text: "15. Legislació i jurisdicció" },
      {
        type: "p",
        text: "Aquestes condicions es regeixen per la legislació espanyola. Si ets consumidor, seran competents els jutjats i tribunals del teu domicili, conforme a la normativa aplicable.",
      },
    ],
  },

  desistimiento: {
    title: "Dret de desistiment i devolucions",
    blocks: [
      { type: "p", text: "Darrera actualització: 22 de desembre de 2026." },
      { type: "h2", text: "El teu dret" },
      {
        type: "p",
        text: "Si ets consumidor, tens dret a desistir d'aquest contracte en un termini de 14 dies naturals sense necessitat de justificació. El termini venç 14 dies naturals després del dia en què tu, o un tercer que designis (diferent del transportista), adquiriu la possessió material dels béns. Si la comanda es lliura en enviaments separats, el termini es compta des de la recepció de l'últim bé.",
      },
      { type: "h2", text: "Com exercir-lo" },
      {
        type: "p",
        text: "Per exercir el dret de desistiment has de notificar-nos-ho mitjançant una declaració inequívoca (per exemple, un correu electrònic) a {{legalName}}, {{address}}, {{email}}. Pots fer servir el model de formulari de més avall, tot i que no és obligatori. Per complir el termini n'hi ha prou amb enviar la comunicació abans que venci. Et confirmarem la recepció per correu.",
      },
      { type: "h2", text: "Devolució del producte" },
      {
        type: "ul",
        items: [
          "Ens has de tornar els béns sense demora indeguda i, en qualsevol cas, en un termini màxim de 14 dies naturals des que ens comuniquis la teva decisió.",
          "**Els costos directes de devolució van a càrrec del consumidor**, és a dir, el que et cobri el transportista o el servei postal que triïs per enviar-nos el producte. No cobrem cap import addicional (ni despeses de gestió, ni duanes, que no existeixen en enviaments dins d'Espanya). Abans d'enviar-lo, escriu-nos perquè t'indiquem com fer-ho.",
          "**Adreça i país de devolució:** el producte es retorna a {{legalName}}, {{address}} (Espanya). Només acceptem devolucions enviades des de l'Espanya peninsular, que és l'únic àmbit en el qual venem.",
          "Si el producte arriba danyat o no és conforme, **els costos de devolució i de reposició van a càrrec nostre** (vegeu més avall).",
          "Embala bé el producte (és de vidre o va en caixa amb aixeta) i conserva l'envàs original. Respons de la disminució de valor dels béns resultant d'una manipulació diferent de la necessària per comprovar-ne la naturalesa i el funcionament.",
        ],
      },
      { type: "h2", text: "Reemborsament" },
      {
        type: "ul",
        items: [
          "Et reemborsarem tots els pagaments rebuts, incloses les despeses d'enviament estàndard del lliurament inicial, sense demora indeguda i com a màxim 14 dies naturals des que ens informis de la teva decisió.",
          "Podem retenir el reemborsament fins que hàgim rebut els béns o fins que presentis una prova de la devolució, segons quina condició es compleixi primer.",
          "Farem servir el mateix mitjà de pagament que vas emprar en la compra, sense cost addicional per a tu. Si vas triar un tipus de lliurament més car que l'estàndard, no reemborsem el cost addicional.",
        ],
      },
      { type: "h2", text: "Excepcions" },
      {
        type: "p",
        text: "D'acord amb l'article 103 del Text refós de la Llei general per a la defensa dels consumidors i usuaris, no hi ha dret de desistiment, entre altres casos, en els béns precintats que no siguin aptes per ser retornats per raons de protecció de la salut o d'higiene i que hagin estat desprecintats després del lliurament. Per això **no podem acceptar la devolució d'ampolles o caixes obertes, desprecintades o ja començades.**",
      },
      { type: "h2", text: "Producte danyat o no conforme" },
      {
        type: "p",
        text: "Això no és un desistiment: si el producte arriba trencat, en mal estat o no és el que vas demanar, escriu-nos a {{email}} amb una foto i te'l reposarem o reemborsarem sense cost per a tu. Consulta la garantia legal a les [condicions de venda](/condiciones).",
      },
      { type: "h2", text: "Model de formulari de desistiment" },
      { type: "p", text: "(Només cal emplenar i enviar aquest formulari si voleu desistir del contracte.)" },
      {
        type: "form",
        lines: [
          "A l'atenció de {{legalName}}, {{address}}, {{email}}:",
          "Pel present us comunico que desisteixo del meu contracte de venda del bé següent: ______________________",
          "Comanda del / rebuda el (*): ______________________",
          "Nom del consumidor: ______________________",
          "Domicili del consumidor: ______________________",
          "Signatura del consumidor (només si aquest formulari es notifica en paper): ______",
          "Data: ______________________",
        ],
        note: "(*) Ratlleu el que no correspongui.",
      },
    ],
  },
};
