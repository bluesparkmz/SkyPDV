import { FluentProvider, webDarkTheme, webLightTheme } from "@fluentui/react-components";
import { ThemeProvider, useTheme } from "next-themes";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { SkyPDV } from "@/components/SkyPDV";
import { Login } from "@/components/Login";
import { LandingPage } from "@/components/LandingPage";
import { NativeLandingPage } from "@/components/NativeLandingPage";
import { terminalApi, ApiError } from "@/services/api";
import { TerminalSetup } from "@/components/TerminalSetup";
import { IS_LOCAL_APP, IS_NEUTRALINO_APP } from "@/config";

const AppContent = () => {
  const { resolvedTheme } = useTheme();
  const { isAuthenticated, isLoading } = useAuth();
  const [setupNonce, setSetupNonce] = useState(0);
  const [showLogin, setShowLogin] = useState(false);
  const isNeutralino = IS_NEUTRALINO_APP;

  const terminalQuery = useQuery({
    queryKey: ["terminal", setupNonce],
    queryFn: () => terminalApi.get(),
    enabled: isAuthenticated,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  const devLogin = IS_LOCAL_APP && new URLSearchParams(window.location.search).get("dev-login") === "1";
  if (devLogin) return <Login />;

  if (!isAuthenticated) {
    return showLogin ? (
      <Login />
    ) : isNeutralino ? (
      <NativeLandingPage onLoginClick={() => setShowLogin(true)} />
    ) : (
      <ThemeProvider attribute="class" forcedTheme="light" enableSystem={false}>
        <LandingPage onLoginClick={() => setShowLogin(true)} />
      </ThemeProvider>
    );
  }

  const terminalNotSetup =
    terminalQuery.isError &&
    terminalQuery.error instanceof ApiError &&
    terminalQuery.error.status === 404 &&
    terminalQuery.error.message === "PDV not setup";

  if (terminalQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <FluentProvider theme={resolvedTheme === "dark" ? webDarkTheme : webLightTheme}>
      {terminalNotSetup ? (
        <TerminalSetup onSuccess={() => setSetupNonce((v) => v + 1)} />
      ) : (
        <SkyPDV />
      )}
    </FluentProvider>
  );
};

const Index = () => {
  return <AppContent />;
};

export default Index;
