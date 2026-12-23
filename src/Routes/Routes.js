import { lazy } from 'react';

const routes = [
  {
    path: '/shipper',
    component: lazy(() => import('@components/ShipperPage/ShipperPage')),
    role: 'shipper',
  },
  {
    path: '/',
    component: lazy(() => import('@components/HomePage/HomePage')),
  },
  {
    path: '/shop',
    component: lazy(() => import('@components/ShopPage/ShopPage')),
  },
  {
    path: '/cart',
    component: lazy(() => import('@components/CartPage/CartPage')),
  },
  {
    path: '/checkout',
    component: lazy(() => import('@components/CheckoutPage/CheckoutPage')),
  },
  {
    path: '/product/:productId',
    component: lazy(
      () => import('@components/ProductDetailPage/ProductDetailPage')
    ),
  },
  {
    path: '/user',
    component: lazy(
      () => import('@components/CustomerProfile/CustomerProfile')
    ),
    role: 'user',
  },
  {
    path: '/account',
    component: lazy(() => import('@components/AccountPage/AccountPage')),
  },
  {
    path: '/forgot-password',
    component: lazy(
      () => import('@components/ForgotPasswordPage/ForgotPasswordPage')
    ),
  },
  {
    path: '/blog',
    component: lazy(() => import('@components/Blog/Blog')),
  },
  {
    path: '/contact',
    component: lazy(() => import('@components/ContactPage/ContactPage')),
  },
  {
    path: '/admin',
    component: lazy(() => import('@components/AdminPage/AdminPage')),
    role: 'admin',
  },
];
export default routes;
