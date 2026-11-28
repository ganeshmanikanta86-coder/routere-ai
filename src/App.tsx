import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROUTES } from '@/configuration/routes';
import {
  AdminDashboardPage,
  BusinessDashboardPage,
  DriverDashboardPage,
  ForgotPasswordPage,
  LandingPage,
  LoginPage,
  NotFoundPage,
  ProviderDashboardPage,
  RegisterPage,
  TrackShipmentPage,
  UnauthorizedPage,
} from '@/pages';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.HOME} element={<LandingPage />} />
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route path={ROUTES.TRACK} element={<TrackShipmentPage />} />
        <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />

        <Route
          path={ROUTES.BUSINESS_DASHBOARD}
          element={
            <ProtectedRoute allowedRoles={['BUSINESS_OWNER']}>
              <BusinessDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.PROVIDER_DASHBOARD}
          element={
            <ProtectedRoute allowedRoles={['TRANSPORT_PROVIDER']}>
              <ProviderDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.DRIVER_DASHBOARD}
          element={
            <ProtectedRoute allowedRoles={['DRIVER']}>
              <DriverDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.ADMIN_DASHBOARD}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
