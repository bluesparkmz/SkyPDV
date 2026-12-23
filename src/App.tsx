import { useEffect, useRef, useState } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Manager from "./pages/Manager";
import NotFound from "./pages/NotFound";
import AuthSkyPDV from "./pages/AuthSkyPDV";
import { API_URL, IS_LOCAL_APP } from "@/config";

const queryClient = new QueryClient();

function LocalApiGuard({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"checking" | "ready" | "offline">(IS_LOCAL_APP ? "checking" : "ready");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!IS_LOCAL_APP) return;
    let cancelled = false;
    const check = async () => {
      try {
        const response = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(2500) });
        if (!cancelled) setState(response.ok ? "ready" : "offline");
      } catch {
        if (!cancelled) setState("offline");
      }
    };
    void check();
    return () => { cancelled = true; };
  }, [attempt]);

  if (state === "checking") {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc] text-[#26325f]"><div className="text-center"><img src="/logo.png" alt="SkyPDV" className="mx-auto mb-5 h-24 w-24 rounded-2xl object-contain" /><h1 className="text-2xl font-bold">SkyPDV</h1><p className="mt-2 text-sm text-slate-500">A iniciar o sistema local...</p></div></div>;
  }

  if (state === "offline") {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-6 text-[#26325f]"><div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl"><img src="/logo.png" alt="SkyPDV" className="mx-auto mb-5 h-24 w-24 rounded-2xl object-contain" /><h1 className="text-2xl font-bold">SkyPDV</h1><p className="mt-2 text-lg font-semibold">A API local não está disponível</p><p className="mt-2 text-sm leading-6 text-slate-500">O serviço local do SkyPDV ainda não iniciou. Verifique o serviço e tente novamente.</p><div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-left text-xs text-slate-500"><div>Endereço: <span className="font-medium text-slate-700">127.0.0.1:8000</span></div><div className="mt-1">Serviço: <span className="font-medium text-slate-700">SkyPDV Local API</span></div></div><button className="mt-6 w-full rounded-xl bg-[#5b5eea] px-4 py-3 font-semibold text-white transition hover:bg-[#4d50d8]" onClick={() => { setState("checking"); setAttempt((value) => value + 1); }}>Tentar novamente</button></div></div>;
  }

  return <>{children}</>;
}

/**
 * Mantém a base local e o Cloud próximos sem bloquear o caixa.
 *
 * A venda continua sendo criada primeiro no SQLite local. Quando existe
 * internet, esta ponte envia a outbox e baixa as alterações feitas no Cloud.
 * O evento `online` trata a reconexão imediatamente; o intervalo cobre casos
 * em que o sistema operacional não dispara esse evento corretamente.
 */
function LocalSyncBridge() {
  const runningRef = useRef(false);

  useEffect(() => {
    if (!IS_LOCAL_APP) return;

    let disposed = false;
    let timer: number | undefined;

    const syncNow = async () => {
      if (disposed || runningRef.current || !navigator.onLine) return;
      runningRef.current = true;

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 25_000);

      try {
        const response = await fetch(`${API_URL}/local/sync/products`, {
          method: "POST",
          signal: controller.signal,
        });

        // 401 significa que o terminal ainda não foi ligado à conta Cloud;
        // não interrompe o funcionamento offline e será tentado novamente.
        if (!response.ok || disposed) return;

        const result = await response.json().catch(() => ({}));
        const changed = Number(result.events_synced || 0)
          + Number(result.products_imported || 0)
          + Number(result.payment_methods_imported || 0)
          + Number(result.services_imported || 0)
          + Number(result.service_orders_downloaded || 0)
          + Number(result.sales_downloaded || 0)
          + Number(result.outflows_downloaded || 0)
          + Number(result.cash_register_downloaded || 0);

        if (changed > 0) {
          // Atualiza somente os dados usados pelo PDV e pelos relatórios.
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["products"] }),
            queryClient.invalidateQueries({ queryKey: ["catalogProducts"] }),
            queryClient.invalidateQueries({ queryKey: ["categories-list"] }),
            queryClient.invalidateQueries({ queryKey: ["categories"] }),
            queryClient.invalidateQueries({ queryKey: ["paymentMethods"] }),
            queryClient.invalidateQueries({ queryKey: ["services"] }),
            queryClient.invalidateQueries({ queryKey: ["serviceOrders"] }),
            queryClient.invalidateQueries({ queryKey: ["sales"] }),
            queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
            queryClient.invalidateQueries({ queryKey: ["dashboardStats"] }),
            queryClient.invalidateQueries({ queryKey: ["cashRegister"] }),
            queryClient.invalidateQueries({ queryKey: ["cashRegisterHistory"] }),
            queryClient.invalidateQueries({ queryKey: ["salesSummary"] }),
            queryClient.invalidateQueries({ queryKey: ["salesByDay"] }),
            queryClient.invalidateQueries({ queryKey: ["daySales"] }),
            queryClient.invalidateQueries({ queryKey: ["periodicReport"] }),
            queryClient.invalidateQueries({ queryKey: ["outflows"] }),
            queryClient.invalidateQueries({ queryKey: ["reportOutflows"] }),
            queryClient.invalidateQueries({ queryKey: ["sync-status"] }),
          ]);
          window.dispatchEvent(new CustomEvent("skypdv-data-changed"));
        }
      } catch {
        // Sem internet, a API local continua a servir o PDV normalmente.
      } finally {
        window.clearTimeout(timeout);
        runningRef.current = false;
      }
    };

    const onOnline = () => void syncNow();
    const onLocalChanged = () => void syncNow();
    const socket = new WebSocket(`${API_URL.replace(/^http/, "ws")}/ws`);
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "sync.changed") {
          // O evento avisa que o Cloud mudou; primeiro baixa a alteração para
          // o SQLite local e o próprio syncNow invalida as telas depois.
          void syncNow();
        }
      } catch { /* mensagens de hardware continuam compatíveis */ }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("skypdv-local-changed", onLocalChanged);
    void syncNow();
    timer = window.setInterval(() => void syncNow(), 60_000);

    return () => {
      disposed = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("skypdv-local-changed", onLocalChanged);
      socket.close();
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, []);

  return null;
}

function CloudRealtimeBridge() {
  useEffect(() => {
    if (IS_LOCAL_APP) return;

    let disposed = false;
    let socket: WebSocket | null = null;
    let retryTimer: number | undefined;
    let pingTimer: number | undefined;
    let retryDelay = 1000;

    const invalidate = (entity: string) => {
      const keys = entity === "outflow"
        ? ["outflows", "reportOutflows", "cashRegister", "cashRegisterHistory", "dashboard", "dashboardStats"]
        : ["products", "catalogProducts", "categories", "categories-list", "paymentMethods", "services", "serviceOrders", "sales", "dashboard", "dashboardStats", "cashRegister", "cashRegisterHistory", "salesSummary", "salesByDay", "daySales", "periodicReport", "outflows", "reportOutflows"];
      return Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    };

    const connect = () => {
      if (disposed) return;
      const token = localStorage.getItem("skypdv_token");
      if (!token) {
        retryTimer = window.setTimeout(connect, 5000);
        return;
      }
      const wsUrl = `${API_URL.replace(/^http/, "ws")}/skypdv/realtime?token=${encodeURIComponent(token)}`;
      socket = new WebSocket(wsUrl);
      socket.onopen = () => {
        retryDelay = 1000;
        pingTimer = window.setInterval(() => socket?.send("ping"), 20_000);
      };
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "changed") void invalidate(message.entity || "sync");
        } catch {
          // Ignora mensagens não JSON do servidor.
        }
      };
      socket.onclose = () => {
        if (pingTimer !== undefined) window.clearInterval(pingTimer);
        if (!disposed) {
          retryTimer = window.setTimeout(connect, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30_000);
        }
      };
      socket.onerror = () => socket?.close();
    };

    connect();
    return () => {
      disposed = true;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      if (pingTimer !== undefined) window.clearInterval(pingTimer);
      socket?.close();
    };
  }, []);

  return null;
}

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
    <LocalApiGuard>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LocalSyncBridge />
          <CloudRealtimeBridge />
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/manager" element={<Manager />} />
                <Route path="/auth/skypdv" element={<AuthSkyPDV />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </LocalApiGuard>
  </ThemeProvider>
);

export default App;
