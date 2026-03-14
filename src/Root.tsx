import { useState, useEffect } from "react";
import App from "./App";
import { resetSession } from "./services/gemini";

export default function Root() {
  const [appKey, setAppKey] = useState(0);
  const [pendingPayload, setPendingPayload] = useState<any | undefined>(
    undefined,
  );

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      // Security: only accept messages from same origin
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "CV_TAILOR_TRANSFER") return;

      const payload = event.data.payload as string;
      if (!payload?.trim()) return;

      let data = null;

      try {
        data = JSON.parse(payload);
        if (
          data.jobDescription &&
          data.jobDescription.aboutCompany &&
          data.jobDescription.aboutJob
        ) {
        } else {
          console.error(
            "No jobDescription.aboutCompany or jobDescription.aboutJob found in the JSON data! Skip!",
          );
          console.log(data);
          return;
        }
      } catch (e) {
        console.error("Invalid JSON data: ", e);
      }
      // 1. Reset Gemini service (module-level state)
      resetSession()
        .then(() => {
          // Wait 1 second, then remount App with the new payload
          setTimeout(() => {
            setPendingPayload(data);
            setAppKey((k) => k + 1);
          }, 1000);
        })
        .catch((err) => {
          console.error("Error resetting session:", err);
        });
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return <App key={appKey} initialPayload={pendingPayload} />;
}
