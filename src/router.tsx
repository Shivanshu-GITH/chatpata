import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Bag } from './screens/Bag'
import { Coupons } from './screens/Coupons'
import { Listing } from './screens/Listing'
import { NotFound } from './screens/NotFound'
import { Placeholder } from './screens/Placeholder'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Listing /> },
      { path: 'bag', element: <Bag /> },
      { path: 'bag/coupons', element: <Coupons /> },
      { path: 'checkout', element: <Placeholder title="Checkout" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
