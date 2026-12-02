import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { CustomerMenuPage } from './pages/CustomerMenuPage';
import { ChefDashboardPage } from './pages/ChefDashboardPage';
import { WaiterDashboardPage } from './pages/WaiterDashboardPage';
import { ManagerDashboardPage } from './pages/manager/ManagerDashboardPage';

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/menu" element={<CustomerMenuPage />} />
            <Route path="/menu/:qrToken" element={<CustomerMenuPage />} />
            <Route
              path="/chef"
              element={
                <ProtectedRoute allowedRoles={['CHEF', 'MANAGER']}>
                  <ChefDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/waiter"
              element={
                <ProtectedRoute allowedRoles={['WAITER', 'MANAGER']}>
                  <WaiterDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/*"
              element={
                <ProtectedRoute allowedRoles={['MANAGER']}>
                  <ManagerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
