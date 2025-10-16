import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ClientPortalAuthProvider } from "@/hooks/useClientPortalAuth";
import { Loader2 } from "lucide-react";

// Lazy load pages for better performance
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const Foreman = lazy(() => import("./pages/Foreman"));
const Office = lazy(() => import("./pages/Office"));
const EnvCheck = lazy(() => import("./pages/EnvCheck"));
const AuthDebug = lazy(() => import("./pages/AuthDebug"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Client Portal pages
const ClientPortalAuth = lazy(() => import("./pages/ClientPortalAuth"));
const ClientPortalRegister = lazy(() => import("./pages/ClientPortalRegister"));
const ClientPortal = lazy(() => import("./pages/ClientPortal"));

const queryClient = new QueryClient();

// Loading fallback component
const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5">
    <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Laden..." role="status" />
    <span className="sr-only">Pagina laden...</span>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Staff/Internal Routes (wrapped in AuthProvider) */}
            <Route path="/" element={<AuthProvider><Index /></AuthProvider>} />
            <Route path="/auth" element={<AuthProvider><Auth /></AuthProvider>} />
            <Route path="/foreman" element={<AuthProvider><Foreman /></AuthProvider>} />
            <Route path="/office" element={<AuthProvider><Office /></AuthProvider>} />
            <Route path="/env-check" element={<AuthProvider><EnvCheck /></AuthProvider>} />
            <Route path="/auth-debug" element={<AuthProvider><AuthDebug /></AuthProvider>} />

            {/* Client Portal Routes (wrapped in ClientPortalAuthProvider) */}
            <Route path="/portal/login" element={<ClientPortalAuthProvider><ClientPortalAuth /></ClientPortalAuthProvider>} />
            <Route path="/portal/register" element={<ClientPortalAuthProvider><ClientPortalRegister /></ClientPortalAuthProvider>} />
            <Route path="/portal" element={<ClientPortalAuthProvider><ClientPortal /></ClientPortalAuthProvider>} />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
