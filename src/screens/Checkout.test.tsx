import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SEED_ADDRESSES } from '../domain/checkout'
import { useBag } from '../store/bag'
import { useCheckout } from '../store/checkout'
import { Checkout } from './Checkout'

// Same mock processor, without the 1.8 second wait.
vi.mock('../domain/payment', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../domain/payment')>()
  return { ...actual, mockCharge: (kind: never, detail: string) => actual.mockCharge(kind, detail, 0) }
})

function OrderPage() {
  return <h1>Order {useParams().orderId}</h1>
}

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/bag" element={<h1>Bag screen</h1>} />
        <Route path="/order/:orderId" element={<OrderPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** The desktop Pay button (the phone bar has its own copy). */
const payButton = () => screen.getAllByRole('button', { name: /^(Pay|Place order) ₹/ })[0]
const payment = () => screen.getByRole('region', { name: 'Payment' })

beforeEach(() => {
  localStorage.clear()
  useBag.setState({ lines: [{ productId: 'kaju-katli', variantId: '250g', qty: 1 }], couponCode: null, wishlist: [] })
  useCheckout.setState({ addresses: SEED_ADDRESSES, addressId: 'home', slotId: null, lastMethod: null, lastOrder: null })
})

describe('Checkout screen', () => {
  it('sends an empty bag back to the bag screen', () => {
    useBag.setState({ lines: [] })
    renderCheckout()
    expect(screen.getByRole('heading', { name: 'Bag screen' })).toBeInTheDocument()
  })

  it('keeps Pay disabled, showing the exact amount, until a method is chosen', async () => {
    renderCheckout()
    expect(payButton()).toHaveTextContent('Pay ₹498') // ₹449 + ₹49 delivery
    expect(payButton()).toBeDisabled()
    expect(screen.getByText('Choose a UPI app or enter your UPI ID.')).toBeInTheDocument()

    await userEvent.click(within(payment()).getByRole('radio', { name: 'Google Pay' }))
    expect(payButton()).toBeEnabled()
  })

  it('validates a UPI ID, shows a failed payment, then succeeds on retry', async () => {
    renderCheckout()
    await userEvent.click(within(payment()).getByRole('radio', { name: 'Enter UPI ID' }))
    const upi = screen.getByLabelText('UPI ID')

    await userEvent.type(upi, 'aarav')
    await userEvent.tab()
    expect(screen.getByText('A UPI ID has an @ in it, like name@okhdfc.')).toBeInTheDocument()
    expect(payButton()).toBeDisabled()

    await userEvent.clear(upi)
    await userEvent.type(upi, 'fail@upi')
    await userEvent.click(payButton())
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
    expect(screen.getAllByText(/Your bank declined this UPI request/)[0]).toBeInTheDocument()
    expect(useBag.getState().lines).toHaveLength(1) // nothing lost

    await userEvent.clear(upi)
    await userEvent.type(upi, 'aarav@okhdfc')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument() // old failure cleared
    await userEvent.click(payButton())

    expect(await screen.findByRole('heading', { name: /^Order CP-/ })).toBeInTheDocument()
    const order = useCheckout.getState().lastOrder!
    expect(order.methodLabel).toBe('UPI · aarav@okhdfc')
    expect(order.totals.payable).toBe(498)
    expect(useCheckout.getState().lastMethod).toBe('upi')
    expect(useBag.getState().lines).toHaveLength(0)
  })

  it('detects the card brand and needs every card field before paying', async () => {
    renderCheckout()
    await userEvent.click(within(payment()).getByRole('radio', { name: /^Card/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Use a new card' }))

    await userEvent.type(screen.getByLabelText('Card number'), '5555555555554444')
    expect(screen.getByLabelText('Card number')).toHaveValue('5555 5555 5555 4444')
    expect(screen.getByText('Mastercard')).toBeInTheDocument()
    // Focus moved on by itself after 16 digits.
    expect(screen.getByLabelText('Expiry (MM/YY)')).toHaveFocus()

    await userEvent.keyboard('1229123')
    expect(payButton()).toBeDisabled() // name still missing
    await userEvent.keyboard('aarav sharma')
    expect(screen.getByLabelText('Name on card')).toHaveValue('AARAV SHARMA')
    expect(payButton()).toBeEnabled()
  })

  it('needs only the CVV for a saved card', async () => {
    renderCheckout()
    await userEvent.click(within(payment()).getByRole('radio', { name: /^Card/ }))
    expect(screen.getByRole('radio', { name: /Visa •••• 1111/ })).toBeChecked()
    expect(payButton()).toBeDisabled()
    await userEvent.type(screen.getByLabelText('CVV'), '123')
    expect(payButton()).toBeEnabled()
  })

  it('offers cash on delivery only under ₹5,000', async () => {
    renderCheckout()
    await userEvent.click(within(payment()).getByRole('radio', { name: /^Cash on delivery/ }))
    expect(payButton()).toHaveTextContent('Place order ₹498')

    useBag.setState({ lines: [{ productId: 'kaju-katli', variantId: '1kg', qty: 4 }] })
    expect(await within(payment()).findByRole('radio', { name: /^Cash on delivery/ })).toBeDisabled()
    expect(screen.getByText('Only on orders under ₹5,000')).toBeInTheDocument()
    expect(payButton()).toHaveTextContent(/^Pay ₹/) // fell back to UPI
  })

  it('remembers the last payment method', () => {
    useCheckout.setState({ lastMethod: 'netbanking' })
    renderCheckout()
    expect(within(payment()).getByRole('radio', { name: /^Net banking/ })).toBeChecked()
  })

  it('adds a new address after validating it', async () => {
    renderCheckout()
    await userEvent.click(screen.getByRole('button', { name: 'Change' }))
    await userEvent.click(screen.getByRole('button', { name: '+ Add a new address' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save and deliver here' }))
    expect(screen.getByText('Enter a 10-digit mobile number starting with 6, 7, 8 or 9.')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Full name'), 'Meera Iyer')
    await userEvent.type(screen.getByLabelText('Mobile number'), '9123456789')
    await userEvent.type(screen.getByLabelText('House, flat, building'), '12 Lake View Road')
    await userEvent.type(screen.getByLabelText('Pincode'), '600017')
    await userEvent.type(screen.getByLabelText('City'), 'Chennai')
    await userEvent.selectOptions(screen.getByLabelText('State'), 'Tamil Nadu')
    await userEvent.click(screen.getByRole('button', { name: 'Save and deliver here' }))

    const section = screen.getByRole('region', { name: 'Deliver to' })
    expect(within(section).getByText(/12 Lake View Road, Chennai, Tamil Nadu 600017/)).toBeInTheDocument()
    expect(useCheckout.getState().addresses).toHaveLength(3)
  })
})
