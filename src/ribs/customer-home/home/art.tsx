/** The object that stands for each business. */
import { Art, type ArtName } from '../../../art';
import type { Layout } from '../../../verticals';

const art: Partial<Record<Layout, ArtName>> = { food: 'cup', hotel: 'bell', gym: 'dumbbell', school: 'books', hospital: 'medicine', logistics: 'parcel' };

export function BusinessArt({ layout, width }: { layout: Layout; width: number }) {
  const name = art[layout];
  return name ? <Art name={name} size={width} /> : null;
}
