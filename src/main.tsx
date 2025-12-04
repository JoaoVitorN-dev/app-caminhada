/// <reference types="./vite-env.d.ts" />
  import { createRoot } from "react-dom/client";
  import App from "./App.tsx";
  import "./index.css";
  import "leaflet/dist/leaflet.css";
  import { NotificationService } from "./services/notificationService";

  // Registrar Service Worker para notificações
  if ('serviceWorker' in navigator) {
    NotificationService.registerServiceWorker().then((registration: ServiceWorkerRegistration | undefined) => {
      if (registration) {
        console.log('Service Worker registrado com sucesso');
      }
    });
  }

  createRoot(document.getElementById("root")!).render(<App />);