import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/components/auth-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Today from "@/pages/today";
import Leads from "@/pages/leads";
import LeadDetail from "@/pages/lead-detail";
import NewLead from "@/pages/new-lead";
import Pipeline from "@/pages/pipeline";
import Followups from "@/pages/followups";
import Reminders from "@/pages/reminders";
import Reports from "@/pages/reports";
import Team from "@/pages/team";
import Meetings from "@/pages/meetings";
import Settings from "@/pages/settings";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  
  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return <Component {...rest} />;
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/">
          <Redirect to="/dashboard" />
        </Route>
        <Route path="/dashboard"><ProtectedRoute component={Dashboard} /></Route>
        <Route path="/today"><ProtectedRoute component={Today} /></Route>
        
        <Route path="/leads"><ProtectedRoute component={Leads} /></Route>
        <Route path="/leads/new"><ProtectedRoute component={NewLead} /></Route>
        <Route path="/leads/:id"><ProtectedRoute component={LeadDetail} /></Route>
        
        <Route path="/meetings"><ProtectedRoute component={Meetings} /></Route>
        <Route path="/pipeline"><ProtectedRoute component={Pipeline} /></Route>
        <Route path="/followups"><ProtectedRoute component={Followups} /></Route>
        <Route path="/reminders"><ProtectedRoute component={Reminders} /></Route>
        <Route path="/reports"><ProtectedRoute component={Reports} /></Route>
        <Route path="/team"><ProtectedRoute component={Team} /></Route>
        <Route path="/settings"><ProtectedRoute component={Settings} /></Route>
        
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="aliph-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthProvider>
              <Router />
            </AuthProvider>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
