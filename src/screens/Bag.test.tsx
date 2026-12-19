import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { Toaster } from '../components/Toaster'
import { useBag } from '../store/bag'
import { Bag } from './Bag'

function renderBag() {
  return render(
    <MemoryRouter>
      <Bag />
      <Toaster />
    </MemoryRouter>,
  )
}

function payable() {
  const bill = screen.getByRole('region', { name: /price details/i })
  return within(bill).getByText('Amount payable').nextElementSibling?.textContent
}

beforeEach(() => {
  localStorage.clear()
  useBag.setState({ lines: [], couponCode: null, wishlist: [] })
})

describe('Bag screen', () => {
  it('shows the empty state with a way back to shopping', () => {
    renderBag()
    expect(screen.getByRole('heading', { name: 'This packet is empty.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse snacks' })).toHaveAttribute('href', '/')
  })

  it('shows the price breakdown and the free delivery nudge', () => {
    useBag.setState({ lines: [{ productId: 'bikaneri-bhujia', variantId: '200g', qty: 2 }] })
    renderBag()
    expect(screen.getByText(/more for free delivery/)).toHaveTextContent('Add ₹761 more for free delivery')
    expect(payable()).toBe('₹287') // ₹238 + ₹49 delivery
  })

  it('updates every total when the quantity changes', async () => {
    useBag.setState({ lines: [{ productId: 'kaju-katli', variantId: '250g', qty: 1 }] })
    renderBag()
    expect(payable()).toBe('₹498') // ₹449 + ₹49
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity of Kaju Katli, 250 g' }))
    expect(payable()).toBe('₹947') // ₹898 is still under ₹999, so ₹49 delivery stays
  })

  it('explains a coupon that stopped applying, and lets you remove it', async () => {
    useBag.setState({
      lines: [{ productId: 'bikaneri-bhujia', variantId: '200g', qty: 1 }],
      couponCode: 'CHATPATA200',
    })
    renderBag()
    expect(screen.getByRole('alert')).toHaveTextContent('CHATPATA200 no longer applies: add ₹1,380 more to unlock.')
    await userEvent.click(screen.getByRole('button', { name: 'Remove coupon CHATPATA200' }))
    expect(useBag.getState().couponCode).toBeNull()
  })

  it('removes an item and puts it back with Undo', async () => {
    useBag.setState({
      lines: [
        { productId: 'bikaneri-bhujia', variantId: '200g', qty: 1 },
        { productId: 'masala-chai', variantId: '100g', qty: 1 },
      ],
    })
    renderBag()
    await userEvent.click(screen.getByRole('button', { name: 'Remove Bikaneri Bhujia, 200 g from bag' }))
    expect(useBag.getState().lines).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(useBag.getState().lines.map((l) => l.productId)).toEqual(['bikaneri-bhujia', 'masala-chai'])
  })
})
