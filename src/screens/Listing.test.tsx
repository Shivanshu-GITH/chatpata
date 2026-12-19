import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster } from '../components/Toaster'
import { PRODUCTS } from '../data/products'
import { queryProducts } from '../domain/catalog'
import { useBag } from '../store/bag'
import { Listing } from './Listing'

// Same mock API, without the 700 ms wait.
vi.mock('../data/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/api')>()
  return { ...actual, fetchProducts: () => actual.fetchProducts(0) }
})

function renderListing(url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Listing />
      <Toaster />
    </MemoryRouter>,
  )
}

/** Product names in the order the cards appear. */
async function cardNames() {
  const cards = await screen.findAllByRole('article')
  return cards.map((card) => within(card).getByRole('heading').textContent)
}

beforeEach(() => {
  localStorage.clear()
  useBag.setState({ lines: [], couponCode: null, wishlist: [] })
})

describe('Listing screen', () => {
  it('loads every product, most loved first', async () => {
    renderListing()
    expect(await cardNames()).toHaveLength(PRODUCTS.length)
    expect(screen.getByText(`${PRODUCTS.length} snacks`)).toBeInTheDocument()
  })

  it('sorts by price', async () => {
    renderListing()
    await cardNames()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort' }), 'price-asc')
    const expected = queryProducts(PRODUCTS, { category: null, search: '', sort: 'price-asc' }).map((p) => p.name)
    expect(await cardNames()).toEqual(expected)
  })

  it('filters by category and shows the count', async () => {
    renderListing()
    await cardNames()
    const mithai = screen.getByRole('button', { name: /^Mithai/ })
    await userEvent.click(mithai)

    expect(mithai).toHaveAttribute('aria-pressed', 'true')
    const names = await cardNames()
    const expected = PRODUCTS.filter((p) => p.category === 'mithai').map((p) => p.name)
    expect(names.sort()).toEqual(expected.sort())
  })

  it('reads filters from the URL', async () => {
    renderListing('/?cat=sips&sort=price-desc')
    await cardNames()
    expect(screen.getByRole('button', { name: /^Chai & sips/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('price-desc')
  })

  it('shows an empty state for a search with no results, and resets', async () => {
    renderListing()
    await cardNames()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search snacks' }), 'pizza')

    expect(screen.getByRole('heading', { name: 'Nothing on this shelf.' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show all snacks' }))
    expect(await cardNames()).toHaveLength(PRODUCTS.length)
  })

  it('adds a chosen variant to the bag, skipping sold-out ones', async () => {
    renderListing()
    await cardNames()
    await userEvent.click(screen.getByRole('button', { name: 'Add Roasted Makhana to bag' }))

    const sheet = screen.getByRole('dialog', { name: 'Roasted Makhana' })
    expect(within(sheet).getByRole('radio', { name: /Kolhapuri/ })).toBeDisabled()
    await userEvent.click(within(sheet).getByRole('radio', { name: /Teekha/ }))
    await userEvent.click(within(sheet).getByRole('button', { name: /^Add to bag/ }))

    expect(useBag.getState().lines).toEqual([{ productId: 'masala-makhana', variantId: 'teekha', qty: 1 }])
    expect(await screen.findByRole('button', { name: 'View bag' })).toBeInTheDocument()
  })
})
