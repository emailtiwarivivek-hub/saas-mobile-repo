export type PortalProfile = {
  person_id: string;
  tenant_id: string;
  business: string;
  vertical: string;
  currency: string;
  timezone: string;
  kind: string;
  name: string;
  relation: 'self' | 'guardian';
};
export type PortalMe = { email: string; profiles: PortalProfile[] };
export type ID = string;
export type DateOnly = string;
export type Timestamp = string;
export type LocalTime = string;

export type RequestInput = {
  category: string;
  subject: string;
  body: string;
  ref_number?: string | null;
  date_from?: DateOnly | null;
  date_to?: DateOnly | null;
  teacher?: string | null;
};
export type HelpRequest = RequestInput & {
  id: ID;
  number: number;
  status: 'open' | 'resolved';
  created_at: Timestamp;
  reply: string | null;
  replied_at: Timestamp | null;
  /** Missing from servers that can't cancel a request yet. */
  cancelled_at?: Timestamp | null;
};
export type Requests = { categories?: string[]; requests?: HelpRequest[] };

type ShipmentEvent = { status: string; at: Timestamp };

export type OrderSummary = {
  note?: string | null;
  outlet?: string | null;
  cancel_reason?: string | null;
  rating?: number | null; // 1-5 once rated
  track_token?: string; // The order's tracking and feedback link token
  number: number;
  status: 'placed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  subtotal?: number; // Before discount and tax
  discount?: number;
  tax?: number;
  total: number;
  to_pay?: number; // Total minus the meal allowance and points used
  payment_mode?: 'cash' | 'card' | 'upi' | 'wallet' | 'account' | 'online';
  created_at: Timestamp;
  items: {
    name: string;
    qty: number;
    line_total: number;
    free_qty: number;
    options: string | null; // Selected option names, comma-separated
    item_id?: ID;
    option_ids?: ID[];
  }[];
};

export type Due = { id?: ID; number: number; title: string; amount: number; due_on: DateOnly };
export type StayCharge = { stay_id: ID; number: number; created_at: Timestamp; amount: number };

export type GymClass = {
  class_id: ID;
  on_date: DateOnly;
  name: string;
  starts_at: LocalTime;
  minutes: number;
  capacity: number;
  trainer: string | null;
  site: string | null;
  booked?: number; // Bookings so far, including the customer's own
};

export type Lesson = {
  weekday: number; // Monday = 1, Sunday = 7
  starts_at: LocalTime;
  ends_at: LocalTime;
  subject: string;
  teacher: string | null;
  room: string | null;
};

export type Notice = {
  id: ID;
  title: string;
  body: string;
  kind: 'info' | 'event' | 'urgent';
  event_on: DateOnly | null;
  published_at: Timestamp;
};
export type Homework = {
  id: ID;
  subject: string;
  title: string;
  details: string | null;
  set_on: DateOnly;
  due_on: DateOnly;
  done: boolean;
};
/** A customer's own table booking. */
export type TableBooking = {
  id: ID;
  site: string;
  starts_at: Timestamp;
  minutes: number;
  guests: number;
  note: string | null;
  table: string | null;
};
export type TableBookingInput = { site_id: ID; on_date: DateOnly; time: LocalTime; guests: number; note?: string };
export type ExerciseSet = { reps: number; weight_kg: number | null };
export type Workout = {
  id: ID;
  on_date: DateOnly;
  title: string;
  minutes: number | null;
  note: string | null;
  exercises: { name: string; sets: ExerciseSet[] }[];
};
/** id is made on the phone, so sending the same workout twice saves it once. */
export type WorkoutInput = Workout;
export type Fitness = { workouts: Workout[]; body_weights: { on_date: DateOnly; kg: number }[] }; // Newest workouts first; weights oldest first
export type Pass = {
  payload: string; // The text inside the QR code
  pass_code: string;
  name: string;
  kind: string;
  plan_label: string;
  valid_sites: string[] | null;
  expires_at: Timestamp;
  refresh_seconds: number;
};

export type Home = {
  online_payment_available?: boolean; // Dues, wallet top-ups and food orders can be paid online
  notices?: Notice[]; // Newest first
  homework?: Homework[]; // School student: due soonest first, plus the last 14 days
  table_bookings?: TableBooking[]; // Cafe and restaurant: upcoming, soonest first
  booking_sites?: { id: ID; name: string }[]; // Sites that take table bookings

  // Food
  wallet_balance?: number;
  spend_by_month?: { month: string; amount: number }[]; // Café and restaurant: last 6 months as YYYY-MM, this month last
  spend_by_day?: { day: DateOnly; amount: number }[];
  wallet_transactions?: {
    id: ID;
    kind: string;
    amount: number;
    balance_after?: number;
    note?: string | null;
    created_at: Timestamp;
  }[];
  points_balance?: number;
  points_transactions?: {
    id: ID;
    kind: string;
    points: number;
    balance_after?: number;
    note?: string | null;
    created_at: Timestamp;
  }[];
  plan_starts_on?: DateOnly;
  plan_ends_on?: DateOnly;
  plan_meals?: { number: string; created_at: Timestamp; period: string; outlet: string }[];
  orders?: OrderSummary[]; // Latest 10

  // Gym member
  membership?: {
    plan_name: string;
    starts_on: DateOnly;
    ends_on: DateOnly;
    status: 'upcoming' | 'active' | 'frozen' | 'ended';
  };
  dues?: Due[]; // amount is the unpaid balance
  checkins?: { id: ID; at: Timestamp; site: string | null }[]; // Latest 20
  visits_by_week?: { week: DateOnly; visits: number }[]; // Last 8 weeks, Monday first, this week last
  class_bookings?: (GymClass & { id: ID })[]; // id is the cancellation ID
  classes?: GymClass[]; // Bookable occurrences in the next 7 days

  // School student, including guardian access
  class_name?: string;
  timetable_today?: Lesson[];
  timetable_week?: Lesson[];
  attendance?: {
    days: { on_date: DateOnly; status: 'present' | 'absent' | 'late' | 'leave' }[];
    pct: number;
  };
  fees_due?: Due[];
  fee_schedules?: { title: string; amount: number; next_due_on: DateOnly; every_months: number }[];
  exam_marks?: {
    exam: string;
    subject: string;
    marks: number | null;
    absent: boolean;
    max_marks: number;
    pass_marks: number;
  }[];

  // Hotel guest or resident
  stays?: {
    id: ID;
    room: string;
    check_in: Timestamp;
    check_out: Timestamp | DateOnly | null; // A plain date while it is only planned
    status: 'current' | 'upcoming';
    bill: number; // Room nights and food charged to the room
    room_total?: number; // The room nights in the bill
  }[];
  room_orders?: OrderSummary[]; // Latest 10 room orders
  stay_charges?: StayCharge[]; // Also returned for hospital patients

  // Hospital patient
  admission?: { id: ID; started_at: Timestamp; bed: string; ward: string | null; bill: number };
  diet_plan?: {
    diet_type?: string | null;
    consistency?: string | null;
    calories?: number | null;
    protein_g?: number | null;
    fluid_ml?: number | null;
    allergies?: string | null;
    notes?: string | null;
  } | null;
  prescriptions?: {
    medicine: string;
    notes: string | null;
    dose: string;
    route: string;
    times: string[]; // HH:MM
    food: string;
    starts_on: DateOnly;
    ends_on: DateOnly | null;
  }[];
  bills?: { number: number; title: string; amount: number; due: number; due_on: DateOnly }[];

  // Logistics customer
  shipments?: {
    number: number;
    status: string;
    track_token: string;
    latest_event: ShipmentEvent | null;
    events?: ShipmentEvent[];
    created_at?: string | null;
    due_on?: DateOnly | null;
    delivered_at?: string | null;
    contents?: string | null;
    pieces?: number | null;
    weight_kg?: number | null;
    receiver_name?: string | null;
    drop_address?: string | null;
    drop_pincode?: string | null;
    hub?: string | null;
    hub_city?: string | null;
  }[]; // Latest 20
  shipments_by_month?: { month: string; delivered: number; total: number }[];

  // Shared customer details
  personal_info?: {
    name: string;
    code?: string | null;
    phone?: string | null;
    email?: string | null;
    site?: string | null;
    group?: string | null;
  };
};

export type Menu = {
  outlets: {
    outlet_id: ID;
    org: string;
    vertical: string;
    currency: string;
    timezone: string;
    site: string;
    outlet: string;
    location: string | null;
    location_kind: string | null;
    payment_mode: 'account' | 'cash';
    channel: 'app';
    open: boolean;
    banners: { title: string; body: string | null; coupon_code: string | null }[];
    items: {
      id: ID;
      name: string;
      category: string;
      price: number;
      tax_pct: number;
      available: boolean;
      tags: string[];
      meal_period_ids: ID[];
      popular: boolean;
      rating: number | null;
      reviews: number;
      groups: {
        id: ID;
        name: string;
        required: boolean;
        multiple: boolean;
        options: { id: ID; name: string; price_delta: number }[];
      }[];
    }[];
    pages: { id: ID; title: string; body: string; is_terms: boolean }[];
    periods: {
      id: ID;
      name: string;
      starts_at: LocalTime;
      ends_at: LocalTime;
      days: string[];
      is_active: boolean;
    }[];
    fields: {
      key: string;
      label: string;
      type: 'text' | 'number' | 'email' | 'select' | 'textarea';
      options: string[];
      is_required: boolean;
      sort_order: number;
    }[];
  }[];
};

export type PlaceOrderRequest = {
  outlet_id: ID;
  request_id: string;
  items: { item_id: ID; qty: number; option_ids?: ID[] }[];
  note?: string;
  coupon_code?: string;
  fields?: Record<string, string>; // Menu field key → answer
  agree_terms?: boolean;
  pay_with?: 'wallet'; // Left out: at the counter, or online once the order is placed
};

export type PlaceOrderResponse = { number: number; total: number; token: string };
