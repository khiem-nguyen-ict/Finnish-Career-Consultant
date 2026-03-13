import type { RefObject } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

/**
 * Generates a PDF from a DOM element using html2canvas + jsPDF.
 * Multi-page, no overlap between pages.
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

        // Expand element fully before capture
        el.style.height = "auto";
        el.style.maxHeight = "none";
        el.style.overflow = "visible";

        // Prevent margin collapse at bottom
        el.style.paddingBottom = "1px";

        await new Promise((resolve) =>
            requestAnimationFrame(() =>
                requestAnimationFrame(resolve)
            )
        );

        const fullHeight = el.scrollHeight;
        const elWidth = el.getBoundingClientRect().width;

        const CAPTURE_SCALE = 1.5;

        const canvas = await html2canvas(el, {
            scale: CAPTURE_SCALE,
            useCORS: true,
            backgroundColor: "#ffffff",
            width: elWidth,
            height: fullHeight,
            windowWidth: 1200,

            onclone: (_doc, element) => {

                element.style.height = `${fullHeight}px`;
                element.style.maxHeight = "none";
                element.style.overflow = "visible";

                let parent = element.parentElement;

                while (parent && parent !== _doc.body) {

                    parent.style.overflow = "visible";
                    parent.style.height = "auto";
                    parent.style.maxHeight = "none";

                    parent = parent.parentElement;
                }

                // Replace unsupported oklch / oklab colors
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
                                prop.includes("background")
                                    ? "#ffffff"
                                    : "#000000",
                            );

                        }

                    });

                });

            },
        });

        const pdf = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4",
            compress: true,
        });

        const marginTop = 15;
        const marginRight = 18;
        const marginBottom = 15;
        const marginLeft = 20;

        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();

        const contentW = pageW - marginLeft - marginRight;
        const contentH = pageH - marginTop - marginBottom;

        const pxPerMm = canvas.width / contentW;
        const mmPerPx = 1 / pxPerMm;

        // Height of one PDF page in canvas pixels
        const pageHeightPx = Math.round(contentH * pxPerMm);

        const totalPages = Math.ceil(canvas.height / pageHeightPx);

        for (let page = 0; page < totalPages; page++) {

            if (page > 0) pdf.addPage();

            const srcYpx = page * pageHeightPx;

            const sliceHpx = Math.min(
                pageHeightPx,
                canvas.height - srcYpx
            );

            const sliceHmm = sliceHpx * mmPerPx;

            const sliceCanvas = document.createElement("canvas");

            sliceCanvas.width = canvas.width;
            sliceCanvas.height = sliceHpx;

            const ctx = sliceCanvas.getContext("2d")!;

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(
                0,
                0,
                sliceCanvas.width,
                sliceCanvas.height
            );

            ctx.drawImage(
                canvas,
                0,
                srcYpx,
                canvas.width,
                sliceHpx,
                0,
                0,
                canvas.width,
                sliceHpx,
            );

            const imgData = sliceCanvas.toDataURL(
                "image/jpeg",
                0.92
            );

            pdf.addImage(
                imgData,
                "JPEG",
                marginLeft,
                marginTop,
                contentW,
                sliceHmm
            );

            // Free memory
            sliceCanvas.width = 0;
            sliceCanvas.height = 0;
        }

        pdf.save(`${filename}.pdf`);

    } catch (error) {

        console.error("PDF generation failed", error);

        alert("Failed to generate PDF. Please try again.");

    } finally {

        el.style.height = originalStyles.height;
        el.style.maxHeight = originalStyles.maxHeight;
        el.style.overflow = originalStyles.overflow;
        el.style.paddingBottom = originalStyles.paddingBottom;

        onEnd();
    }
}
