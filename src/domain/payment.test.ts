import { describe, expect, it } from 'vitest'
import {
  cardNumberError,
  cvvError,
  detectBrand,
  expiryError,
  formatExpiry,
  groupCardNumber,
  maskCard,
  nameOnCardError,
  passesLuhn,
  upiIdError,
} from './payment'

const NOW = new Date(2026, 11, 20)

describe('UPI ID', () => {
  it('accepts common formats', () => {
    for (const id of ['shivanshu@okhdfc', 'name.surname@ybl', '9876543210@paytm', 'a_b-c@upi']) {
      expect(upiIdError(id)).toBeNull()
    }
  })

  it('explains what is wrong', () => {
    expect(upiIdError('')).toBe('Enter your UPI ID.')
    expect(upiIdError('shivanshu')).toMatch(/has an @/)
    expect(upiIdError('a@')).toMatch(/format name@bank/)
    expect(upiIdError('name@ok hdfc')).toMatch(/format name@bank/)
  })
})

describe('card number', () => {
  it('groups digits in fours and ignores other characters', () => {
    expect(groupCardNumber('4111111111111111')).toBe('4111 1111 1111 1111')
    expect(groupCardNumber('4111-1111 11')).toBe('4111 1111 11')
    expect(groupCardNumber('41111111111111119999')).toBe('4111 1111 1111 1111')
  })

  it('detects Visa, Mastercard and RuPay', () => {
    expect(detectBrand('4111')).toBe('visa')
    expect(detectBrand('5555')).toBe('mastercard')
    expect(detectBrand('2221')).toBe('mastercard')
    expect(detectBrand('2720')).toBe('mastercard')
    expect(detectBrand('6080')).toBe('rupay')
    expect(detectBrand('6521')).toBe('rupay')
    expect(detectBrand('3782')).toBeNull() // Amex is not accepted
  })

  it('checks length, brand and the Luhn checksum', () => {
    expect(cardNumberError('4111 1111 1111 1111')).toBeNull()
    expect(cardNumberError('5555 5555 5555 4444')).toBeNull()
    expect(cardNumberError('6521 5000 0000 0006')).toBeNull()
    expect(cardNumberError('4111 1111')).toBe('Card numbers have 16 digits.')
    expect(cardNumberError('4111 1111 1111 1112')).toMatch(/typo/)
    expect(cardNumberError('3782 8224 6310 0050')).toMatch(/Visa, Mastercard and RuPay/)
    expect(passesLuhn('')).toBe(false)
  })

  it('masks all but the last four digits', () => {
    expect(maskCard('4111 1111 1111 1234')).toBe('•••• 1234')
  })
})

describe('expiry', () => {
  it('formats as MM/YY while typing', () => {
    expect(formatExpiry('1')).toBe('1')
    expect(formatExpiry('12')).toBe('12')
    expect(formatExpiry('1228')).toBe('12/28')
    expect(formatExpiry('12/289')).toBe('12/28')
  })

  it('accepts the current month and rejects past or impossible dates', () => {
    expect(expiryError('12/26', NOW)).toBeNull()
    expect(expiryError('11/26', NOW)).toBe('This card has expired.')
    expect(expiryError('13/28', NOW)).toMatch(/between 01 and 12/)
    expect(expiryError('1/2', NOW)).toMatch(/MM\/YY/)
  })
})

describe('CVV and name', () => {
  it('needs exactly three digits', () => {
    expect(cvvError('123')).toBeNull()
    expect(cvvError('12')).toMatch(/3 digits/)
  })

  it('needs letters only', () => {
    expect(nameOnCardError('Shivanshu Tiwari')).toBeNull()
    expect(nameOnCardError("D'Souza A.")).toBeNull()
    expect(nameOnCardError('R2D2')).toMatch(/letters only/)
    expect(nameOnCardError(' ')).toMatch(/Enter the name/)
  })
})
