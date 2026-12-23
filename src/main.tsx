import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { toast } from "sonner";
import { init as initNeutralino } from "@neutralinojs/lib";
import App from "./App.tsx";
import "./index.css";
import { IS_LOCAL_APP, IS_NEUTRALINO_APP } from "./config";

if (IS_NEUTRALINO_APP) {
  initNeutralino();
}

const updateSW = IS_LOCAL_APP || IS_NEUTRALINO_APP ? undefined : registerSW({
  immediate: true,
  onNeedRefresh() {
    toast("Nova versão do SkyPDV disponível", {
      description: "Clique em atualizar quando terminar a operação atual.",
      duration: Infinity,
      action: {
        label: "Atualizar",
        onClick: () => {
          void updateSW?.(true);
        },
      },
    });
  },
});

createRoot(document.getElementById("root")!).render(<App />);
