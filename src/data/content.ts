export type Lang = "es" | "en";

export const content = {
  es: {
    lang: "es" as Lang,
    meta: {
      title: "Carmen & José María · Nuestra boda",
      description: "Toda la información de la boda de Carmen y José María.",
    },
    nav: {
      home: "Inicio",
      ceremonia: "Ceremonia",
      celebracion: "Celebración",
      listaBodas: "Lista de bodas",
      confirmar: "Confirmar",
      informacion: "Información",
      contacto: "Contacto",
    },
    hero: {
      couple: "Carmen & José María",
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
      // TODO: IBAN real. Se puede poner desde /admin/contenido sin tocar el código.
      iban: "ESXX XXXX XXXX XXXX XXXX XXXX",
      copy: "Copiar IBAN",
      copied: "Copiado",
    },
    confirmar: {
      eyebrow: "RSVP",
      heading: "Confirmación de asistencia",
      // {fecha} se sustituye por la fecha límite que se pone en /admin/contenido.
      // TODO: mientras no haya fecha límite se muestra bodyNoDeadline.
      body: "Os agradeceríamos que confirmaseis vuestra asistencia antes del {fecha} para poder organizar todos los detalles de nuestro gran día.",
      bodyNoDeadline: "Os agradeceríamos que confirmaseis vuestra asistencia lo antes posible para poder organizar todos los detalles de nuestro gran día.",
      fields: {
        guest: "Invitado principal",
        name: "Nombre y apellidos",
        allergies: "Alergias, intolerancias o menú especial",
        allergiesPlaceholder: "Indícanos cualquier alergia, intolerancia o menú especial",
        attending: "Confirmación de asistencia",
        attendingYes: "Sí, asistiré",
        attendingNo: "No podré asistir",
        message: "Información adicional",
        messagePlaceholder: "Si hay cualquier otra información que quieras compartir con nosotros, puedes indicarla aquí.",
        submit: "Enviar confirmación",
      },
      success: "¡Gracias! Hemos recibido vuestra confirmación.",
      error: "Algo ha fallado al enviar el formulario. Probad de nuevo en un momento.",
    },
    informacion: {
      eyebrow: "Preguntas frecuentes",
      heading: "Información útil",
      // Una pregunta con la respuesta vacía no se muestra en la web.
      // {fecha} = fecha límite para confirmar (se pone en el panel); answerNoDeadline se usa mientras no la haya.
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
        { name: "José María", phone: "" },
      ],
    },
    footer: {
      monogram: "C & JM",
      closing: "Estamos deseando celebrarlo con vosotros.",
      signature: "Carmen & José María",
      place: "Madrid · 27 noviembre 2027",
      backToTop: "Volver al inicio",
    },
  },
  en: {
    lang: "en" as Lang,
    meta: {
      title: "Carmen & José María · Our wedding",
      description: "Everything you need to know about Carmen and José María's wedding.",
    },
    nav: {
      home: "Home",
      ceremonia: "Ceremony",
      celebracion: "Celebration",
      listaBodas: "Gift list",
      confirmar: "RSVP",
      informacion: "Information",
      contacto: "Contact",
    },
    hero: {
      couple: "Carmen & José María",
      eyebrow: "Madrid",
      weddingDate: "2027-11-27T18:00:00+01:00",
      dateText: "27 · November · 2027",
      cta: "RSVP",
      discover: "Discover",
      discoverLabel: "Scroll down to the ceremony",
    },
    ceremonia: {
      eyebrow: "Our wedding",
      heading: "Ceremony",
      venue: "Iglesia del Santo Cristo de la Salud",
      address: "Calle de Ayala, 12 · Madrid",
      time: "6:00 pm",
      imageAlt: "Watercolour of the façade of the Iglesia del Santo Cristo de la Salud",
      mapCta: "View on Google Maps",
      mapQuery: "Iglesia del Santo Cristo de la Salud, Calle de Ayala 12, Madrid",
    },
    celebracion: {
      eyebrow: "Our wedding",
      heading: "Celebration",
      venue: "Casino de Madrid",
      address: "Calle de Alcalá, 15 · Madrid",
      imageAlt: "Watercolour of the façade of the Casino de Madrid",
      mapCta: "View on Google Maps",
      mapQuery: "Casino de Madrid, Calle de Alcalá 15, Madrid",
    },
    listaBodas: {
      eyebrow: "Gift list",
      heading: "A gift",
      body: "Your presence is the best gift. If you'd also like to give us something, here is our account number. Thank you for joining us at the beginning of this new chapter.",
      iban: "ESXX XXXX XXXX XXXX XXXX XXXX",
      copy: "Copy IBAN",
      copied: "Copied",
    },
    confirmar: {
      eyebrow: "RSVP",
      heading: "Please confirm your attendance",
      // {fecha} is replaced with the deadline set in /admin/contenido.
      body: "We'd be grateful if you could confirm your attendance before {fecha} so we can organise every detail of our big day.",
      bodyNoDeadline: "We'd be grateful if you could confirm your attendance as soon as possible so we can organise every detail of our big day.",
      fields: {
        guest: "Main guest",
        name: "Full name",
        allergies: "Allergies, intolerances or special menu",
        allergiesPlaceholder: "Let us know about any allergy, intolerance or special menu",
        attending: "Attendance",
        attendingYes: "Yes, I'll be there",
        attendingNo: "I won't be able to attend",
        message: "Additional information",
        messagePlaceholder: "If there's anything else you'd like to share with us, you can add it here.",
        submit: "Send RSVP",
      },
      success: "Thank you! We've received your RSVP.",
      error: "Something went wrong sending the form. Please try again in a moment.",
    },
    informacion: {
      eyebrow: "Frequently asked questions",
      heading: "Useful information",
      items: [
        {
          question: "What time should I arrive at the ceremony?",
          answer: "The ceremony starts at 6:00 pm. We recommend arriving about 30 minutes early so you can get there calmly, find your seat and enjoy the start of the celebration.",
          answerNoDeadline: "",
        },
        {
          question: "When is the RSVP deadline?",
          answer: "We'd be grateful if you could confirm your attendance before {fecha} so we can organise every detail of our big day and send out the invitations.",
          answerNoDeadline: "We'd be grateful if you could confirm your attendance as soon as possible so we can organise every detail of our big day and send out the invitations.",
        },
        {
          question: "Is there parking?",
          answer: "",
          answerNoDeadline: "",
        },
        {
          question: "Can I tell you about allergies, special menus or dietary needs?",
          answer: "Of course. You can tell us about any allergy, intolerance, special menu or dietary need in the RSVP form.",
          answerNoDeadline: "",
        },
      ],
    },
    contacto: {
      eyebrow: "Contact",
      heading: "Need anything?",
      body: "If you have any questions before the wedding, we'll be happy to help.",
      people: [
        { name: "Carmen", phone: "" },
        { name: "José María", phone: "" },
      ],
    },
    footer: {
      monogram: "C & JM",
      closing: "We can't wait to celebrate with you.",
      signature: "Carmen & José María",
      place: "Madrid · 27 November 2027",
      backToTop: "Back to top",
    },
  },
} as const;

export function getContent(lang: Lang) {
  return content[lang];
}

