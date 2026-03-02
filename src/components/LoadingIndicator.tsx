import { motion } from "motion/react";
import { Loader2 } from "lucide-react";

export function LoadingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex justify-start"
    >
      <div className="flex gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#f0f0f0] flex items-center justify-center">
          <Loader2 size={16} className="animate-spin" />
        </div>
        <div className="p-4 rounded-2xl bg-[#f8f8f8] border border-black/5 rounded-tl-none">
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-black/20 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-1.5 h-1.5 bg-black/20 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-1.5 h-1.5 bg-black/20 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
