export type Vertical = 'cafeteria' | 'restaurant' | 'hotel' | 'gym' | 'school' | 'hospital' | 'logistics';
export type Live = 'Orders' | 'Check-ins';
export type TileSpec = { label: string; illustration: string; route: string };
export type VerticalConfig = {
  name: string; accent: string; tint: string; headline: [string, string]; tiles: TileSpec[];
  banner: { illustration: string; figure?: 'Sales today' | 'Check-ins today' }; live: Live | null;
};

const tile = (label: string, illustration: string, route: string): TileSpec => ({ label, illustration, route });
const reports = tile('Reports', '📊', 'reports');
const food = (name: string, illustration: string, tables: boolean): VerticalConfig => ({
  name, accent: '#1f6f50', tint: '#d9f2e3', headline: ['Every order,', 'on time.'],
  banner: { illustration, figure: 'Sales today' }, live: 'Orders',
  tiles: [tile('Orders', '🧾', 'orders'), tile('Kitchen', '🍳', 'orders'), tile('Menu', '📋', 'catalog'),
    ...(tables ? [tile('Tables', '🍽️', 'tables')] : []), tile('Stock', '📦', 'inventory'), reports],
});

const fallback: VerticalConfig = {
  name: 'Business', accent: '#000000', tint: '#eeeeee', headline: ['Your business,', 'at a glance.'],
  banner: { illustration: '🏢' }, live: null, tiles: [reports],
};

const verticals: Record<Vertical, VerticalConfig> = {
  cafeteria: food('Corporate cafeteria', '🥗', false), restaurant: food('Restaurant / café', '🍝', true),
  hotel: food('Hotel', '🛎️', true),
  gym: {
    name: 'Gym', accent: '#c2410c', tint: '#ffe4d2', headline: ['Every member,', 'checked in.'],
    banner: { illustration: '🏋️', figure: 'Check-ins today' }, live: 'Check-ins',
    tiles: [tile('Check-ins', '✅', 'checkins'), tile('Members', '🏋️', 'people'), tile('Memberships', '🪪', 'memberships'),
      tile('Dues', '💳', 'fees'), tile('Classes', '🧘', 'schedule'), reports],
  },
  school: {
    name: 'School', accent: '#1d4ed8', tint: '#dce6ff', headline: ['Every student,', 'accounted for.'],
    banner: { illustration: '🎒' }, live: null,
    tiles: [tile('Attendance', '📝', 'attendance'), tile('Fees', '💰', 'fees'), tile('Students', '🎒', 'people'),
      tile('Exams', '📚', 'exams'), tile('Timetable', '🗓️', 'timetable'), reports],
  },
  hospital: {
    name: 'Hospital', accent: '#0f766e', tint: '#d2f2ec', headline: ['Every patient,', 'cared for.'],
    banner: { illustration: '🏥' }, live: null,
    tiles: [tile('Wards', '🛏️', 'wards'), tile('Admissions', '🏥', 'wards'), tile('Pharmacy', '💊', 'medicines'),
      tile('Bills', '🧾', 'sales'), reports],
  },
  logistics: {
    name: 'Logistics', accent: '#4338ca', tint: '#e4dfff', headline: ['Every parcel,', 'delivered.'],
    banner: { illustration: '📦' }, live: null,
    tiles: [tile('Shipments', '📦', 'shipments'), tile('Drivers', '🚚', 'shipments'), tile('Vehicles', '🛻', 'vehicles'),
      tile('Cash on delivery', '💵', 'shipments'), reports],
  },
};

export function verticalConfig(key: string): VerticalConfig {
  return Object.prototype.hasOwnProperty.call(verticals, key) ? verticals[key as Vertical] : fallback;
}
