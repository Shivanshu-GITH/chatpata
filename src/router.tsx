import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Bag } from './screens/Bag'
import { Checkout } from './screens/Checkout'
import { Coupons } from './screens/Coupons'
import { Listing } from './screens/Listing'
import { NotFound } from './screens/NotFound'
import { Success } from './screens/Success'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Listing /> },
      { path: 'bag', element: <Bag /> },
      { path: 'bag/coupons', element: <Coupons /> },
      { path: 'checkout', element: <Checkout /> },
      { path: 'order/:orderId', element: <Success /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
