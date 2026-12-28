/* fotos REFERENCIALES de lechugas hidropónicas (Pexels, licencia libre). No son del cultivo de Hidroeden:
   cuando tengan fotos propias, cambien estas por las suyas ✿ */
export interface Photo {
  id: number;
  alt: string;
}

export const LETTUCE_PHOTOS: Photo[] = [
  { id: 6849628, alt: 'Lechuga verde y fresca de cerca en un cultivo hidropónico' },
  { id: 37363779, alt: 'Lechugas creciendo en un sistema hidropónico' },
  { id: 4199758, alt: 'Lechugas hidropónicas dentro de un invernadero' },
  { id: 34781893, alt: 'Lechugas hidropónicas en canales blancos al aire libre' },
  { id: 10837216, alt: 'Hojas verdes en un huerto hidropónico bajo el sol' },
  { id: 348689, alt: 'Lechugas hidropónicas en hileras' },
];

export const photoUrl = (p: Photo, width = 900) =>
  `https://images.pexels.com/photos/${p.id}/pexels-photo-${p.id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

export const photoPage = (p: Photo) => `https://www.pexels.com/photo/${p.id}/`;
