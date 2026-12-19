import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Bag } from './screens/Bag'
import { Checkout } from './screens/Checkout'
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
      { path: 'checkout', element: <Checkout /> },
      { path: 'order/:orderId', element: <Placeholder title="Order placed" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
