import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence } from "motion/react";
import Markdown from "react-markdown";
import { Send, Briefcase } from "lucide-react";

// Types
import type { Message, CVData, CoverLetterData, Question } from "./types";

// Utils
import { parseJsonBlock } from "./utils/parseJsonBlock";
import { downloadPDF } from "./utils/downloadPDF";

// Hooks
import { useScrollToBottom } from "./hooks/useScrollToBottom";
import { useFileUpload } from "./hooks/useFileUpload";

// Components
import { ProgressTracker } from "./components/ProgressTracker";
import { ChatMessage } from "./components/ChatMessage";
import { LoadingIndicator } from "./components/LoadingIndicator";
import { Phase2Questions } from "./components/Phase2Questions";
import { FileUploadArea } from "./components/FileUploadArea";
import { BrandingPanel } from "./components/BrandingPanel";
import { InfoCards } from "./components/InfoCards";

// Service (unchanged)
import {
  sendMessage,
  getCurrentPhase,
  markMotivationAnswered,
} from "./services/gemini";

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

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

  // ─── Extension transfer listener ────────────────────────────────────────────
  // Buffer payload if it arrives before the greeting has finished loading
  const [pendingExtensionPayload, setPendingExtensionPayload] = useState<
    string | null
  >(null);

  // 1. Listen for the postMessage from the content script
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      console.log("📩 window message received:", event.origin, event.data); // ← add this first line

      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "CV_TAILOR_TRANSFER") return;

      const payload = event.data.payload as string;
      if (!payload?.trim()) return;

      alert(payload);

      setPendingExtensionPayload(payload);
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  // 2. Fire once loading is done and a payload is waiting
  useEffect(() => {
    if (!pendingExtensionPayload) return;
    if (isLoading) return;

    handleSend(pendingExtensionPayload, "📋 Data received from the Chrome Extension MatchLens");
    setPendingExtensionPayload(null);
  }, [pendingExtensionPayload, isLoading]);

  // ─── Initial greeting ────────────────────────────────────────────────────────
  useEffect(() => {
    const startApp = async () => {
      setIsLoading(true);
      try {
        const greeting = await sendMessage(
          "Start Phase 1. Greet me and request the necessary information (JD, website, LinkedIn, position).",
        );
        setMessages([{ role: "assistant", content: greeting }]);
      } catch {
        setMessages([
          {
            role: "assistant",
            content:
              "Sorry, I encountered an error starting the session. Please check your API key and try again.",
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    startApp();
  }, []);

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
      const response = await sendMessage(messageToSend);

      const questions = parseJsonBlock<Question[]>(response, "json_questions");
      if (questions) setPhase2Questions(questions);

      const cv = parseJsonBlock<CVData>(response, "json_cv");
      if (cv) {
        const normalized: CVData = {
          ...cv,
          skills: Array.isArray(cv.skills)
            ? cv.skills
            : typeof cv.skills === "string"
              ? (cv.skills as string)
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
    handleSend(
      `Here are my answers to your motivation questions:\n\n${formatted}`,
    );
  };

  // ─── File submit ──────────────────────────────────────────────────────────────
  const handleFileSubmit = () => {
    if (!uploadedFile) return;
    const { name, content } = uploadedFile;
    clearFile();
    handleSend(
      `Here is my CV (File: ${name}):\n\n${content}`,
      `📄 Uploaded CV: **${name}** (Content sent for analysis)`,
    );
  };

  // ─── PDF helpers ──────────────────────────────────────────────────────────────
  const handleDownloadCV = () =>
    downloadPDF(
      cvPrintRef,
      `${cvData!.name.replace(/\s+/g, "_")}_CV`,
      () => setIsGeneratingPDF(true),
      () => setIsGeneratingPDF(false),
    );

  const handleDownloadCoverLetter = () =>
    downloadPDF(
      clPrintRef,
      `${(cvData?.name ?? "Applicant").replace(/\s+/g, "_")}_Cover_Letter`,
      () => setIsGeneratingPDF(true),
      () => setIsGeneratingPDF(false),
    );

  const hasCVBeenUploaded = messages.some(
    (m) => m.role === "user" && m.content.includes("Here is my CV"),
  );

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans flex flex-col">
      {/* ── Hidden printable elements ─────────────────────────────────────────── */}
      <div className="absolute top-0 left-0 opacity-0 pointer-events-none -z-50 overflow-visible">
        {cvData && (
          <div
            ref={cvPrintRef}
            className="w-[210mm] bg-white p-[20mm] text-black font-sans"
            style={{ color: "#000" }}
          >
            <header
              className="border-b-2 pb-6 mb-8"
              style={{ borderColor: brandingColor }}
            >
              <h1
                className="text-4xl font-bold mb-2 uppercase tracking-tight"
                style={{ color: brandingColor }}
              >
                {cvData.name}
              </h1>
              <p className="text-sm opacity-70">{cvData.contact}</p>
            </header>

            <section className="mb-8">
              <h2
                className="text-xs font-bold uppercase tracking-widest mb-4"
                style={{ color: brandingColor }}
              >
                Summary
              </h2>
              <p className="text-sm leading-relaxed">{cvData.summary}</p>
            </section>

            <section className="mb-8">
              <h2
                className="text-xs font-bold uppercase tracking-widest mb-4"
                style={{ color: brandingColor }}
              >
                Experience
              </h2>
              <div className="space-y-6">
                {cvData.experience.map((exp, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-baseline mb-1">
                      <h3 className="text-sm font-bold">{exp.title}</h3>
                      <span className="text-xs opacity-50">{exp.period}</span>
                    </div>
                    <p className="text-xs font-medium mb-2 opacity-70">
                      {exp.company}
                    </p>
                    <ul className="list-disc list-outside ml-4 space-y-1">
                      {exp.description.map((bullet, j) => (
                        <li key={j} className="text-xs leading-relaxed">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-2 gap-12">
              <section>
                <h2
                  className="text-xs font-bold uppercase tracking-widest mb-4"
                  style={{ color: brandingColor }}
                >
                  Education
                </h2>
                <div className="space-y-4">
                  {cvData.education.map((edu, i) => (
                    <div key={i}>
                      <h3 className="text-xs font-bold">{edu.degree}</h3>
                      <p className="text-[10px] opacity-70">{edu.school}</p>
                      <p className="text-[10px] opacity-50">{edu.period}</p>
                    </div>
                  ))}
                </div>
              </section>
              <section>
                <h2
                  className="text-xs font-bold uppercase tracking-widest mb-4"
                  style={{ color: brandingColor }}
                >
                  Skills
                </h2>
                <div className="flex flex-wrap gap-2">
                  {cvData.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="text-[10px] px-2 py-1 bg-black/5 rounded"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {coverLetterData && (
          <div
            ref={clPrintRef}
            className="w-[210mm] min-h-[297mm] bg-white p-[30mm] text-black font-sans"
          >
            <div className="mb-12">
              <p className="text-xs mb-1">
                {new Date().toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="text-sm font-bold">{coverLetterData.recipient}</p>
              <p className="text-sm opacity-70">{coverLetterData.company}</p>
            </div>
            <div className="markdown-body">
              <Markdown>{coverLetterData.content}</Markdown>
            </div>
          </div>
        )}
      </div>

      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-black/5 py-4 px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-white">
            <Briefcase size={20} />
          </div>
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
            {currentStep >= 3 && currentStep < 5 && !hasCVBeenUploaded && (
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
            )}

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
                maxLength={10000}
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
          © 2024 Finnish Career Consultant • Designed for ICT Students in Turku
        </p>
      </footer>
    </div>
  );
}
