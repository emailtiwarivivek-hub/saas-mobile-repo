export type Business = { id: string; name: string; vertical: string };
export type Me = { tenant: Business; orgs: (Business & { role: string })[] };

const names: Record<string, string> = {
  cafeteria: 'Corporate cafeteria', restaurant: 'Restaurant / café', hospital: 'Hospital pharmacy',
  hotel: 'Hotel', school: 'School', gym: 'Gym / fitness club', logistics: 'Logistics / courier',
};
export const verticalName = (key: string) => names[key] ?? key;
