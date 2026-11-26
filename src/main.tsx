import '@vly-ai/integrations';
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { VlyToolbar } from "../vly-toolbar-readonly.tsx";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import React, { StrictMode, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import "./index.css";

// Lazy load route components for better code splitting
const Landing = lazy(() => import("./pages/Landing.tsx"));
const AuthPage = lazy(() => import("./pages/Auth.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Ledgers = lazy(() => import("./pages/Ledgers.tsx"));
const Terminal = lazy(() => import("./pages/Terminal.tsx"));
const Analytics = lazy(() => import("./pages/Analytics.tsx"));
const Scan = lazy(() => import("./pages/Scan.tsx"));
const Catalog = lazy(() => import("./pages/Catalog.tsx"));
const CreditDetail = lazy(() => import("./pages/CreditDetail.tsx"));
const Submit = lazy(() => import("./pages/Submit.tsx"));
const Book = lazy(() => import("./pages/Book.tsx"));
const Checkout = lazy(() => import("./pages/Checkout.tsx"));
const Admin = lazy(() => import("./pages/Admin.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

// Simple loading fallback for route transitions
function RouteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  );
}

/** Silent error boundary — if VlyToolbar crashes it renders nothing instead of
 *  crashing the whole app (e.g. hook errors in the browser runtime). */
class ToolbarErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    console.warn("[VlyToolbar] Caught error, toolbar disabled:", err.message);
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

/** Hard guard so runtime errors never leave the preview as a blank page. */
class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string; stack: string }
> {
  state = { hasError: false, message: "", stack: "" };
  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error.message || "Unknown runtime error",
      stack: error.stack || "",
    };
  }
  componentDidCatch(err: Error) {
    console.error("[Preview] Root crash:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-lg text-center">
            <p className="text-sm font-semibold">Preview runtime error</p>
            <p className="mt-2 text-xs text-muted-foreground break-words">
              {this.state.message}
            </p>
            {this.state.stack && (
              <pre className="mt-3 text-left text-[10px] leading-4 text-muted-foreground/80 max-h-40 overflow-auto rounded border border-border/60 p-2">
                {this.state.stack}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);



function RouteSyncer() {
  const location = useLocation();
  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ToolbarErrorBoundary>
        <VlyToolbar />
      </ToolbarErrorBoundary>
      <ConvexAuthProvider client={convex}>
        <BrowserRouter>
          <RouteSyncer />
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route
                path="/auth"
                element={<AuthPage redirectAfterAuth="/dashboard" />}
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth
                    title="Sign in to view your dashboard"
                    description="Your orders, bookings, and posted content live here."
                  >
                    <Dashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/ledgers"
                element={
                  <RequireAuth
                    title="Sign in to open your ledgers"
                    description="Ledger entries and holdings are tied to your account."
                  >
                    <Ledgers />
                  </RequireAuth>
                }
              />
              <Route
                path="/terminal"
                element={
                  <RequireAuth
                    title="Sign in to use the analyst terminal"
                    description="Terminal sessions are tied to your account so requests stay attributable."
                  >
                    <Terminal />
                  </RequireAuth>
                }
              />
              <Route path="/analytics" element={<Analytics />} />
              <Route
                path="/scan"
                element={
                  <RequireAuth
                    title="Sign in to run a scan"
                    description="Scan reports are tied to your account so they stay attributable."
                  >
                    <Scan />
                  </RequireAuth>
                }
              />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/credits/:creditId" element={<CreditDetail />} />
              <Route
                path="/submit"
                element={
                  <RequireAuth
                    title="Sign in to post content"
                    description="Posts and uploads are tied to your account so you can track review status."
                  >
                    <Submit />
                  </RequireAuth>
                }
              />
              <Route
                path="/book"
                element={
                  <RequireAuth
                    title="Sign in to book a call"
                    description="Bookings are stored on your account and appear on your dashboard."
                  >
                    <Book />
                  </RequireAuth>
                }
              />
              <Route
                path="/checkout/:creditId"
                element={
                  <RequireAuth
                    title="Sign in to check out"
                    description="Orders are recorded to your account — checkout never executes a trade automatically."
                  >
                    <Checkout />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAuth
                    title="Sign in to open the admin area"
                    description="Workspace administration needs a signed-in account."
                  >
                    <Admin />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster />
      </ConvexAuthProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
