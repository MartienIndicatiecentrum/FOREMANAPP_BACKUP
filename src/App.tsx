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
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const TimesheetApproval = lazy(() => import("./pages/TimesheetApproval"));
const WorkOrderApproval = lazy(() => import("./pages/WorkOrderApproval"));
const EnvCheck = lazy(() => import("./pages/EnvCheck"));
const AuthDebug = lazy(() => import("./pages/AuthDebug"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Client Portal pages
const ClientPortalAuth = lazy(() => import("./pages/ClientPortalAuth"));
const ClientPortalRegister = lazy(() => import("./pages/ClientPortalRegister"));
const ClientPortal = lazy(() => import("./pages/ClientPortal"));
const InvoiceSend = lazy(() => import("./pages/InvoiceSend"));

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
            <Route path="/admin" element={<AuthProvider><AdminPanel /></AuthProvider>} />
            <Route path="/timesheet-approval/:id" element={<AuthProvider><TimesheetApproval /></AuthProvider>} />
            <Route path="/work-order-approval/:id" element={<AuthProvider><WorkOrderApproval /></AuthProvider>} />
            <Route path="/env-check" element={<AuthProvider><EnvCheck /></AuthProvider>} />
            <Route path="/auth-debug" element={<AuthProvider><AuthDebug /></AuthProvider>} />

            {/* Client Portal Routes (wrapped in AuthProvider for unified auth) */}
            <Route path="/portal/login" element={<ClientPortalAuthProvider><ClientPortalAuth /></ClientPortalAuthProvider>} />
            <Route path="/portal/register" element={<ClientPortalAuthProvider><ClientPortalRegister /></ClientPortalAuthProvider>} />
            <Route path="/portal" element={<AuthProvider><ClientPortal /></AuthProvider>} />
            <Route path="/invoice-send/:workOrderId" element={<AuthProvider><InvoiceSend /></AuthProvider>} />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
