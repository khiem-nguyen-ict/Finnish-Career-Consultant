import { CheckCircle2, FileText, ArrowRight } from "lucide-react";

export function InfoCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white p-5 rounded-2xl border border-black/5 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 size={18} />
          </div>
          <h3 className="text-sm font-semibold">Finnish Style</h3>
        </div>
        <p className="text-xs text-black/60 leading-relaxed">
          Minimal, factual, and modest. We avoid American-style self-promotion to align with local
          culture.
        </p>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-black/5 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <FileText size={18} />
          </div>
          <h3 className="text-sm font-semibold">ATS Optimized</h3>
        </div>
        <p className="text-xs text-black/60 leading-relaxed">
          Naturally integrated keywords from the Job Description to ensure your CV passes automated
          filters.
        </p>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-black/5 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
            <ArrowRight size={18} />
          </div>
          <h3 className="text-sm font-semibold">Step-by-Step</h3>
        </div>
        <p className="text-xs text-black/60 leading-relaxed">
          We guide you through research, motivation, CV tailoring, and cover letter creation in
          sequence.
        </p>
      </div>
    </div>
  );
}
