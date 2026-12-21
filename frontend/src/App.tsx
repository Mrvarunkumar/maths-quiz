import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

const Home = lazy(() => import("@/pages/Home"));
const Participant = lazy(() => import("@/pages/Participant"));
const Admin = lazy(() => import("@/pages/Admin"));

function RouteLoader() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-screen items-center justify-center gap-3 bg-bg font-mono text-xs uppercase tracking-[1.4px] text-violet-light">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet/25 border-t-cyan" />
      Loading MathQuest…
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/play/:qrToken" element={<Participant />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
