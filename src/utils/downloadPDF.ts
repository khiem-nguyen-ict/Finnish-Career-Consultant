import type { RefObject } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

/**
 * Finds a safe horizontal cut line near expectedY
 * to avoid cutting through text.
 */
function findSafeCut(
    canvas: HTMLCanvasElement,
    expectedY: number,
    searchUp = 200,
): number {
    const ctx = canvas.getContext("2d")!;
    const width = canvas.width;

    const start = Math.max(0, expectedY - searchUp);
    const end = Math.min(canvas.height - 1, expectedY);

    const img = ctx.getImageData(0, start, width, end - start);

    for (let y = end - start - 1; y >= 0; y--) {

        let blank = true;

        let nonWhite = 0;
        let samples = 0;

        for (let x = 0; x < width; x += 4) {

            const i = (y * width + x) * 4;

            const r = img.data[i];
            const g = img.data[i + 1];
            const b = img.data[i + 2];

            samples++;

            if (r < 240 || g < 240 || b < 240) {
                nonWhite++;
            }

        }

        if (nonWhite / samples < 0.02) {
            return start + y;
        }


        if (blank) {
            return start + y;
        }

    }

    return expectedY;
}

/**
 * Generates a PDF from a DOM element using html2canvas + jsPDF.
 * Multi-page with safe page breaks.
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

        el.style.height = "auto";
        el.style.maxHeight = "none";
        el.style.overflow = "visible";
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

        const marginTop = 12;
        const marginRight = 18;
        const marginBottom = 12;
        const marginLeft = 20;

        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();

        const contentW = pageW - marginLeft - marginRight;
        const contentH = pageH - marginTop - marginBottom;

        const pxPerMm = canvas.width / contentW;
        const mmPerPx = 1 / pxPerMm;

        const pageHeightPx = Math.round(contentH * pxPerMm);

        let currentY = 0;
        let pageIndex = 0;

        while (currentY < canvas.height) {

            if (pageIndex > 0) pdf.addPage();

            let expectedCut = currentY + pageHeightPx;

            if (expectedCut < canvas.height) {
                expectedCut = findSafeCut(canvas, expectedCut);
            }

            const sliceHeight = Math.min(
                expectedCut - currentY,
                canvas.height - currentY
            );

            const sliceCanvas = document.createElement("canvas");

            sliceCanvas.width = canvas.width;
            sliceCanvas.height = sliceHeight;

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
                currentY,
                canvas.width,
                sliceHeight,
                0,
                0,
                canvas.width,
                sliceHeight
            );

            const imgData = sliceCanvas.toDataURL(
                "image/jpeg",
                0.92
            );

            const sliceHmm = sliceHeight * mmPerPx;

            pdf.addImage(
                imgData,
                "JPEG",
                marginLeft,
                marginTop,
                contentW,
                sliceHmm
            );

            sliceCanvas.width = 0;
            sliceCanvas.height = 0;

            currentY = expectedCut;
            pageIndex++;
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
