/** The app's line icons, one thin stroke. The names are from the filled set these replaced. */
import { BedDouble, Bell, BookOpen, Calendar, Dumbbell, House, MessageCircle, Package, Pill, ReceiptText, Truck, User, Utensils, Wallet, type LucideIcon } from 'lucide-react-native';

const line = (Icon: LucideIcon) => function LineIcon({ size = 24, color }: { size?: number; color?: string }) {
  return <Icon size={size} color={color} strokeWidth={1.5} />;
};

export const SolidHome = line(House);
export const SolidBox = line(Package);
export const SolidUser = line(User);
export const SolidTruck = line(Truck);
export const SolidBell = line(Bell);
export const SolidFood = line(Utensils);
export const SolidReceipt = line(ReceiptText);
export const SolidCalendar = line(Calendar);
export const SolidWallet = line(Wallet);
export const SolidDumbbell = line(Dumbbell);
export const SolidBook = line(BookOpen);
export const SolidPill = line(Pill);
export const SolidBed = line(BedDouble);
export const SolidChat = line(MessageCircle);
