import { BrowserRouter, Routes, Route } from 'react-router-dom';
import CustomerLayout from './apps/customer/CustomerLayout';
import QRLanding from './apps/customer/pages/QRLanding';
import MenuBrowser from './apps/customer/pages/MenuBrowser';
import CartPage from './apps/customer/pages/CartPage';
import CheckoutPage from './apps/customer/pages/CheckoutPage';
import OrderTracking from './apps/customer/pages/OrderTracking';

import KitchenLayout from './apps/kitchen/KitchenLayout';
import KitchenLogin from './apps/kitchen/pages/KitchenLogin';
import KitchenDashboard from './apps/kitchen/pages/KitchenDashboard';

import AdminLayout from './apps/admin/AdminLayout';
import AdminLogin from './apps/admin/pages/AdminLogin';
import AdminRegister from './apps/admin/pages/AdminRegister';
import Dashboard from './apps/admin/pages/Dashboard';
import MenuManagement from './apps/admin/pages/MenuManagement';
import TableManagement from './apps/admin/pages/TableManagement';
import StaffManagement from './apps/admin/pages/StaffManagement';
import Settings from './apps/admin/pages/Settings';
import OrderHistory from './apps/admin/pages/OrderHistory';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Customer Routes */}
        <Route path="/" element={<CustomerLayout />}>
          <Route index element={<div className="flex items-center justify-center h-screen"><h1 className="text-2xl font-bold">Scan QR code to order</h1></div>} />
        </Route>
        <Route path="/t/:slug/:token" element={<QRLanding />} />
        <Route path="/menu/:slug" element={<MenuBrowser />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order/:id" element={<OrderTracking />} />

        {/* Kitchen Routes */}
        <Route path="/kitchen" element={<KitchenLayout />}>
          <Route index element={<KitchenLogin />} />
          <Route path="dashboard" element={<KitchenDashboard />} />
        </Route>

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminLogin />} />
          <Route path="register" element={<AdminRegister />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="menu" element={<MenuManagement />} />
          <Route path="tables" element={<TableManagement />} />
          <Route path="staff" element={<StaffManagement />} />
          <Route path="orders" element={<OrderHistory />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
