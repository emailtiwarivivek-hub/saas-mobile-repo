import type { ImageSourcePropType } from 'react-native';
import type { Layout } from './verticals';

/** Flat header illustrations, one per business type (assets/scenes, drawn by scenes.cjs). */
const scenes: Record<Exclude<Layout, 'empty'>, ImageSourcePropType> = {
  food: require('../assets/scenes/food.png'),
  hotel: require('../assets/scenes/hotel.png'),
  gym: require('../assets/scenes/gym.png'),
  school: require('../assets/scenes/school.png'),
  hospital: require('../assets/scenes/hospital.png'),
  logistics: require('../assets/scenes/logistics.png'),
};
export const sceneFor = (layout: Layout) => (layout === 'empty' ? scenes.food : scenes[layout]);
