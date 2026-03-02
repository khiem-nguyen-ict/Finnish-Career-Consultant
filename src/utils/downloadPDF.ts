import type { RefObject } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

/**
 * Attempts to generate a PDF from a DOM element.
 * First tries PDFShift (server-side, high quality).
 * Falls back to html2canvas + jsPDF (client-side).
 *
 * @param ref       React ref pointing to the element to capture.
 * @param filename  Base filename (without .pdf extension).
 * @param onStart   Called when generation begins.
 * @param onEnd     Called when generation ends (success or failure).
 */
export async function downloadPDF(
  ref: RefObject<HTMLDivElement | null>,
  filename: string,
  onStart: () => void,
  onEnd: () => void,
): Promise<void> {
  if (!ref.current) return;
  onStart();

  const htmlContent = `<!DOCTYPE html><html><head><style>
    body { margin: 0; font-family: sans-serif; }
    * { box-sizing: border-box; }
  </style></head><body>${ref.current.outerHTML}</body></html>`;

  try {
    let pdfBlob: Blob | null = null;

    // --- Attempt 1: PDFShift ---
    try {
      const pdfshiftRes = await fetch("https://api.pdfshift.io/v3/convert/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": import.meta.env.PDFSHIFT_API_KEY,
        },
        body: JSON.stringify({
          source: htmlContent,
          format: "A4",
          landscape: false,
          use_print: false,
          margin: { top: "18mm", right: "18mm", bottom: "18mm", left: "20mm" },
        }),
      });

      if (pdfshiftRes.ok) {
        pdfBlob = await pdfshiftRes.blob();
      } else {
        console.warn("PDFShift failed:", pdfshiftRes.status, await pdfshiftRes.text());
      }
    } catch (err) {
      console.warn("PDFShift request error:", err);
    }

    if (pdfBlob) {
      const url = window.URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${filename}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      return;
    }

    // --- Attempt 2: html2canvas fallback ---
    console.warn("Falling back to html2canvas...");
    const canvas = await html2canvas(ref.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      windowWidth: 1200,
      onclone: (_doc, element) => {
        element.querySelectorAll<HTMLElement>("*").forEach((el) => {
          const style = window.getComputedStyle(el);
          (
            [
              "color",
              "background-color",
              "border-color",
              "border-top-color",
              "border-bottom-color",
              "border-left-color",
              "border-right-color",
            ] as const
          ).forEach((prop) => {
            const val = style.getPropertyValue(prop);
            if (val?.includes("oklab") || val?.includes("oklch")) {
              el.style.setProperty(
                prop,
                prop.includes("background") ? "#ffffff" : "#000000",
              );
            }
          });
        });
      },
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`${filename}.pdf`);
  } catch (error) {
    console.error("PDF generation failed", error);
    alert("Failed to generate PDF. Please try again.");
  } finally {
    onEnd();
  }
}
