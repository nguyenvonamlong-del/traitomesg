import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/language-context";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { ThemeProvider } from "@/contexts/theme-context";
import { AppDataProvider } from "@/contexts/app-data-context";
import { ChatbotProvider } from "@/contexts/chatbot-context";
import { MainLayout } from "@/components/layouts/main-layout";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import PondsPage from "@/pages/ponds";
import PondDetailsPage from "@/pages/pond-details";
import DailyReportPage from "@/pages/daily-report";
import BulkReportPage from "@/pages/bulk-report";
import CatalogsPage from "@/pages/catalogs";
import InventoryPage from "@/pages/inventory";
import AlertsPage from "@/pages/alerts";
import AuditLogsPage from "@/pages/audit-logs";
import SettingsPage from "@/pages/settings";
import OrientationPage from "@/pages/orientation";
import PublicOrientationPage from "@/pages/public-orientation";
import PublicHarvestPage from "@/pages/public-harvest";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  if (!isAuthenticated) {
    setLocation("/auth/login");
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();

  // Redirect to app if authenticated and trying to access login
  if (isAuthenticated && location === "/auth/login") {
    return <Redirect to="/app" />;
  }

  // Redirect root to login or app
  if (location === "/") {
    return <Redirect to={isAuthenticated ? "/app" : "/auth/login"} />;
  }

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/auth/login" component={LoginPage} />
      <Route path="/guide" component={PublicOrientationPage} />
      <Route path="/harvest/:publicId" component={PublicHarvestPage} />

      {/* Protected routes */}
      <Route path="/app">
        <ProtectedRoute>
          <MainLayout>
            <DashboardPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/ponds">
        <ProtectedRoute>
          <MainLayout>
            <PondsPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/ponds/:pondId">
        <ProtectedRoute>
          <MainLayout>
            <PondDetailsPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/daily-report">
        <ProtectedRoute>
          <MainLayout>
            <DailyReportPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/bulk-report">
        <ProtectedRoute>
          <MainLayout>
            <BulkReportPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/catalogs">
        <ProtectedRoute>
          <MainLayout>
            <CatalogsPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/inventory">
        <ProtectedRoute>
          <MainLayout>
            <InventoryPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/alerts">
        <ProtectedRoute>
          <MainLayout>
            <AlertsPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/audit-logs">
        <ProtectedRoute>
          <MainLayout>
            <AuditLogsPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/settings">
        <ProtectedRoute>
          <MainLayout>
            <SettingsPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/app/orientation">
        <ProtectedRoute>
          <MainLayout>
            <OrientationPage />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppDataProvider>
              <ChatbotProvider>
                <TooltipProvider>
                  <AppRoutes />
                  <Toaster />
                </TooltipProvider>
              </ChatbotProvider>
            </AppDataProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
