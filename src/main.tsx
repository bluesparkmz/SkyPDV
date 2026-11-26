import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { toast } from "sonner";
import App from "./App.tsx";
import "./index.css";

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    toast("Nova versão do SkyPDV disponível", {
      description: "Clique em atualizar quando terminar a operação atual.",
      duration: Infinity,
      action: {
        label: "Atualizar",
        onClick: () => {
          void updateSW(true);
        },
      },
    });
  },
});

createRoot(document.getElementById("root")!).render(<App />);
