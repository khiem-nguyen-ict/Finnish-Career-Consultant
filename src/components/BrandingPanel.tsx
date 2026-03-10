import { motion } from "motion/react";
import { Palette, Download, Loader2 } from "lucide-react";
import type { CVData, CoverLetterData } from "../types";
import StripeBuyButton from "./StripeBuyButton";

interface Props {
  cvData: CVData | null;
  coverLetterData: CoverLetterData | null;
  brandingColor: string;
  targetCompany: string;
  isGeneratingPDF: boolean;
  onColorChange: (color: string) => void;
  onTargetCompanyChange: (company: string) => void;
  onDownloadCV: () => void;
  onDownloadCoverLetter: () => void;
}

export function BrandingPanel({
  cvData,
  coverLetterData,
  brandingColor,
  targetCompany,
  isGeneratingPDF,
  onColorChange,
  onTargetCompanyChange,
  onDownloadCV,
  onDownloadCoverLetter,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-black/5 rounded-3xl p-8 space-y-8 shadow-xl"
    >
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center">
          <Palette size={24} />
        </div>
        <div>
          <h3 className="text-lg font-bold">Branding & PDF Export</h3>
          <p className="text-sm text-black/40">Customize and generate your professional documents</p>
        </div>
      </div>

      {/* Color picker */}
      <div className="space-y-4">
        <label className="text-xs font-bold uppercase tracking-widest text-black/40">
          Branding Color
        </label>
        <div className="flex items-center gap-4">
          <input
            type="color"
            value={brandingColor}
            onChange={(e) => onColorChange(e.target.value)}
            className="w-12 h-12 rounded-xl border-none cursor-pointer overflow-hidden"
          />
          <input
            type="text"
            value={brandingColor}
            onChange={(e) => onColorChange(e.target.value)}
            className="flex-1 bg-[#f5f5f5] border-none rounded-xl px-4 py-2 text-sm font-mono focus:ring-2 focus:ring-black/5 outline-none"
          />
        </div>
      </div>

      {/* Target Company for CV */}
      {cvData && (
        <div className="space-y-4">
          <label className="text-xs font-bold uppercase tracking-widest text-black/40">
            Target Company (for CV filename)
          </label>
          <input
            type="text"
            value={targetCompany}
            onChange={(e) => onTargetCompanyChange(e.target.value)}
            placeholder="e.g. Nokia, Kone, Rovio..."
            className="w-full bg-[#f5f5f5] border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-black/5 outline-none"
          />
        </div>
      )}

      <StripeBuyButton />

      {/* Download buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
        {cvData && (
          <button
            onClick={onDownloadCV}
            disabled={isGeneratingPDF}
            className="flex items-center justify-center gap-3 bg-black text-white py-4 rounded-2xl text-sm font-bold hover:bg-black/80 transition-all disabled:opacity-30"
          >
            {isGeneratingPDF ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
            Download Tailored CV
          </button>
        )}
        {coverLetterData && (
          <button
            onClick={onDownloadCoverLetter}
            disabled={isGeneratingPDF}
            className="flex items-center justify-center gap-3 bg-white text-black border-2 border-black py-4 rounded-2xl text-sm font-bold hover:bg-black/5 transition-all disabled:opacity-30"
          >
            {isGeneratingPDF ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
            Download Cover Letter
          </button>
        )}
      </div>

      <div className="p-4 bg-black/5 rounded-2xl">
        <p className="text-[10px] text-black/40 text-center uppercase tracking-widest font-bold">
          Finnish Style: Minimal • Factual • Impactful
        </p>
      </div>
    </motion.div>
  );
}
