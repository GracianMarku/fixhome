"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const Installation = createContext<ReactNode>(null);

// Keep browser-only connectivity checks out of the server render.
function subscribeConnection(update: () => void) {
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  };
}

// This hint does not replace checking the response to every operation.
export function ConnectionStatus() {
  const online = useSyncExternalStore(subscribeConnection, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div role="status" className="sticky top-(--safe-top) z-50 bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-950">
      Nuk keni lidhje me internetin. Veprimet nuk mund të ruhen.
    </div>
  );
}

// Register once in the production root and hold the native prompt across client navigation.
export function AppInstallation({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [ios, setIos] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !window.isSecureContext) return;
    if ("serviceWorker" in navigator) {
      // Registration failure must not prevent normal online use.
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }

    const display = window.matchMedia("(display-mode: standalone)");
    const standalone = () => display.matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    const safari = /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
    const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    function hide() {
      setPrompt(null);
      setIos(false);
      setFailed(false);
    }

    function capture(event: Event) {
      if (standalone()) return;
      event.preventDefault();
      setPrompt(event as InstallPrompt);
      setFailed(false);
    }

    function updateDisplay() {
      if (standalone()) hide();
      else setIos(appleMobile && safari);
    }

    updateDisplay();
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", hide);
    display.addEventListener("change", updateDisplay);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", hide);
      display.removeEventListener("change", updateDisplay);
    };
  }, []);

  // Both acceptance and dismissal consume the browser's single-use invitation.
  async function install() {
    if (!prompt) return;
    setPrompt(null);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setFailed(true);
    }
  }

  let option: ReactNode = null;
  if (prompt) {
    option = (
      <button type="button" onClick={install}
        className="mt-3 block min-h-11 rounded-xl border border-teal-200 bg-white px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50">
        Instalo aplikacionin
      </button>
    );
  } else if (ios) {
    option = <p className="mt-3 text-sm">Për instalim në Safari, hapni menynë e ndarjes dhe zgjidhni “Shto në ekranin kryesor”.</p>;
  } else if (failed) {
    option = <p role="alert" className="mt-3 text-sm">Instalimi nuk u hap. Provoni nga menyja e shfletuesit.</p>;
  }

  return <Installation.Provider value={option}>{children}</Installation.Provider>;
}

// Show the option only on the public homepage and in the signed-in navigation.
export function InstallButton() {
  return useContext(Installation);
}
