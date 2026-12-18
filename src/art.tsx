/** Our own 3D objects in glossy black, white and chrome, made by scripts/render-art.py. Each is a whole object on a clear square. */
import { Image } from 'react-native';

const objects = {
  bag: require('../assets/art/bag.webp'),
  bell: require('../assets/art/bell.webp'),
  bill: require('../assets/art/bill.webp'),
  books: require('../assets/art/books.webp'),
  calendar: require('../assets/art/calendar.webp'),
  cup: require('../assets/art/cup.webp'),
  cutlery: require('../assets/art/cutlery.webp'),
  dumbbell: require('../assets/art/dumbbell.webp'),
  medicine: require('../assets/art/medicine.webp'),
  parcel: require('../assets/art/parcel.webp'),
  pin: require('../assets/art/pin.webp'),
  star: require('../assets/art/star.webp'),
  tick: require('../assets/art/tick.webp'),
  ticket: require('../assets/art/ticket.webp'),
  wallet: require('../assets/art/wallet.webp'),
};
export type ArtName = keyof typeof objects;

/** Decoration only: screen readers skip it. */
export function Art({ name, size }: { name: ArtName; size: number }) {
  return <Image source={objects[name]} style={{ width: size, height: size }} resizeMode="contain" fadeDuration={0}
    accessible={false} importantForAccessibility="no" aria-hidden />;
}
