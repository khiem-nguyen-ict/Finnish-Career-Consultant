import { useState, useEffect, useRef } from "react";
import { AnimatePresence } from "motion/react";
import { Send } from "lucide-react";

// Types
import type { Message, CVData, CoverLetterData, Question } from "./types";

// Utils
import { parseJsonBlock } from "./utils/parseJsonBlock";
import { downloadPDF } from "./utils/downloadPDF";

// Hooks
import { useScrollToBottom } from "./hooks/useScrollToBottom";
import { useFileUpload } from "./hooks/useFileUpload";

// Service
import {
  sendMessage,
  getCurrentPhase,
  markMotivationAnswered,
  resetSession,
} from "./services/gemini";

// Components
import { ProgressTracker } from "./components/ProgressTracker";
import { ChatMessage } from "./components/ChatMessage";
import { LoadingIndicator } from "./components/LoadingIndicator";
import { Phase2Questions } from "./components/Phase2Questions";
import { FileUploadArea } from "./components/FileUploadArea";
import { BrandingPanel } from "./components/BrandingPanel";
import { InfoCards } from "./components/InfoCards";
import { PrintableCV } from "./components/PrintableCV";
import { PrintableCoverLetter } from "./components/PrintableCoverLetter";

// ─── Props ────────────────────────────────────────────────────────────────────
interface AppProps {
  initialPayload?: any;
}

export default function App({ initialPayload }: AppProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [pendingPayload, setPendingPayload] = useState<any | undefined>(
    undefined,
  );

  const [phase2Questions, setPhase2Questions] = useState<Question[] | null>(
    null,
  );
  const [phase2Answers, setPhase2Answers] = useState<Record<string, string[]>>(
    {},
  );

  const [brandingColor, setBrandingColor] = useState("#000000");
  const [cvData, setCvData] = useState<CVData | null>(null);
  const [coverLetterData, setCoverLetterData] =
    useState<CoverLetterData | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Track whether the initial payload has been fired
  const initialPayloadFiredRef = useRef(false);

  // Scroll
  const messagesEndRef = useScrollToBottom([messages, phase2Questions]);

  // File upload
  const {
    uploadedFile,
    isDragging,
    fileInputRef,
    handleFileInputChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    openFilePicker,
    clearFile,
  } = useFileUpload();

  // Hidden printable refs
  const cvPrintRef = useRef<HTMLDivElement>(null);
  const clPrintRef = useRef<HTMLDivElement>(null);

   function jsonToIndentedText(obj: any, indent: number = 0): string {
     let result = "";
     const indentStr = "    ".repeat(indent);

     for (const [key, value] of Object.entries(obj)) {
       if (value === null || value === undefined) {
         result += `${indentStr}${key}: ${value}\n`;
       } else if (Array.isArray(value)) {
         if (value.length === 0) {
           result += `${indentStr}${key}: []\n`;
         } else if (typeof value[0] === "object" && value[0] !== null) {
           // Array of objects - display each item with index
           result += `${indentStr}${key}:\n`;
           value.forEach((item, index) => {
             result += `${indentStr}    [${index}]:\n`;
             result += jsonToIndentedText(item, indent + 2);
           });
         } else {
           // Array of primitives - inline format
           result += `${indentStr}${key}: [${value.join(", ")}]\n`;
         }
       } else if (typeof value === "object") {
         // Nested object
         result += `${indentStr}${key}:\n`;
         result += jsonToIndentedText(value, indent + 1);
       } else {
         // Primitive value
         result += `${indentStr}${key}: ${value}\n`;
       }
     }

     return result;
   }

   function collectJobDescription(data: any): string {
     if (!data?.jobDescription) return "";

     return Object.entries(data.jobDescription)
       .map(([key, value]) => `${key}: ${value}`)
       .join("\n\n");
   }

  // ─── App initialization: reset session then load greeting ───────────────────────
  const didStart = useRef(false);

  useEffect(() => {
    if (didStart.current) return;
    didStart.current = true;

    const initializeApp = async () => {
      try {
        // Reset session first
        await resetSession();

        // Then load greeting
        setIsLoading(true);
        console.log("useEffect -> call sendMessage");
        const greeting = await sendMessage(
          "Start Phase 1. Greet me and request the necessary information (JD, website, LinkedIn, position).",
        );
        setMessages([{ role: "assistant", content: greeting }]);
      } catch {
        setMessages([
          {
            role: "assistant",
            content: "You are not allowed to connect to the CVTailor API!",
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // ─── Fire initialPayload once greeting finishes loading ───────────────────────
  useEffect(() => {
    if (!initialPayload) return;
    if (isLoading) return;
    if (messages.length === 0) return; // greeting not yet received
    if (initialPayloadFiredRef.current) return; // already fired

    initialPayloadFiredRef.current = true;
    setPendingPayload(initialPayload);
    const jobDescription = collectJobDescription(initialPayload);

    console.log("JD (X Updated): " + jobDescription);
    handleSend(
      jobDescription,
      "📋 Data received from the Chrome Extension MatchLens",
    );
  }, [initialPayload, isLoading, messages.length]);

  // ─── Send message ─────────────────────────────────────────────────────────────
  const handleSend = async (
    customMessage?: string,
    displayMessage?: string,
  ) => {
    const messageToSend = customMessage || input.trim();
    if (!messageToSend) return;
    if (isLoading) return;

    if (!customMessage) setInput("");

    setMessages((prev) => [
      ...prev,
      { role: "user", content: messageToSend, displayContent: displayMessage },
    ]);
    setIsLoading(true);

    try {
      console.log("handleSend -> call sendMessage");
      const response = await sendMessage(messageToSend);

      console.log("APP. RESPONSE", response);

      const questions = parseJsonBlock<Question[]>(response, "json_questions");
      if (questions) setPhase2Questions(questions);

      const cv = parseJsonBlock<CVData>(response, "json_cv");
      if (cv) {
        const normalized: CVData = {
          ...cv,
          technicalSkills: Array.isArray(cv.technicalSkills)
            ? cv.technicalSkills
            : typeof cv.technicalSkills === "string"
              ? (cv.technicalSkills as string)
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : [],
          experience: Array.isArray(cv.experience)
            ? cv.experience.map((exp) => ({
                ...exp,
                description: Array.isArray(exp.description)
                  ? exp.description
                  : typeof exp.description === "string"
                    ? [exp.description as string]
                    : [],
              }))
            : [],
          education: Array.isArray(cv.education) ? cv.education : [],
          projects: Array.isArray(cv.projects)
            ? cv.projects.map((proj) => ({
                ...proj,
                tech: Array.isArray(proj.tech)
                  ? proj.tech
                  : typeof proj.tech === "string"
                    ? (proj.tech as string)
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [],
              }))
            : undefined,
        };
        setCvData(normalized);
      }

      const cl = parseJsonBlock<CoverLetterData>(response, "json_cover_letter");
      if (cl) setCoverLetterData(cl);

      const branding = parseJsonBlock<{ primaryColor: string }>(
        response,
        "json_branding",
      );
      if (branding?.primaryColor) setBrandingColor(branding.primaryColor);

      // Strip data blocks from displayed content
      let cleanContent = response
        .replace(
          /```json_questions\n[\s\S]*?\n```/,
          "*Interactive questions generated below*",
        )
        .replace(
          /```json_stage_motivation\n[\s\S]*?\n```/,
          "*Motivation anwers have been noted*",
        )
        .replace(/```json_cv\n[\s\S]*?\n```/, "*CV data generated for PDF*")
        .replace(
          /```json_cover_letter\n[\s\S]*?\n```/,
          "*Cover Letter data generated for PDF*",
        )
        .replace(
          /```json_branding\n[\s\S]*?\n```/,
          "*Brand color automatically identified*",
        );

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: cleanContent },
      ]);
      setCurrentStep(getCurrentPhase());
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I'm sorry, I encountered an error processing your request.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Phase 2 helpers ─────────────────────────────────────────────────────────
  const handlePhase2Toggle = (
    questionId: string,
    option: string,
    allowMultiple: boolean,
  ) => {
    setPhase2Answers((prev) => {
      const current = prev[questionId] || [];
      if (allowMultiple) {
        return {
          ...prev,
          [questionId]: current.includes(option)
            ? current.filter((o) => o !== option)
            : [...current, option],
        };
      }
      return { ...prev, [questionId]: [option] };
    });
  };

  const handlePhase2Submit = () => {
    if (!phase2Questions) return;
    const formatted = phase2Questions
      .map(
        (q) =>
          `Question: ${q.question}\nAnswer: ${(phase2Answers[q.id] || []).join(", ")}`,
      )
      .join("\n\n");
    setPhase2Questions(null);
    setPhase2Answers({});
    markMotivationAnswered();
    console.log("handlePhase2Submit -> handleSend");
    handleSend(
      `Here are my answers to your motivation questions:\n\n${formatted}`,
    );
  };

  // ─── File submit ──────────────────────────────────────────────────────────────
  const handleFileSubmit = () => {
    if (!uploadedFile) return;
    const { name, content } = uploadedFile;
    clearFile();
    console.log("handlePhase2Submit -> handleFileSubmit");
    handleSend(
      `Here is my CV (File: ${name}):\n\n${content}`,
      `📄 Uploaded CV: **${name}** (Content sent for analysis)`,
    );
  };

  // ─── PDF helpers ──────────────────────────────────────────────────────────────
  const handleDownloadCV = () => {
    const companyName = (cvData.company || "").replace(/\s+/g, "_");
    const fileName = companyName
      ? `${cvData!.name.replace(/\s+/g, "_")}_${companyName}_CV`
      : `${cvData!.name.replace(/\s+/g, "_")}_CV`;

    downloadPDF(
      cvPrintRef,
      fileName,
      () => setIsGeneratingPDF(true),
      () => setIsGeneratingPDF(false),
    );
  };

  const handleDownloadCoverLetter = () => {
    const companyName = coverLetterData?.company?.replace(/\s+/g, "_") ?? "";
    const fileName = companyName
      ? `${(cvData?.name ?? "Applicant").replace(/\s+/g, "_")}_${companyName}_Cover_Letter`
      : `${(cvData?.name ?? "Applicant").replace(/\s+/g, "_")}_Cover_Letter`;

    downloadPDF(
      clPrintRef,
      fileName,
      () => setIsGeneratingPDF(true),
      () => setIsGeneratingPDF(false),
    );
  };

  const hasCVBeenUploaded = messages.some(
    (m) => m.role === "user" && m.content.includes("Here is my CV"),
  );

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans flex flex-col">
      {/* ── Hidden printable elements ─────────────────────────────────────────── */}
      <div className="absolute top-0 left-0 opacity-0 pointer-events-none -z-50 overflow-visible">
        {cvData && <PrintableCV {...{ cvData, cvPrintRef, brandingColor }} />}
        {coverLetterData && (
          <PrintableCoverLetter
            {...{ cvData, coverLetterData, clPrintRef, brandingColor }}
          />
        )}
      </div>

      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-black/5 py-4 px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-white logo" />
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Finnish Career Consultant
            </h1>
            <p className="text-[10px] text-black/40 font-bold uppercase tracking-wider">
              Expert Guidance for Finland
            </p>
          </div>
        </div>
        <ProgressTracker currentStep={currentStep} />
      </header>

      {/* ── Main ──────────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 flex flex-col gap-6">
        <div className="flex-1 bg-white rounded-3xl shadow-sm border border-black/5 overflow-hidden flex flex-col min-h-[500px]">
          {/* Chat scroll area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <ChatMessage key={idx} message={msg} index={idx} />
              ))}
            </AnimatePresence>

            {/* Phase 2: motivation questions */}
            {phase2Questions && (
              <Phase2Questions
                questions={phase2Questions}
                answers={phase2Answers}
                onToggle={handlePhase2Toggle}
                onSubmit={handlePhase2Submit}
              />
            )}

            {/* Phase 3: CV upload */}
            {currentStep >= 3 &&
              currentStep < 5 &&
              (initialPayload
                ? (() => {
                    const { jobDescription, ...newData } = pendingPayload;
                    const originalCVText = jsonToIndentedText(newData);
                    console.log(originalCVText);
                    console.log("handleSend -> /* Phase 3: CV upload */");
                    handleSend(
                      `Here is my CV (File: From MatchLens Chrome Extension):\n\n${originalCVText}`,
                      `📄 Uploaded CV: **From MatchLens Chrome Extension** (Content sent for analysis)`,
                    );
                    return null; // Don't render anything
                  })()
                : !hasCVBeenUploaded && (
                    <FileUploadArea
                      uploadedFile={uploadedFile}
                      isDragging={isDragging}
                      fileInputRef={fileInputRef}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onBrowseClick={openFilePicker}
                      onFileChange={handleFileInputChange}
                      onSubmit={handleFileSubmit}
                      onClear={clearFile}
                    />
                  ))}

            {/* Phase 5: branding + PDF */}
            {currentStep === 5 && (cvData || coverLetterData) && (
              <BrandingPanel
                cvData={cvData}
                coverLetterData={coverLetterData}
                brandingColor={brandingColor}
                isGeneratingPDF={isGeneratingPDF}
                onColorChange={setBrandingColor}
                onDownloadCV={handleDownloadCV}
                onDownloadCoverLetter={handleDownloadCoverLetter}
              />
            )}

            {isLoading && <LoadingIndicator />}
            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div className="p-4 border-t border-black/5 bg-white">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                console.log("handleSend -> /* Input bar */");
                handleSend();
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message here..."
                className="w-full bg-[#f5f5f5] border-none rounded-2xl py-4 pl-6 pr-14 text-sm focus:ring-2 focus:ring-black/5 transition-all outline-none"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="absolute right-2 w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center hover:bg-black/80 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Send size={18} />
              </button>
            </form>
            <p className="text-[10px] text-center mt-3 text-black/40 font-medium uppercase tracking-widest">
              Finnish Job Market Expert • Powered by Gemini
            </p>
          </div>
        </div>

        <InfoCards />
      </main>

      {/* ── Footer ────────────────────────────────────────────────────────────── */}
      <footer className="py-6 px-8 text-center border-t border-black/5 bg-white">
        <p className="text-xs text-black/40 font-medium">
          © 2026 Finnish Career Consultant • Designed for ICT Students in Turku
        </p>
      </footer>
    </div>
  );
}
