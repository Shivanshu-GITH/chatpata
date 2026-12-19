import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '../components/Toaster'
import { SEED_ADDRESSES, buildOrder, deliverySlots, type PayMethod } from '../domain/checkout'
import { computeTotals } from '../domain/pricing'
import { useBag } from '../store/bag'
import { useCheckout } from '../store/checkout'
import { Success } from './Success'

const now = new Date(2026, 11, 19, 18, 5)

function placeOrder(method: PayMethod = 'upi', label = 'UPI · Google Pay') {
  const totals = computeTotals(
    [
      { productId: 'kaju-katli', variantId: '250g', qty: 2 },
      { productId: 'bikaneri-bhujia', variantId: '200g', qty: 1 },
    ],
    'PEHLIBITE',
    now,
  )
  const order = buildOrder(totals, { method, label }, SEED_ADDRESSES[0], deliverySlots(now)[0], now, () => 0)
  useCheckout.setState({ lastOrder: order })
  return order
}

function renderSuccess(orderId: string) {
  return render(
    <MemoryRouter initialEntries={[`/order/${orderId}`]}>
      <Routes>
        <Route path="/order/:orderId" element={<Success />} />
        <Route path="/" element={<h1>Listing</h1>} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  useBag.setState({ lines: [], couponCode: null, wishlist: [] })
  useCheckout.setState({ lastOrder: null })
})

describe('Success screen', () => {
  it('shows the order ID, amount, method, time, items and delivery date', () => {
    const order = placeOrder()
    renderSuccess(order.id)

    expect(screen.getByRole('heading', { level: 1, name: 'Paid. It’s on its way!' })).toHaveFocus()
    const facts = screen.getByRole('region', { name: 'Order details' })
    expect(within(facts).getByText('CP-261219-AAAA')).toBeInTheDocument()
    expect(within(facts).getByText('₹917')).toBeInTheDocument() // ₹1,017 − ₹100, free delivery
    expect(within(facts).getByText('UPI · Google Pay')).toBeInTheDocument()
    expect(within(facts).getByText(/19 Dec 2026/)).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'Arriving Sunday, 20 December' })).toBeInTheDocument()
    const items = screen.getByRole('region', { name: /What’s coming/ })
    expect(within(items).getByText('Kaju Katli', { selector: 'span' })).toBeInTheDocument()
    expect(within(items).getByText(/250 g × 2/)).toBeInTheDocument()
  })

  it('words a cash-on-delivery order as still to pay', () => {
    const order = placeOrder('cod', 'Cash on delivery')
    renderSuccess(order.id)
    expect(screen.getByRole('heading', { level: 1, name: 'Order placed!' })).toBeInTheDocument()
    expect(screen.getAllByText('To pay on delivery').length).toBeGreaterThan(0)
  })

  it('clears the bag and goes back to the listing on Continue shopping', async () => {
    const order = placeOrder()
    useBag.setState({ lines: [{ productId: 'chakli', variantId: '200g', qty: 1 }], couponCode: 'PEHLIBITE' })
    renderSuccess(order.id)

    await userEvent.click(screen.getByRole('button', { name: 'Continue shopping' }))
    expect(screen.getByRole('heading', { name: 'Listing' })).toBeInTheDocument()
    expect(useBag.getState().lines).toEqual([])
    expect(useBag.getState().couponCode).toBeNull()
  })

  it('copies the receipt when the browser has no share sheet', async () => {
    const user = userEvent.setup() // installs a clipboard we can read back
    const order = placeOrder()
    renderSuccess(order.id)

    await user.click(screen.getByRole('button', { name: 'Share receipt' }))
    expect(await screen.findByText('Receipt copied')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toContain('Order ID: CP-261219-AAAA')
  })

  it('explains an order link it cannot show', () => {
    placeOrder()
    renderSuccess('CP-000000-NOPE')
    expect(screen.getByRole('heading', { name: 'We can’t show this order.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the shop' })).toHaveAttribute('href', '/')
  })
})
