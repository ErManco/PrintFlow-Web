export const temasAyuda = [
  {
    titulo: "Diseñar una playera",
    preguntas: [
      {
        titulo: "¿Cómo creo y acomodo mi diseño?",
        pasos: [
          "Abre el editor y elige el corte y el color de la playera.",
          "En Diseño, añade texto, una imagen, una figura o un estampado. Selecciona su capa para moverla o cambiar su tamaño.",
          "Usa Vista 3D para girar la playera y revisar cómo quedó.",
        ],
        enlace: ["/personalizar", "Abrir el editor"],
      },
      {
        titulo: "¿Por qué no se carga mi imagen?",
        pasos: [
          "El editor acepta archivos PNG, JPG y WebP de hasta 2 MB.",
          "Si tu archivo pesa más, reduce su tamaño y vuelve a subirlo.",
        ],
        enlace: ["/personalizar", "Volver al editor"],
      },
    ],
  },
  {
    titulo: "Cotizaciones y propuestas",
    preguntas: [
      {
        titulo: "¿Cómo solicito una cotización?",
        pasos: [
          "En el editor, agrega al menos un elemento a tu diseño.",
          "Abre Cotización, elige la talla y la cantidad, y envía tu solicitud. Inicia sesión si la página te lo pide.",
          "Abre el pedido en Mis pedidos para ver el precio cuando esté listo o escribirle al diseñador.",
        ],
        enlace: ["/personalizar", "Crear mi diseño"],
      },
      {
        titulo: "¿Cómo acepto un diseño nuevo?",
        pasos: [
          "Abre tu cotización en Mis pedidos y busca la imagen de la propuesta en el chat.",
          "Pulsa Usar este diseño y luego Confirmar diseño. Puedes revisarlo desde Ver diseño vigente.",
          "Para pagar, elige un método de pago cuando el precio aparezca en el detalle de la cotización.",
        ],
        enlace: ["/mis-pedidos", "Ver mis pedidos"],
      },
    ],
  },
  {
    titulo: "Compras y pagos",
    preguntas: [
      {
        titulo: "¿Cómo compro una playera del catálogo?",
        pasos: [
          "Abre el producto en el catálogo, selecciona una talla disponible y agrégalo al carrito.",
          "Revisa el carrito y pulsa Proceder al Pago para elegir cómo pagar.",
        ],
        enlace: ["/catalogo", "Ir al catálogo"],
      },
      {
        titulo: "¿Qué hago si el pago falla o sigue pendiente?",
        pasos: [
          "Revisa el estado del pedido en Mis pedidos y comprueba si tu método de pago registró un cargo.",
          "Si ves un cargo y el pedido sigue pendiente, habla con soporte e indica el número de pedido. Evita pagar de nuevo mientras el equipo revisa el caso.",
        ],
        enlace: ["/mis-pedidos", "Revisar el pedido"],
      },
    ],
  },
  {
    titulo: "Seguimiento de pedidos",
    preguntas: [
      {
        titulo: "¿Dónde veo el estado de mi pedido?",
        pasos: [
          "Inicia sesión y abre Mis pedidos. La columna Estado muestra en qué etapa está tu pedido.",
          "Abre el detalle si quieres ver la conversación o consultar al equipo sobre ese pedido.",
        ],
        enlace: ["/mis-pedidos", "Ver mis pedidos"],
      },
      {
        titulo: "¿Dónde escribo por un pedido en particular?",
        pasos: [
          "Abre el pedido desde Mis pedidos y escribe en Comunicación del Pedido.",
          "Si el pedido no aparece o su chat está cerrado, usa el soporte en vivo e incluye el número de pedido si lo tienes.",
        ],
        enlace: ["/mis-pedidos", "Buscar mi pedido"],
      },
    ],
  },
  {
    titulo: "Cuenta y acceso",
    preguntas: [
      {
        titulo: "¿Cómo creo una cuenta?",
        pasos: [
          "Completa el formulario de registro. Si se te pide confirmar tu cuenta, revisa tu correo y sigue el enlace.",
          "Luego inicia sesión para comprar, cotizar o consultar tus pedidos.",
        ],
        enlace: ["/registro", "Crear cuenta"],
      },
      {
        titulo: "¿Qué hago si no puedo iniciar sesión?",
        pasos: [
          "Comprueba que estés usando el correo con el que te registraste. Si falta confirmar la cuenta, busca el correo de confirmación en tu bandeja y en spam.",
          "Si sigues sin acceso, usa el formulario de Contacto para explicar el problema.",
        ],
        enlace: ["/contacto", "Ir a Contacto"],
      },
    ],
  },
];
