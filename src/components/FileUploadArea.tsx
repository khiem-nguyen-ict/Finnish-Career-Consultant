import type { RefObject, DragEvent, ChangeEvent } from "react";
import { motion } from "motion/react";
import { Upload, FileText, CheckCircle2, X } from "lucide-react";
import type { UploadedFile } from "../types";

interface Props {
  uploadedFile: UploadedFile | null;
  isDragging: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent) => void;
  onBrowseClick: () => void;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function FileUploadArea({
  uploadedFile,
  isDragging,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onBrowseClick,
  onFileChange,
  onSubmit,
  onClear,
}: Props) {
  if (uploadedFile) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-500 text-white rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <FileText size={24} />
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-900">{uploadedFile.name}</p>
              <p className="text-xs text-emerald-600 flex items-center gap-1">
                <CheckCircle2 size={12} /> File uploaded successfully
              </p>
            </div>
          </div>
          <button
            onClick={onClear}
            className="p-2 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={onSubmit}
            className="flex-1 bg-emerald-600 text-white py-3 rounded-2xl text-sm font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20"
          >
            Analyze CV for Tailoring
          </button>
          <button
            onClick={onClear}
            className="px-6 bg-white text-emerald-600 border border-emerald-200 py-3 rounded-2xl text-sm font-bold hover:bg-emerald-50 transition-colors"
          >
            Change File
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={onBrowseClick}
      className={`border-2 border-dashed rounded-3xl p-10 text-center space-y-4 transition-all cursor-pointer ${
        isDragging
          ? "border-black bg-black/5 scale-[1.02]"
          : "border-black/10 hover:border-black/20"
      }`}
    >
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        onChange={onFileChange}
        accept=".txt,.md,.json"
      />
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto transition-colors ${
          isDragging ? "bg-black text-white" : "bg-black/5 text-black/40"
        }`}
      >
        <Upload size={32} />
      </div>
      <div>
        <p className="text-base font-semibold">Drop your CV here</p>
        <p className="text-xs text-black/40 mt-1">or click to browse from your computer</p>
        <p className="text-[10px] text-black/30 mt-4 uppercase tracking-widest font-bold">
          Supports .txt, .md, .json
        </p>
      </div>
    </motion.div>
  );
}
