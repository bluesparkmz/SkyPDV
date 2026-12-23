import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { IS_LOCAL_APP } from "@/config";
import { Person24Regular, LockClosed24Regular } from "@fluentui/react-icons";

export function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { login, loginWithToken, loginWithBlueSpark } = useAuth();
  const [devToken, setDevToken] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao fazer login. Verifique suas credenciais.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDevToken = async () => {
    setError("");
    setIsLoading(true);
    try { await loginWithToken(devToken); }
    catch (err) { setError(err instanceof Error ? err.message : "Token invÃ¡lido."); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <div className="w-full max-w-md">
        <Card className="acrylic-surface border-border/50 shadow-strong">
          <CardHeader className="text-center space-y-2 pb-6">
            <div className="flex justify-center mb-3">
              <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-sm border border-border/40 flex items-center justify-center overflow-hidden">
                <img
                  src="/logo.png"
                  alt="SkyPDV"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Bem-vindo</CardTitle>
            <CardDescription className="text-base">
              Faça login para acessar o sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium">
                  Email ou utilizador
                </Label>
                <div className="relative">
                  <Person24Regular className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="username"
                    type="text"
                    placeholder="Digite seu email ou utilizador"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-10 h-11"
                    required
                    disabled={isLoading}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Senha
                </Label>
                <div className="relative">
                  <LockClosed24Regular className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-11"
                    required
                    disabled={isLoading}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 text-base font-medium"
                disabled={isLoading}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>

              {IS_LOCAL_APP && (
                <div className="space-y-2 border-t pt-4">
                  <Label htmlFor="dev-token">Login temporÃ¡rio de desenvolvimento (token Cloud)</Label>
                  <Input id="dev-token" type="password" placeholder="Cole o access token aqui" value={devToken} onChange={(e) => setDevToken(e.target.value)} disabled={isLoading} />
                  <Button type="button" variant="secondary" className="w-full" onClick={handleDevToken} disabled={isLoading || !devToken.trim()}>
                    Entrar e sincronizar dados
                  </Button>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                className="w-full h-11 text-base font-medium"
                onClick={() => {
                  const next = "/";
                  loginWithBlueSpark(next);
                }}
                disabled={isLoading}
              >
                Entrar com BlueSpark Accounts
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          <p>Sistema de Vendas SkyPDV</p>
        </div>
      </div>
    </div>
  );
}
