import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErrorPage } from './ErrorPage'

function Broken(): never {
  throw new Error('Cannot read properties of undefined')
}

afterEach(() => vi.restoreAllMocks())

describe('ErrorPage', () => {
  it('replaces a crashed screen with a way to recover', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const router = createMemoryRouter([{ path: '/', element: <Broken />, errorElement: <ErrorPage /> }])
    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Something spilled.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload the page' })).toBeInTheDocument()

    await userEvent.click(screen.getByText('Technical details'))
    expect(screen.getByText('Cannot read properties of undefined')).toBeVisible()
  })
})
