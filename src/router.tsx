import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ErrorPage } from './screens/ErrorPage'
import { Listing } from './screens/Listing'
import { NotFound } from './screens/NotFound'

// The listing is the landing page, so it ships in the main bundle. The other
// screens are only downloaded when the shopper first opens them.
export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <div className="route-loading" role="status" aria-label="Loading" />,
    children: [
      { index: true, element: <Listing /> },
      { path: 'bag', lazy: () => import('./screens/Bag').then((m) => ({ Component: m.Bag })) },
      { path: 'bag/coupons', lazy: () => import('./screens/Coupons').then((m) => ({ Component: m.Coupons })) },
      { path: 'checkout', lazy: () => import('./screens/Checkout').then((m) => ({ Component: m.Checkout })) },
      { path: 'order/:orderId', lazy: () => import('./screens/Success').then((m) => ({ Component: m.Success })) },
      { path: '*', element: <NotFound /> },
    ],
  },
])
