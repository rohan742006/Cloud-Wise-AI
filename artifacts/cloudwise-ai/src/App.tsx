import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-provider';
import { ProtectedRoute } from '@/components/protected-route';

import Login from '@/pages/login';
import Register from '@/pages/register';
import Dashboard from '@/pages/dashboard';
import Migration from '@/pages/migration';
import Optimization from '@/pages/optimization';
import Reports from '@/pages/reports';
import Chat from '@/pages/chat';
import Profile from '@/pages/profile';
import Settings from '@/pages/settings';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <ProtectedRoute path="/" component={Dashboard} title="Dashboard" />
      <ProtectedRoute path="/migration" component={Migration} title="Migration Planner" />
      <ProtectedRoute path="/optimization" component={Optimization} title="Cost Optimizer" />
      <ProtectedRoute path="/reports" component={Reports} title="Reports" />
      <ProtectedRoute path="/chat" component={Chat} title="AI Assistant" />
      <ProtectedRoute path="/profile" component={Profile} title="Profile" />
      <ProtectedRoute path="/settings" component={Settings} title="Settings" />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="cloudwise-theme">
      <QueryClientProvider client={queryClient}>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AuthProvider>
            <TooltipProvider>
              <Router />
              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </WouterRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
