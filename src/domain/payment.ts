// Validation for the mocked payment methods. Nothing here talks to a real
// gateway, and card details are never stored anywhere.

export type CardBrand = 'visa' | 'mastercard' | 'rupay' | null

export const UPI_APPS = [
  { id: 'gpay', label: 'Google Pay' },
  { id: 'phonepe', label: 'PhonePe' },
  { id: 'paytm', label: 'Paytm' },
] as const

/** name@handle: 2+ allowed characters, @, then a bank/app handle of letters. */
export function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(value.trim())
}

export function upiIdError(value: string): string | null {
  const v = value.trim()
  if (!v) return 'Enter your UPI ID.'
  if (!v.includes('@')) return 'A UPI ID has an @ in it, like name@okhdfc.'
  if (!isValidUpiId(v)) return 'That doesn’t look like a UPI ID. Use the format name@bank.'
  return null
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

/** "4111111111111111" → "4111 1111 1111 1111" */
export function groupCardNumber(value: string): string {
  return digitsOnly(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function detectBrand(value: string): CardBrand {
  const n = digitsOnly(value)
  if (/^4/.test(n)) return 'visa'
  if (/^5[1-5]/.test(n)) return 'mastercard'
  const first4 = Number(n.slice(0, 4))
  if (n.length >= 4 && first4 >= 2221 && first4 <= 2720) return 'mastercard'
  if (/^(508|353|356|60|65|81|82)/.test(n)) return 'rupay'
  return null
}

/** Standard Luhn checksum, which catches most typos in a card number. */
export function passesLuhn(value: string): boolean {
  const n = digitsOnly(value)
  let sum = 0
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i])
    if (i % 2 === 1) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return n.length > 0 && sum % 10 === 0
}

export function cardNumberError(value: string): string | null {
  const n = digitsOnly(value)
  if (!n) return 'Enter your card number.'
  if (n.length < 16) return 'Card numbers have 16 digits.'
  if (!detectBrand(n)) return 'We accept Visa, Mastercard and RuPay cards.'
  if (!passesLuhn(n)) return 'That card number has a typo. Please check it.'
  return null
}

/** "1228" or "12/28" → "12/28" as the shopper types. */
export function formatExpiry(value: string): string {
  const d = digitsOnly(value).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export function expiryError(value: string, now: Date): string | null {
  const d = digitsOnly(value)
  if (!d) return 'Enter the expiry date.'
  if (d.length < 4) return 'Use MM/YY, like 08/29.'
  const month = Number(d.slice(0, 2))
  const year = 2000 + Number(d.slice(2, 4))
  if (month < 1 || month > 12) return 'The month should be between 01 and 12.'
  // Cards work until the last day of their expiry month.
  const lastValidDay = new Date(year, month, 0, 23, 59, 59)
  if (lastValidDay < now) return 'This card has expired.'
  return null
}

export function cvvError(value: string): string | null {
  const d = digitsOnly(value)
  if (!d) return 'Enter the CVV.'
  if (d.length !== 3) return 'The CVV is the 3 digits on the back.'
  return null
}

export function nameOnCardError(value: string): string | null {
  const v = value.trim()
  if (!v) return 'Enter the name on the card.'
  if (!/^[a-zA-Z][a-zA-Z .']{1,}$/.test(v)) return 'Use letters only, as printed on the card.'
  return null
}

export interface CardInput {
  number: string
  expiry: string
  cvv: string
  name: string
}

export function cardErrors(card: CardInput, now: Date) {
  return {
    number: cardNumberError(card.number),
    expiry: expiryError(card.expiry, now),
    cvv: cvvError(card.cvv),
    name: nameOnCardError(card.name),
  }
}

export function maskCard(value: string): string {
  return `•••• ${digitsOnly(value).slice(-4)}`
}

// ---- Mock processor -------------------------------------------------------

/** Test inputs that always fail, so the failure screen can be demoed. */
export const FAILING_UPI_ID = 'fail@upi'
export const FAILING_CARD = '4000000000000002'

export type PaymentResult = { ok: true } | { ok: false; message: string }

export function mockCharge(kind: 'upi' | 'card' | 'netbanking' | 'cod', detail: string, delayMs = 1800) {
  return new Promise<PaymentResult>((resolve) => {
    setTimeout(() => {
      if (kind === 'upi' && detail.trim().toLowerCase() === FAILING_UPI_ID) {
        resolve({ ok: false, message: 'Your bank declined this UPI request. No money was taken.' })
      } else if (kind === 'card' && digitsOnly(detail) === FAILING_CARD) {
        resolve({ ok: false, message: 'Your card was declined by the bank. No money was taken.' })
      } else {
        resolve({ ok: true })
      }
    }, delayMs)
  })
}
