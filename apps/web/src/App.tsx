import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { CompareBar } from './components/marketplace/CompareBar';
import { AuthProvider } from './features/auth/AuthContext';
import { CompareProvider } from './features/compare/CompareContext';
import { AccountPage } from './pages/AccountPage';
import { CataloguePage } from './pages/CataloguePage';
import { ComparePage } from './pages/ComparePage';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CustomerDemosPage } from './pages/customer/CustomerDemosPage';
import { CustomerReviewsPage } from './pages/customer/CustomerReviewsPage';
import { CustomerSubscriptionsPage } from './pages/customer/CustomerSubscriptionsPage';
import { CustomerTeamPage } from './pages/customer/CustomerTeamPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { VendorProfilePage } from './pages/VendorProfilePage';
import { VendorCommissionsPage } from './pages/vendor/VendorCommissionsPage';
import { VendorDashboardPage } from './pages/vendor/VendorDashboardPage';
import { VendorLeadsPage } from './pages/vendor/VendorLeadsPage';
import { VendorProductsPage } from './pages/vendor/VendorProductsPage';
import { VendorSubscriptionsPage } from './pages/vendor/VendorSubscriptionsPage';

export function App() {
  return (
    <AuthProvider>
      <CompareProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/catalogue" element={<CataloguePage />} />
              <Route path="/categories/:slug" element={<CataloguePage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/vendors/:slug" element={<VendorProfilePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/customer" element={<CustomerDashboardPage />} />
              <Route path="/customer/subscriptions" element={<CustomerSubscriptionsPage />} />
              <Route path="/customer/demos" element={<CustomerDemosPage />} />
              <Route path="/customer/team" element={<CustomerTeamPage />} />
              <Route path="/customer/reviews" element={<CustomerReviewsPage />} />
              <Route path="/vendor" element={<VendorDashboardPage />} />
              <Route path="/vendor/products" element={<VendorProductsPage />} />
              <Route path="/vendor/leads" element={<VendorLeadsPage />} />
              <Route path="/vendor/subscriptions" element={<VendorSubscriptionsPage />} />
              <Route path="/vendor/commissions" element={<VendorCommissionsPage />} />
            </Routes>
          </AppShell>
          <CompareBar />
        </BrowserRouter>
      </CompareProvider>
    </AuthProvider>
  );
}

export default App;
