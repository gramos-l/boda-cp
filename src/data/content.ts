export const content = {
  meta: {
    title: "Carmen & Pepe · Nuestra boda",
    description: "Toda la información de la boda de Carmen y Pepe.",
  },
  nav: {
    home: "Inicio",
    ceremonia: "Ceremonia",
    celebracion: "Celebración",
    listaBodas: "Lista de bodas",
    recuerdos: "Recuerdos",
    confirmar: "Confirmar",
    informacion: "Información",
    contacto: "Contacto",
    // Botón destacado del menú, que lleva al formulario de confirmación.
    rsvpButton: "Confirmar asistencia",
  },
  hero: {
    couple: "Carmen & Pepe",
    eyebrow: "Madrid",
    weddingDate: "2027-11-27T18:00:00+01:00",
    dateText: "27 · Noviembre · 2027",
    cta: "Confirmar asistencia",
    discover: "Descubrir",
    discoverLabel: "Bajar a la ceremonia",
  },
  ceremonia: {
    eyebrow: "Nuestra boda",
    heading: "Ceremonia",
    venue: "Iglesia del Santo Cristo de la Salud",
    address: "Calle de Ayala, 12 · Madrid",
    time: "18:00h",
    imageAlt: "Acuarela de la fachada de la Iglesia del Santo Cristo de la Salud",
    mapCta: "Ver en Google Maps",
    mapQuery: "Iglesia del Santo Cristo de la Salud, Calle de Ayala 12, Madrid",
  },
  celebracion: {
    eyebrow: "Nuestra boda",
    heading: "Celebración",
    venue: "Casino de Madrid",
    address: "Calle de Alcalá, 15 · Madrid",
    imageAlt: "Acuarela de la fachada del Casino de Madrid",
    mapCta: "Ver en Google Maps",
    mapQuery: "Casino de Madrid, Calle de Alcalá 15, Madrid",
  },
  listaBodas: {
    eyebrow: "Lista de bodas",
    heading: "Un regalo",
    body: "Vuestra presencia es el mejor regalo. Si además queréis tener un detalle con nosotros, os dejamos por aquí nuestro número de cuenta. Gracias por acompañarnos en el comienzo de esta nueva etapa.",
    // TODO: IBAN real. Se puede poner desde el panel (Textos) sin tocar el código.
    iban: "ESXX XXXX XXXX XXXX XXXX XXXX",
    copy: "Copiar IBAN",
    copied: "Copiado",
  },
  recuerdos: {
    eyebrow: "Compartir recuerdos",
    heading: "Nuestro álbum",
    body: "Queremos ver la boda a través de vuestros ojos. Entrad en el álbum con vuestro nombre y un PIN de 4 cifras, y subid las fotos desde la galería del móvil o haced una al momento con la cámara. Hasta que liberemos el álbum, cada uno verá solo las suyas; después, podréis verlas todas.",
    qrHint: "Escanead el código con la cámara del móvil",
    qrAlt: "Código QR que abre el álbum de fotos",
    cta: "Ir al álbum",
  },
  confirmar: {
    eyebrow: "RSVP",
    heading: "Confirmación de asistencia",
    // TODO: fecha límite para confirmar (ej. «15 de octubre de 2027»). Se pone desde
    // el panel; {fecha} en los textos se sustituye por ella y, mientras esté vacía,
    // se usan las versiones «NoDeadline».
    deadline: "",
    body: "Os agradeceríamos que confirmaseis vuestra asistencia antes del {fecha} para poder organizar todos los detalles de nuestro gran día.",
    bodyNoDeadline: "Os agradeceríamos que confirmaseis vuestra asistencia lo antes posible para poder organizar todos los detalles de nuestro gran día.",
    // Las preguntas del formulario se editan en /admin/formulario.
    guest: "Invitado principal",
    submit: "Enviar confirmación",
    success: "¡Gracias! Hemos recibido vuestra confirmación.",
    error: "Algo ha fallado al enviar el formulario. Probad de nuevo en un momento.",
  },
  informacion: {
    eyebrow: "Preguntas frecuentes",
    heading: "Información útil",
    // Una pregunta con la respuesta vacía no se muestra en la web.
    // {fecha} = confirmar.deadline; answerNoDeadline se usa mientras no la haya.
    items: [
      {
        question: "¿A qué hora debo llegar a la ceremonia?",
        answer: "La ceremonia empieza a las 18:00h. Os recomendamos llegar unos 30 minutos antes para poder llegar con calma, encontrar vuestro sitio y disfrutar del inicio de la celebración.",
        answerNoDeadline: "",
      },
      {
        question: "¿Hasta cuándo puedo confirmar asistencia?",
        answer: "Os agradeceríamos que confirmaseis vuestra asistencia antes del {fecha} para poder organizar todos los detalles de nuestro gran día, así como proceder con el envío de las invitaciones.",
        answerNoDeadline: "Os agradeceríamos que confirmaseis vuestra asistencia lo antes posible para poder organizar todos los detalles de nuestro gran día, así como proceder con el envío de las invitaciones.",
      },
      {
        question: "¿Hay aparcamiento?",
        // TODO: falta saber si hay aparcamiento cerca de la iglesia y del Casino.
        answer: "",
        answerNoDeadline: "",
      },
      {
        question: "¿Puedo indicar alergias, menús especiales o necesidades alimentarias?",
        answer: "Por supuesto. Podréis indicarnos cualquier alergia, intolerancia, menú especial o necesidad alimentaria en el formulario de confirmación de asistencia.",
        answerNoDeadline: "",
      },
    ],
  },
  contacto: {
    eyebrow: "Contacto",
    heading: "¿Necesitas algo?",
    body: "Si tenéis cualquier duda antes de la boda, estaremos encantados de ayudaros.",
    // TODO: teléfonos. Mientras estén vacíos se muestra solo el nombre.
    people: [
      { name: "Carmen", phone: "" },
      { name: "Pepe", phone: "" },
    ],
  },
  footer: {
    monogram: "C & P",
    closing: "Estamos deseando celebrarlo con vosotros.",
    signature: "Carmen & Pepe",
    place: "Madrid · 27 noviembre 2027",
    backToTop: "Volver al inicio",
  },
} as const;
