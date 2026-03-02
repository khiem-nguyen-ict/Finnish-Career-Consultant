import { useState, useEffect } from "react";
import App from "./App";
import { resetSession } from "./services/gemini";

export default function Root() {
  const [appKey, setAppKey] = useState(0);
  const [pendingPayload, setPendingPayload] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      // Security: only accept messages from same origin
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "CV_TAILOR_TRANSFER") return;

      const payload = event.data.payload as string;
      if (!payload?.trim()) return;

      // 1. Reset Gemini service (module-level state)
      resetSession();

      // Wait 3 seconds, then remount App with the new payload
      setTimeout(() => {
        setPendingPayload(payload);
        setAppKey((k) => k + 1);
      }, 1000);
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return <App key={appKey} initialPayload={pendingPayload} />;
}
