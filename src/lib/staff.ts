import { verticalConfig, type StaffTab } from '../verticals';

export type StaffMe = {
  user: { id: string; name: string; email: string; role: 'owner' | 'admin' | 'manager' | 'staff'; custom_role: string | null;
    /** The screens a custom role opens; null = every one its role allows. */
    areas: string[] | null };
  tenant: { id: string; name: string; vertical: string; currency: string; timezone: string };
  orgs: { id: string; name: string; role: string }[];
};
export type StaffNotification = { id: string; title: string; body: string; link: string | null; at: string; read: boolean };
export type StaffNotifications = { unread: number; rows: StaffNotification[] };
export type InboxItem = { kind: string; severity: 'high' | 'medium' | 'low'; title: string; detail: string; site?: string; action: { href: string } };
export type Briefing = { weekday: string } & Partial<Record<'revenue_today' | 'revenue_last_week' | 'orders_today' | 'orders_last_week' | 'active_stays' | 'total_beds' |
  'pharmacy_sales_today' | 'pharmacy_bills_today' | 'checkins_today' | 'checkins_last_week' | 'active_memberships' | 'attendance_present' | 'attendance_marked' |
  'attendance_total' | 'shipments_out' | 'shipments_delivered_today', number>>;
export type Inbox = { briefing: Briefing; items: InboxItem[] };
export type Approval = { id: string; kind: string; summary: string; amount: number; requested_by_name: string | null; created_at: string };
export type StaffOrder = { id: string; number: number; status: string; total: number; outlet: string | null; person: string | null; customer_name: string | null;
  location: string | null; created_at: string; due_at: string; items: { name: string; qty: number }[] };
export type StockItem = { id: string; site_id: string; name: string; unit: string; on_hand: number; min_level: number; is_active: boolean };
export type Medicine = { id: string; name: string; strength: string | null; form: string | null; stock: number; reorder_level: number; is_active: boolean };
export type Site = { id: string; name: string; is_active?: boolean };
/** One line of the Stock tab, whether it came from the store room or the pharmacy. */
export type StockLine = { id: string; name: string; place: string; amount: number; minimum: number; unit: string; low: boolean };

// The same rules as the server's own low-stock alerts (api/jobs.go, api/inbox.go).
export const stockLines = (items: StockItem[], sites: Site[]): StockLine[] => {
  const open = new Map(sites.filter(site => site.is_active !== false).map(site => [site.id, site.name]));
  return items.filter(item => item.is_active && open.has(item.site_id)).map(item => ({
    id: item.id, name: item.name, place: open.get(item.site_id)!, amount: item.on_hand, minimum: item.min_level, unit: item.unit,
    low: item.min_level > 0 && item.on_hand <= item.min_level,
  })).sort(lowFirst);
};
export const medicineLines = (medicines: Medicine[]): StockLine[] => medicines.filter(medicine => medicine.is_active).map(medicine => ({
  id: medicine.id, name: medicine.name, place: [medicine.form, medicine.strength].filter(Boolean).join(' '), amount: medicine.stock,
  minimum: medicine.reorder_level, unit: '', low: medicine.stock <= medicine.reorder_level,
})).sort(lowFirst);
const lowFirst = (a: StockLine, b: StockLine) => Number(b.low) - Number(a.low) || a.name.localeCompare(b.name);

export const isManager = (me: StaffMe) => me.user.role !== 'staff';
export const opens = (me: StaffMe, area: string) => !me.user.areas || me.user.areas.includes(area);
export const seesInbox = (me: StaffMe) => isManager(me) && opens(me, 'overview');

const layoutOf = (me: StaffMe) => verticalConfig(me.tenant.vertical).layout;
export const isPharmacy = (me: StaffMe) => layoutOf(me) === 'hospital';
export function staffTabs(me: StaffMe): StaffTab[] {
  const food = ['food', 'hotel'].includes(layoutOf(me));
  const stock = isPharmacy(me) ? opens(me, 'pharmacy') : food && opens(me, 'inventory');
  return ['Today', ...(stock ? ['Stock' as const] : []), ...(food && opens(me, 'orders') ? ['Open orders' as const] : []), 'Alerts', 'Account'];
}
/** The tab that shows what a link into the web app points at, if this app has one. */
export function tabFor(link: string | null | undefined, tabs: StaffTab[]): StaffTab | undefined {
  const page = link?.split(/[/?#]/)[1];
  const tab = page === 'inventory' || page === 'medicines' ? 'Stock' : page === 'orders' ? 'Open orders' : undefined;
  return tab && tabs.includes(tab) ? tab : undefined;
}
