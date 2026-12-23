interface NativeLandingPageProps {
  onLoginClick: () => void;
}

export function NativeLandingPage({ onLoginClick }: NativeLandingPageProps) {
  return (
    <main className="h-screen w-screen overflow-hidden bg-[#f7f8fc] text-[#172554]">
      <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-6 py-5 sm:px-10 lg:px-16">
        <header className="flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="SkyPDV" className="h-11 w-11 rounded-xl object-contain" />
            <div>
              <div className="text-xl font-bold tracking-tight text-[#172554]">SkyPDV</div>
              <div className="text-xs text-slate-500">Sistema de vendas</div>
            </div>
          </div>
          <span className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-medium text-indigo-600 shadow-sm">Aplicativo desktop</span>
        </header>

        <section className="grid min-h-0 flex-1 items-center gap-8 py-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-8">
          <div className="min-w-0">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600"><span className="h-2 w-2 rounded-full bg-emerald-500" />PDV local pronto para trabalhar</div>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-[#172554] sm:text-5xl lg:text-6xl">Venda mais com o seu caixa sempre disponível.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">O SkyPDV funciona com a API local, mantém o seu negócio operacional e sincroniza os dados quando a internet estiver disponível.</p>
            <div className="mt-7 flex flex-wrap gap-3 text-sm text-slate-600"><span className="rounded-lg bg-white px-3 py-2 shadow-sm">Funciona offline</span><span className="rounded-lg bg-white px-3 py-2 shadow-sm">Dados locais</span><span className="rounded-lg bg-white px-3 py-2 shadow-sm">Sincronização segura</span></div>
          </div>

          <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-indigo-100/60 sm:p-9">
            <img src="/logo.png" alt="SkyPDV" className="mx-auto h-20 w-20 rounded-2xl object-contain" />
            <h2 className="mt-5 text-center text-2xl font-bold text-[#172554]">Bem-vindo ao SkyPDV</h2>
            <p className="mt-2 text-center text-sm leading-6 text-slate-500">Entre para abrir o seu terminal e começar as vendas.</p>
            <button type="button" onClick={onLoginClick} className="mt-7 w-full rounded-xl bg-[#5b5eea] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-[#4d50d8] focus:outline-none focus:ring-4 focus:ring-indigo-200">Entrar no sistema</button>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400"><span className="h-2 w-2 rounded-full bg-emerald-500" />API local disponível</div>
          </div>
        </section>

        <footer className="flex shrink-0 items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-400"><span>SkyPDV · Sistema de Vendas</span><span>Seguro e preparado para o seu negócio</span></footer>
      </div>
    </main>
  );
}