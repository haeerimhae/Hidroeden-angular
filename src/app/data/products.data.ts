import { Product } from '../core/models';

/* por ahora solo la lechuga; las nuevas hortalizas se agregan aquí ✿ */
export const PRODUCTS: Product[] = [
  {
    slug: 'lechuga-hidroponica',
    name: 'Lechuga hidropónica',
    short: 'Fresca, crocante y cultivada en agua en Satipo.',
    description:
      'Cultivamos nuestras lechugas con hidroponía: sus raíces crecen en agua con nutrientes, sin tierra. Así llegan limpias, crocantes y listas para tus ensaladas, sánguches y jugos verdes.',
    price: 2,
    unit: 'unidad',
    highlights: ['Cultivada sin tierra', 'Cosecha fresca en Satipo', 'Uso cuidadoso del agua'],
    available: true,
  },
];
