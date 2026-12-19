import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { useBag } from '../store/bag'
import { Coupons } from './Coupons'

function renderCoupons() {
  return render(
    <MemoryRouter initialEntries={['/bag/coupons']}>
      <Routes>
        <Route path="/bag/coupons" element={<Coupons />} />
        <Route path="/bag" element={<h1>Bag screen</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

const section = (name: RegExp) => screen.getByRole('region', { name })

beforeEach(() => {
  localStorage.clear()
  // ₹1,066 after product discounts
  useBag.setState({
    lines: [
      { productId: 'masala-makhana', variantId: 'teekha', qty: 2 },
      { productId: 'kaju-katli', variantId: '250g', qty: 1 },
      { productId: 'bikaneri-bhujia', variantId: '200g', qty: 1 },
    ],
    couponCode: null,
    wishlist: [],
  })
})

describe('Coupons screen', () => {
  it('splits coupons into available and unavailable, with reasons', () => {
    renderCoupons()
    const available = section(/available \(2\)/i)
    expect(within(available).getByText('TEEKHA15')).toBeInTheDocument()
    expect(within(available).getByText('Best offer')).toBeInTheDocument()
    expect(within(available).getByText('₹159')).toBeInTheDocument()

    const unavailable = section(/unavailable \(4\)/i)
    expect(within(unavailable).getByText('Add ₹433 more to unlock')).toBeInTheDocument()
    expect(within(unavailable).getByText('Add ₹151 more of mithai to unlock')).toBeInTheDocument()
    expect(within(unavailable).getByText(/^Expired on/)).toBeInTheDocument()
  })

  it('applies a coupon and returns to the bag', async () => {
    renderCoupons()
    await userEvent.click(screen.getByRole('button', { name: 'Apply coupon PEHLIBITE' }))
    expect(useBag.getState().couponCode).toBe('PEHLIBITE')
    expect(screen.getByRole('heading', { name: 'Bag screen' })).toBeInTheDocument()
  })

  it('validates a typed code with a clear message', async () => {
    renderCoupons()
    const input = screen.getByLabelText('Have a code?')

    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Type a coupon code first.')
    expect(input).toHaveAttribute('aria-invalid', 'true')

    await userEvent.type(input, 'freefood')
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t find “FREEFOOD”'.replace('’', "'"))

    await userEvent.clear(input)
    await userEvent.type(input, 'badabag')
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.getByRole('alert')).toHaveTextContent("BADABAG can't be used yet: add ₹1,933 more to unlock.")
    expect(useBag.getState().couponCode).toBeNull()

    await userEvent.clear(input)
    await userEvent.type(input, ' teekha15 ')
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(useBag.getState().couponCode).toBe('TEEKHA15')
  })

  it('says when a typed code is already applied', async () => {
    useBag.setState({ couponCode: 'TEEKHA15' })
    renderCoupons()
    await userEvent.type(screen.getByLabelText('Have a code?'), 'TEEKHA15')
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.getByRole('alert')).toHaveTextContent('TEEKHA15 is already applied to your bag.')
  })

  it('shows terms on demand', async () => {
    renderCoupons()
    const toggle = within(section(/^available/i)).getAllByRole('button', { name: 'Terms' })[0]
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Maximum discount ₹300.')).toBeVisible()
  })
})
