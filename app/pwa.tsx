"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const Installation = createContext<ReactNode>(null);
const iosInstructions = "Hapni FixHome në Safari. Prekni butonin e ndarjes, zgjidhni “Shto në ekranin kryesor” dhe pastaj “Shto”.";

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
  const instructions = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !window.isSecureContext) return;
    if ("serviceWorker" in navigator) {
      // Registration failure must not prevent normal online use.
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }

    const display = window.matchMedia("(display-mode: standalone)");
    const standalone = () => display.matches || (navigator as Navigator & { standalone?: boolean }).standalone;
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
      else setIos(appleMobile);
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
    if (!prompt) {
      if (instructions.current?.showModal) instructions.current.showModal();
      else window.alert(iosInstructions);
      return;
    }
    setPrompt(null);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setFailed(true);
    }
  }

  let option: ReactNode = null;
  if (prompt || ios) {
    option = (
      <>
        <button type="button" onClick={install} aria-haspopup={prompt ? undefined : "dialog"}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-200 bg-white px-2 py-1.5 text-left text-xs font-semibold text-teal-900 hover:bg-teal-50 sm:px-3 sm:text-sm">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className="shrink-0"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
          </svg>
          Instalo aplikacionin
        </button>
        {!prompt && (
          <dialog ref={instructions} aria-label="Instalo aplikacionin" className="m-auto w-[min(22rem,90vw)] rounded-2xl bg-white p-5 text-sm leading-6 text-stone-800 shadow-xl backdrop:bg-stone-950/30">
            <p>{iosInstructions}</p>
            <button type="button" onClick={() => instructions.current?.close()}
              className="mt-3 min-h-11 rounded-xl bg-teal-800 px-4 font-semibold text-white">Mbyll</button>
          </dialog>
        )}
      </>
    );
  } else if (failed) {
    option = <p role="alert" className="mt-3 text-sm">Instalimi nuk u hap. Provoni nga menyja e shfletuesit.</p>;
  }

  return <Installation.Provider value={option}>{children}</Installation.Provider>;
}

// Share installation controls between the website header and admin sidebar.
export function InstallButton() {
  return useContext(Installation);
}
