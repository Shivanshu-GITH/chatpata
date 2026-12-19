// Checkout rules that don't depend on React: addresses, delivery slots,
// payment method metadata and the order snapshot shown on the success screen.

import { COD_LIMIT, type Totals } from './pricing'

export type PayMethod = 'upi' | 'card' | 'netbanking' | 'cod'

export const PAY_METHODS: { id: PayMethod; label: string; hint: string }[] = [
  { id: 'upi', label: 'UPI', hint: 'GPay, PhonePe, Paytm or a UPI ID' },
  { id: 'card', label: 'Card', hint: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', label: 'Net banking', hint: 'All major banks' },
  { id: 'cod', label: 'Cash on delivery', hint: 'Pay when it arrives' },
]

export function codAvailable(payable: number): boolean {
  return payable < COD_LIMIT
}

// ---- Addresses --------------------------------------------------------------

export type AddressKind = 'Home' | 'Work' | 'Other'

export interface Address {
  id: string
  name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pincode: string
  kind: AddressKind
}

export type AddressInput = Omit<Address, 'id'>
export type AddressErrors = Partial<Record<keyof AddressInput, string>>

export const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
]

/** Mock saved addresses. Made-up people and places. */
export const SEED_ADDRESSES: Address[] = [
  {
    id: 'home',
    name: 'Aarav Sharma',
    phone: '9876543210',
    line1: 'Flat 304, Gulmohar Residency',
    line2: 'Sector 62',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pincode: '201309',
    kind: 'Home',
  },
  {
    id: 'work',
    name: 'Aarav Sharma',
    phone: '9876543210',
    line1: '5th floor, Tower B, Logix Park',
    line2: 'Sector 16A, Film City',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pincode: '201301',
    kind: 'Work',
  },
]

export function addressErrors(a: AddressInput): AddressErrors {
  const errors: AddressErrors = {}
  if (!/^[a-zA-Z][a-zA-Z .']{1,}$/.test(a.name.trim())) errors.name = 'Enter the full name, letters only.'
  if (!/^[6-9]\d{9}$/.test(a.phone.trim())) errors.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'
  if (!/^[1-9]\d{5}$/.test(a.pincode.trim())) errors.pincode = 'Pincodes have 6 digits and don’t start with 0.'
  if (a.line1.trim().length < 5) errors.line1 = 'Add the house number and building or street.'
  if (a.city.trim().length < 2) errors.city = 'Enter the city.'
  if (!STATES.includes(a.state)) errors.state = 'Choose a state.'
  return errors
}

export function formatAddress(a: Address): string {
  return [a.line1, a.line2, a.city].filter(Boolean).join(', ') + `, ${a.state} ${a.pincode}`
}

// ---- Delivery slots ---------------------------------------------------------

export interface Slot {
  id: string
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  dayLabel: string
  window: string
}

export const SLOT_WINDOWS = ['8 AM – 12 PM', '12 PM – 4 PM', '4 PM – 8 PM']

function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Snacks are packed fresh, so the earliest slot is tomorrow. */
export function deliverySlots(now: Date, days = 3): Slot[] {
  const slots: Slot[] = []
  for (let i = 1; i <= days; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const dayLabel =
      i === 1 ? 'Tomorrow' : day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
    SLOT_WINDOWS.forEach((window, w) => {
      slots.push({ id: `${localDate(day)}-${w}`, date: localDate(day), dayLabel, window })
    })
  }
  return slots
}

export function formatSlotDate(slot: Slot): string {
  const [y, m, d] = slot.date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

// ---- Payment options --------------------------------------------------------

export const QUICK_BANKS = ['SBI', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank']

export const ALL_BANKS = [
  ...QUICK_BANKS,
  'Bank of Baroda',
  'Bank of India',
  'Canara Bank',
  'Federal Bank',
  'IDFC FIRST Bank',
  'Indian Bank',
  'IndusInd Bank',
  'Punjab National Bank',
  'Union Bank of India',
  'Yes Bank',
]

/**
 * A mock saved card. Only the brand and last four digits are shown; the full
 * test number exists only so the mock processor has something to "charge".
 */
export const SAVED_CARDS = [
  { id: 'saved-visa', brand: 'visa' as const, last4: '1111', name: 'AARAV SHARMA', expiry: '08/29', testNumber: '4111111111111111' },
]

// ---- Orders -----------------------------------------------------------------

export type OrderTotals = Omit<Totals, 'items'>

export interface OrderItem {
  productId: string
  brand: string
  name: string
  variant: string
  qty: number
  lineTotal: number
}

export interface Order {
  id: string
  placedAt: string
  items: OrderItem[]
  totals: OrderTotals
  method: PayMethod
  methodLabel: string
  address: Address
  slot: Slot
}

/** e.g. CP-261219-7K2Q: date plus four random characters. */
export function makeOrderId(now: Date, random: () => number = Math.random): string {
  const yymmdd = localDate(now).slice(2).replaceAll('-', '')
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O or 1/I to misread
  let tail = ''
  for (let i = 0; i < 4; i++) tail += alphabet[Math.floor(random() * alphabet.length)]
  return `CP-${yymmdd}-${tail}`
}

/** Freezes everything the success screen needs, so it survives the bag being cleared. */
export function buildOrder(
  totals: Totals,
  payment: { method: PayMethod; label: string },
  address: Address,
  slot: Slot,
  now: Date,
  random?: () => number,
): Order {
  const { items, ...rest } = totals
  return {
    id: makeOrderId(now, random),
    placedAt: now.toISOString(),
    items: items.map((i) => ({
      productId: i.product.id,
      brand: i.product.brand,
      name: i.product.name,
      variant: i.variant.label,
      qty: i.line.qty,
      lineTotal: i.lineTotal,
    })),
    totals: rest,
    method: payment.method,
    methodLabel: payment.label,
    address,
    slot,
  }
}

// ---- Receipt ------------------------------------------------------------------

export function formatPlacedAt(order: Order): string {
  return new Date(order.placedAt).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Plain-text receipt for the Download and Share buttons. */
export function receiptText(order: Order, money: (n: number) => string): string {
  const t = order.totals
  const lines = [
    'Chatpata · Order receipt',
    '',
    `Order ID: ${order.id}`,
    `Placed: ${formatPlacedAt(order)}`,
    `Payment: ${order.methodLabel}`,
    '',
    'Items',
    ...order.items.map((i) => `  ${i.qty} × ${i.name} (${i.variant})  ${money(i.lineTotal)}`),
    '',
    `Total MRP: ${money(t.totalMrp)}`,
    `Discount on MRP: ${money(-t.productDiscount)}`,
    ...(t.coupon ? [`Coupon ${t.coupon.code}: ${money(-t.coupon.discount)}`] : []),
    `Delivery: ${t.deliveryFee === 0 ? 'Free' : money(t.deliveryFee)}`,
    `${order.method === 'cod' ? 'To pay on delivery' : 'Amount paid'}: ${money(t.payable)}`,
    '',
    `Delivering to: ${order.address.name}, ${formatAddress(order.address)}`,
    `Arriving: ${formatSlotDate(order.slot)}, ${order.slot.window}`,
  ]
  return lines.join('\n')
}
