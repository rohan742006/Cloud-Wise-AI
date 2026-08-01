import { ReactNode } from 'react';
import { Route, Redirect, useLocation } from 'wouter';
import { useAuth } from '@/context/auth-context';
import { AppLayout } from '@/components/layout/app-layout';

interface ProtectedRouteProps {
  path: string;
  component: React.ComponentType<any>;
  title: string;
}

export function ProtectedRoute({ path, component: Component, title }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  return (
    <Route path={path}>
      {() => {
        if (isLoading) {
          return (
            <div className="min-h-screen flex items-center justify-center bg-background">
              <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            </div>
          );
        }

        if (!isAuthenticated) {
          return <Redirect to="/login" />;
        }

        return (
          <AppLayout title={title}>
            <Component />
          </AppLayout>
        );
      }}
    </Route>
  );
}