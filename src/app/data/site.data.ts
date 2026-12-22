import { PaymentMethod } from '../core/models';

/* datos tomados de hidroeden.com; lo que falta se confirma con Clinton uwu */
export const SITE = {
  name: 'HidroEden',
  city: 'Satipo',
  region: 'Satipo, Junín · Perú',
  founder: 'Clinton Sagarvinaga',
  founderRole: 'Fundador y gerente',
  phone: '954 116 275',
  phoneIntl: '+51 954 116 275',
  motto: 'Nuevos comienzos, las mismas raíces.',
};

export const WHATSAPP_NUMBER = '51954116275';

/* pagos: solo Yape y Plin. Los QR oficiales van en public/img (los da Clinton desde cada app) ✿ */
export const PAYMENT = {
  holder: 'Clinton Sagarvinaga',
  proofPhone: '954 116 275',
  methods: {
    yape: { label: 'Yape', number: '954 116 275', qr: 'img/qr-yape.png', app: 'Yape' },
    plin: { label: 'Plin', number: '954 116 275', qr: 'img/qr-plin.png', app: 'tu app con Plin' },
  } as Record<PaymentMethod, { label: string; number: string; qr: string; app: string }>,
};

export const FAQS = [
  {
    q: '¿Qué es una lechuga hidropónica?',
    a: 'Es una lechuga que crece con sus raíces en agua con nutrientes, en lugar de tierra. Así llega más limpia a tu mesa y se cultiva con un uso cuidadoso del agua.',
  },
  {
    q: '¿Cómo hago mi pedido?',
    a: 'Agrega tus lechugas al carrito, completa tus datos y elige Yape o Plin. Te mostramos el QR y el monto; pagas, finalizas la compra y nos envías tu constancia por WhatsApp.',
  },
  {
    q: '¿Cómo pago?',
    a: 'Con Yape o Plin. Al finalizar tu pedido verás el QR, el número y el monto exacto. Validamos tu pago cuando recibimos tu constancia por WhatsApp.',
  },
  {
    q: '¿Puedo pedir boleta o factura?',
    a: 'Sí. Al procesar tu pedido eliges “Sin comprobante”, “Boleta” o “Factura” y nos dejas tu DNI o RUC.',
  },
  {
    q: '¿Tendrán otras hortalizas?',
    a: 'Sí, estamos preparando más hortalizas hidropónicas. Déjanos tu correo y te avisamos apenas salgan.',
  },
];
