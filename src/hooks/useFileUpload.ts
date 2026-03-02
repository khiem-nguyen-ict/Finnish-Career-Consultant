import { useRef, useState } from "react";
import type { UploadedFile } from "../types";

const MAX_FILE_SIZE = 500_000; // 500 KB

/**
 * Encapsulates all file-upload state and handlers.
 * Supports drag-and-drop and click-to-browse.
 *
 * Usage:
 *   const { ... } = useFileUpload();
 */
export function useFileUpload() {
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      alert("File is too large. Please upload a smaller text file (max 500KB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setUploadedFile({ name: file.name, content });
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const openFilePicker = () => fileInputRef.current?.click();

  const clearFile = () => setUploadedFile(null);

  return {
    uploadedFile,
    isDragging,
    fileInputRef,
    handleFileInputChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    openFilePicker,
    clearFile,
  };
}
