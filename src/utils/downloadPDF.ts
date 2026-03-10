import type { RefObject } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

/**
 * Generates a PDF from a DOM element using html2canvas + jsPDF.
 * Supports multi-page output with configurable margins.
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

    const el = ref.current;

    const originalStyles = {
        height: el.style.height,
        maxHeight: el.style.maxHeight,
        overflow: el.style.overflow,
        paddingBottom: el.style.paddingBottom,
    };

    try {
        // FIX 1: Apply style changes BEFORE reading dimensions.
        // The original code read scrollHeight before removing height/overflow constraints,
        // meaning the captured height could be smaller than the fully-rendered element.
        el.style.height = "auto";
        el.style.maxHeight = "none";
        el.style.overflow = "visible";

        // FIX 2: Prevent CSS margin-bottom collapse on the last child.
        // scrollHeight does not include the margin-bottom of the last child element
        // when it collapses through the container boundary (e.g. Tailwind's mb-12).
        // Adding 1px of padding-bottom forces the container to "own" that space,
        // so scrollHeight captures the full rendered height including trailing margins.
        el.style.paddingBottom = "1px";

        // Double requestAnimationFrame ensures the browser has fully reflowed
        // the layout before we measure anything.
        await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );

        // Read dimensions AFTER reflow so values reflect the fully expanded element.
        const fullHeight = el.scrollHeight;
        const elWidth = el.getBoundingClientRect().width;

        // Scale 1.5 instead of 2: still sharp enough for print (144 dpi effective)
        // but reduces canvas pixel count by ~44%, significantly shrinking the output file.
        const CAPTURE_SCALE = 1.5;

        const canvas = await html2canvas(el, {
            scale: CAPTURE_SCALE,
            useCORS: true,
            backgroundColor: "#ffffff",
            width: elWidth,
            height: fullHeight,
            windowWidth: 1200, // Large enough to avoid triggering mobile breakpoints
            onclone: (_doc, element) => {
                // Force full height in the cloned document used by html2canvas internally.
                element.style.height = `${fullHeight}px`;
                element.style.maxHeight = "none";
                element.style.overflow = "visible";

                // Remove overflow/height constraints from all ancestors in the clone
                // to prevent any ancestor from clipping the captured content.
                let parent = element.parentElement;
                while (parent && parent !== _doc.body) {
                    parent.style.overflow = "visible";
                    parent.style.height = "auto";
                    parent.style.maxHeight = "none";
                    parent = parent.parentElement;
                }

                // html2canvas does not support oklab/oklch color spaces.
                // Replace them with safe fallback colors to avoid rendering artifacts.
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

        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

        const marginTop = 18;
        const marginRight = 18;
        const marginBottom = 18;
        const marginLeft = 20;

        const pageW = pdf.internal.pageSize.getWidth();  // 210mm
        const pageH = pdf.internal.pageSize.getHeight(); // 297mm
        const contentW = pageW - marginLeft - marginRight;
        const contentH = pageH - marginTop - marginBottom;

        // Derive px-per-mm ratio from actual canvas width vs PDF content width.
        const pxPerMm = canvas.width / contentW;

        // FIX 3: Subtract a 2px buffer before computing page height in pixels.
        // When converting mm → px → mm → jsPDF internal points, floating-point
        // rounding accumulates across pages and can cause the last rendered row of
        // each slice to overflow the PDF page boundary by a fraction of a mm,
        // producing a consistent ~1–2px clip at the bottom of every page.
        // The 2px buffer keeps each slice safely within the content area.
        const pageHeightPx = Math.floor(contentH * pxPerMm) - 2;
        const totalPages = Math.ceil(canvas.height / pageHeightPx);

        for (let page = 0; page < totalPages; page++) {
            if (page > 0) pdf.addPage();

            // Pixel boundaries for this page's slice.
            const srcYpx = page * pageHeightPx;
            const endYpx = Math.min(srcYpx + pageHeightPx, canvas.height); // Clamp last page
            const sliceHpx = endYpx - srcYpx;

            // Convert slice height from px back to mm for jsPDF addImage.
            const sliceHmm = sliceHpx / pxPerMm;

            // Crop the canvas to only this page's vertical slice.
            // Fill with white first so JPEG has no transparent/black bleed artifacts.
            const sliceCanvas = document.createElement("canvas");
            sliceCanvas.width = canvas.width;
            sliceCanvas.height = sliceHpx;

            const ctx = sliceCanvas.getContext("2d")!;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
                canvas,
                0, srcYpx,              // Source: start at this page's Y offset
                canvas.width, sliceHpx, // Source: full width, one page tall
                0, 0,                   // Destination: top-left of slice canvas
                canvas.width, sliceHpx,
            );

            // JPEG at quality 0.92: visually lossless for text/CV content,
            // typically 5–10x smaller than the equivalent PNG.
            const imgData = sliceCanvas.toDataURL("image/jpeg", 0.92);

            // Place the image within the margin boundaries on the PDF page.
            pdf.addImage(imgData, "JPEG", marginLeft, marginTop, contentW, sliceHmm);
        }

        pdf.save(`${filename}.pdf`);
    } catch (error) {
        console.error("PDF generation failed", error);
        alert("Failed to generate PDF. Please try again.");
    } finally {
        // Always restore the original inline styles, whether generation
        // succeeded or failed, so the UI is not left in a broken state.
        el.style.height = originalStyles.height;
        el.style.maxHeight = originalStyles.maxHeight;
        el.style.overflow = originalStyles.overflow;
        el.style.paddingBottom = originalStyles.paddingBottom;
        onEnd();
    }
}