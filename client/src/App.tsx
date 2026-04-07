import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { OrderProvider } from './context/OrderContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { WelcomePage } from './pages/WelcomePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { HomePage } from './pages/HomePage';
import { CreateOrderPage } from './pages/CreateOrderPage';
import { ConfirmOrderPage } from './pages/ConfirmOrderPage';
import { OffersPage } from './pages/OffersPage';
import { OfferDetailPage } from './pages/OfferDetailPage';
import { PaymentPage } from './pages/PaymentPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { SupplierHomePage } from './pages/SupplierHomePage';
import { SupplierOrderPage } from './pages/SupplierOrderPage';
import { SupplierMyOffersPage } from './pages/SupplierMyOffersPage';

function B({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute role="buyer">{children}</ProtectedRoute>;
}
function S({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute role="supplier">{children}</ProtectedRoute>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrderProvider>
          <Routes>
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            {/* Buyer routes */}
            <Route path="/" element={<B><HomePage /></B>} />
            <Route path="/order/new" element={<B><CreateOrderPage /></B>} />
            <Route path="/order/confirm" element={<B><ConfirmOrderPage /></B>} />
            <Route path="/order/:id/offers" element={<B><OffersPage /></B>} />
            <Route path="/order/:id/payment" element={<B><PaymentPage /></B>} />
            <Route path="/order/:id/delivery" element={<B><DeliveryPage /></B>} />
            <Route path="/offer/:id" element={<B><OfferDetailPage /></B>} />
            {/* Supplier routes */}
            <Route path="/supplier" element={<S><SupplierHomePage /></S>} />
            <Route path="/supplier/order/:id" element={<S><SupplierOrderPage /></S>} />
            <Route path="/supplier/my-offers" element={<S><SupplierMyOffersPage /></S>} />
          </Routes>
        </OrderProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
