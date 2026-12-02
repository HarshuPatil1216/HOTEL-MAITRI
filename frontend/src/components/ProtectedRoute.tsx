import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RoleName } from '../types';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: RoleName[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'MANAGER' ? '/manager' : user.role === 'CHEF' ? '/chef' : '/waiter';
    return <Navigate to={fallback} replace />;
  }
  return <>{children}</>;
}
