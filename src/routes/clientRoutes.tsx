import { Route } from 'react-router-dom';
import { CartPage } from '../features/storefront/cart/CartPage';
import { CheckoutPage } from '../features/storefront/checkout/CheckoutPage';
import { CheckoutResultPage } from '../features/storefront/checkout/CheckoutResultPage';
import { MyOrdersPage } from '../features/storefront/orders/MyOrdersPage';
import { OrderDetailPage } from '../features/storefront/orders/OrderDetailPage';
import { ProfilePage } from '../features/storefront/profile/ProfilePage';
import { ProfileAddressesPage } from '../features/storefront/profile/ProfileAddressesPage';
import { ShipmentTrackingPage } from '../features/storefront/shipments/ShipmentTrackingPage';
import { MyReturnsPage } from '../features/storefront/returns/MyReturnsPage';
import { ReturnDetailPage } from '../features/storefront/returns/ReturnDetailPage';
import { CreateReturnPage } from '../features/storefront/returns/CreateReturnPage';

// Keep access checks in the existing pages so storefront and checkout flows can handle redirects.
export const clientRoutes = (
  <>
    <Route path="/cart" element={<CartPage />} />
    <Route path="/checkout" element={<CheckoutPage />} />
    <Route path="/checkout/result" element={<CheckoutResultPage />} />
    <Route path="/my-orders" element={<MyOrdersPage />} />
    <Route path="/orders/:orderId" element={<OrderDetailPage />} />
    <Route path="/orders/:orderId/returns/create" element={<CreateReturnPage />} />
    <Route path="/profile/returns" element={<MyReturnsPage />} />
    <Route path="/profile/returns/:id" element={<ReturnDetailPage />} />
    <Route path="/profile/orders" element={<MyOrdersPage />} />
    <Route path="/profile/orders/:orderId" element={<OrderDetailPage />} />
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/profile/addresses" element={<ProfileAddressesPage />} />
    <Route path="/tracking" element={<ShipmentTrackingPage />} />
  </>
);
