import type { RefObject } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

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
    };

    try {
        el.style.height = "auto";
        el.style.maxHeight = "none";
        el.style.overflow = "visible";

        await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve))
        );

        const canvas = await html2canvas(el, {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            width: el.getBoundingClientRect().width,
            height: el.scrollHeight + 5, // fix shit
            windowWidth: 1200,
        });

        const pdf = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4",
            compress: true,
        });

        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();

        const marginTop = 15;
        const marginRight = 18;
        const marginBottom = 15;
        const marginLeft = 20;

        const contentW = pageW - marginLeft - marginRight;
        const contentH = pageH - marginTop - marginBottom;

        // Scale to fit the entire content within one page
        const scaleX = contentW / canvas.width;
        const scaleY = contentH / canvas.height;
        const scale = Math.min(scaleX, scaleY);

        const imgW = canvas.width * scale;
        const imgH = canvas.height * scale;

        // Center within the content area
        const offsetX = marginLeft + (contentW - imgW) / 2;
        let offsetY = marginTop + (contentH - imgH) / 2;
        if (offsetY > marginTop) offsetY = marginTop;

        pdf.addImage(
            canvas.toDataURL("image/jpeg", 0.92),
            "JPEG",
            offsetX,
            offsetY,
            imgW,
            imgH,
        );

        pdf.save(`${filename}.pdf`);

    } catch (error) {
        console.error("PDF generation failed", error);
        alert("Failed to generate PDF. Please try again.");
    } finally {
        el.style.height = originalStyles.height;
        el.style.maxHeight = originalStyles.maxHeight;
        el.style.overflow = originalStyles.overflow;
        onEnd();
    }
}