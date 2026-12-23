import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  Desktop24Regular,
  Box24Regular,
  ClipboardTaskListLtr24Regular,
  Receipt24Regular,
  ChartMultiple24Regular,
  Settings24Regular,
  Person24Regular,
  GridDots24Regular,
  DocumentText24Regular,
  Tag24Regular,
  Wrench24Regular,
  Food24Regular,
  ArrowImport24Regular,
  WeatherMoon24Regular,
  WeatherSunny24Regular,
  Money24Regular,
} from "@fluentui/react-icons";
import { Screen } from "@/types/screen";
import { useIsAdmin } from "@/hooks/useIsAdmin";

interface TaskbarProps {
  onStartClick: () => void;
  isStartOpen: boolean;
  currentScreen: Screen;
  onNavigate: (screen: Screen) => void;
}

const taskbarApps: { screen: Screen; icon: React.FC<React.SVGProps<SVGSVGElement>>; title: string }[] = [
  { screen: "pdv", icon: Desktop24Regular, title: "SkyPDV" },
  { screen: "overview", icon: ArrowImport24Regular, title: "Fornecimentos" },
  { screen: "products", icon: Box24Regular, title: "Produtos" },
  { screen: "services", icon: Wrench24Regular, title: "Serviços" },
  { screen: "categories", icon: Tag24Regular, title: "Categorias" },
  { screen: "stock", icon: ClipboardTaskListLtr24Regular, title: "Estoque" },
  { screen: "kitchen", icon: Food24Regular, title: "Cozinha" },
  { screen: "tabs", icon: DocumentText24Regular, title: "Contas" },
  { screen: "sales", icon: Receipt24Regular, title: "Vendas" },
  { screen: "reports", icon: ChartMultiple24Regular, title: "Relatórios" },
  { screen: "finance", icon: Money24Regular, title: "Finanças" },
];

export function Taskbar({ onStartClick, isStartOpen, currentScreen, onNavigate }: TaskbarProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const isAdmin = useIsAdmin();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const items: {
    key: string;
    onClick: () => void;
    active: boolean;
    title: string;
    content: React.ReactNode;
  }[] = [
    {
      key: "start",
      onClick: onStartClick,
      active: isStartOpen,
      title: "Menu Iniciar",
      content: (
        <div className="w-5 h-5 bg-primary rounded-sm flex items-center justify-center text-white">
          <GridDots24Regular className="w-4 h-4" />
        </div>
      ),
    },
    ...taskbarApps.filter((app) => app.screen !== "finance" || isAdmin).map((app) => ({
      key: app.screen,
      onClick: () => onNavigate(app.screen),
      active: currentScreen === app.screen,
      title: app.title,
      content: <app.icon className="w-6 h-6" />,
    })),
    {
      key: "settings",
      onClick: () => onNavigate("settings"),
      active: currentScreen === "settings",
      title: "Configurações",
      content: <Settings24Regular className="w-6 h-6" />,
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 h-12 bg-card text-foreground border-t border-border/60 flex items-center justify-center px-2 md:px-3 z-50 mx-2 mb-2 md:mx-0 md:mb-0 rounded-xl md:rounded-none shadow-lg md:shadow-none overflow-visible">
      {/* Center icons */}
      <div className="flex items-center gap-0.5 md:gap-1 bg-white/5 rounded-lg px-1 md:px-2 py-1 overflow-x-auto md:overflow-visible max-w-full">
        {items.map((item) => (
          <button
            key={item.key}
            onClick={item.onClick}
            className={`taskbar-icon group shrink-0 relative flex items-center justify-center ${item.active ? "active" : ""}`}
            aria-label={item.title}
          >
            {/* Half-circle: same width as button, anchored at top of taskbar, slides up on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-0 w-10 h-5 rounded-t-full bg-card border-2 border-b-0 border-primary/60 opacity-0 -translate-y-2 transition-all duration-200 ease-out group-hover:opacity-100 group-hover:translate-y-0"
            />
            {/* Floating label above the half-circle */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-7 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-medium shadow-md opacity-0 translate-y-1 transition-all duration-200 ease-out group-hover:opacity-100 group-hover:translate-y-0 z-20"
            >
              {item.title}
            </span>
            {/* Icon that scales up and lifts on hover */}
            <span className="relative z-10 flex items-center justify-center transition-all duration-200 ease-out group-hover:scale-[1.3] group-hover:-translate-y-2 group-hover:text-primary">
              {item.content}
            </span>
          </button>
        ))}
      </div>

      {/* Right section - System tray */}
      <div className="absolute right-2 md:right-3 hidden md:flex items-center gap-1 md:gap-2 text-foreground text-xs">
        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          title={isDark ? "Mudar para tema claro" : "Mudar para tema escuro"}
          aria-label="Alternar tema"
          className="flex items-center justify-center p-1.5 rounded hover:bg-muted transition-colors"
        >
          {isDark ? <WeatherSunny24Regular className="w-4 h-4 text-amber-400" /> : <WeatherMoon24Regular className="w-4 h-4" />}
        </button>
        <div className="hidden sm:flex items-center gap-2 px-2 py-1 rounded hover:bg-muted cursor-pointer text-base">
          <Person24Regular className="w-4 h-4" />
        </div>
        <div className="flex flex-col items-end px-1 md:px-2 py-1 rounded hover:bg-muted cursor-pointer">
          <span className="font-medium text-[10px] md:text-xs">{formatTime(currentTime)}</span>
          <span className="text-muted-foreground text-[9px] md:text-xs hidden sm:block">{formatDate(currentTime)}</span>
        </div>
      </div>
    </div>
  );
}
