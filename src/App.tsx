import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { StoreProvider, useStore } from "./state/store";
import { Shell, ToastHost } from "./components/Shell";
import type { PageId } from "./lib/types";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Requests from "./pages/Requests";
import Equipment from "./pages/Equipment";
import DailyControl from "./pages/DailyControl";
import PMPage from "./pages/PMPage";
import EMPage from "./pages/EMPage";
import Planning from "./pages/Planning";
import Parts from "./pages/Parts";
import Reports from "./pages/Reports";
import Admin from "./pages/Admin";

function AppInner() {
  const { session } = useStore();
  const [page, setPage] = useState<PageId>("dashboard");
  const [param, setParam] = useState<string | undefined>(undefined);

  const go = (p: PageId, id?: string) => {
    setPage(p);
    setParam(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!session) {
    return (
      <>
        <Login />
        <ToastHost />
      </>
    );
  }

  return (
    <>
      <Shell page={page} setPage={(p) => go(p)}>
        <AnimatePresence mode="wait">
          <motion.div key={page} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
            {page === "dashboard" && <Dashboard go={go} />}
            {page === "requests" && <Requests />}
            {page === "equipment" && <Equipment selId={param} setSelId={setParam} />}
            {page === "daily" && <DailyControl />}
            {page === "pm" && <PMPage selId={param} setSelId={setParam} />}
            {page === "em" && <EMPage selId={param} setSelId={setParam} />}
            {page === "planning" && <Planning />}
            {page === "parts" && <Parts />}
            {page === "reports" && <Reports />}
            {page === "admin" && <Admin />}
          </motion.div>
        </AnimatePresence>
      </Shell>
      <ToastHost />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppInner />
    </StoreProvider>
  );
}
