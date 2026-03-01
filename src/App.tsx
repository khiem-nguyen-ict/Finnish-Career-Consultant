import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import {
  Send,
  User,
  Bot,
  FileText,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Briefcase,
  GraduationCap,
  Globe,
  Layout,
  Upload,
  X,
  Plus,
  Download,
  Palette,
} from "lucide-react";
import { sendMessage } from "./services/gemini";

interface Message {
  role: "user" | "assistant";
  content: string;
  displayContent?: string;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  allowMultiple?: boolean;
}

interface CVData {
  name: string;
  contact: string;
  summary: string;
  experience: Array<{
    title: string;
    company: string;
    period: string;
    description: string[];
  }>;
  education: Array<{
    degree: string;
    school: string;
    period: string;
  }>;
  skills: string[];
}

interface CoverLetterData {
  date: string;
  recipient: string;
  company: string;
  content: string;
}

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
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    content: string;
  } | null>(null);
  const [brandingColor, setBrandingColor] = useState("#000000");
  const [cvData, setCvData] = useState<CVData | null>(null);
  const [coverLetterData, setCoverLetterData] =
    useState<CoverLetterData | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cvPrintRef = useRef<HTMLDivElement>(null);
  const clPrintRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, phase2Questions]);

  // Initial greeting
  useEffect(() => {
    const startApp = async () => {
      setIsLoading(true);
      try {
        const initialGreeting = await sendMessage(
          "Start Phase 1. Greet me and request the necessary information (JD, website, LinkedIn, position).",
        );
        setMessages([{ role: "assistant", content: initialGreeting }]);
      } catch (error) {
        console.error("Error starting app:", error);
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

  const parseJsonBlock = (text: string, label: string) => {
    const regex = new RegExp(`\`\`\`${label}\\n([\\s\\S]*?)\\n\`\`\``);
    const match = text.match(regex);
    if (match) {
      try {
        return JSON.parse(match[1]);
      } catch (e) {
        console.error(`Failed to parse ${label} JSON`, e);
      }
    }
    return null;
  };

  const handleSend = async (
    customMessage?: string,
    displayMessage?: string,
  ) => {
    const messageToSend = customMessage || input.trim();
    if (!messageToSend && !customMessage) return;
    if (isLoading) return;

    if (!customMessage) setInput("");

    setMessages((prev) => [
      ...prev,
      { role: "user", content: messageToSend, displayContent: displayMessage },
    ]);
    setIsLoading(true);

    try {
      const response = await sendMessage(messageToSend);

      // Check for Phase 2 questions
      const questions = parseJsonBlock(response, "json_questions");
      if (questions) {
        setPhase2Questions(questions);
      }

      // Check for CV and Cover Letter data
      const cv = parseJsonBlock(response, "json_cv");
      if (cv) setCvData(cv);

      const cl = parseJsonBlock(response, "json_cover_letter");
      if (cl) setCoverLetterData(cl);

      const branding = parseJsonBlock(response, "json_branding");
      if (branding?.primaryColor) setBrandingColor(branding.primaryColor);

      // Clean response content for display
      let cleanContent = response;
      cleanContent = cleanContent.replace(
        /```json_questions\n[\s\S]*?\n```/,
        "*Interactive questions generated below*",
      );
      cleanContent = cleanContent.replace(
        /```json_cv\n[\s\S]*?\n```/,
        "*CV data generated for PDF*",
      );
      cleanContent = cleanContent.replace(
        /```json_cover_letter\n[\s\S]*?\n```/,
        "*Cover Letter data generated for PDF*",
      );
      cleanContent = cleanContent.replace(
        /```json_branding\n[\s\S]*?\n```/,
        "*Brand color automatically identified*",
      );

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: cleanContent },
      ]);

      // Heuristic to update steps based on content
      const lowerResponse = response.toLowerCase();
      if (
        lowerResponse.includes("phase 2") ||
        lowerResponse.includes("motivation")
      ) {
        setCurrentStep(2);
      } else if (
        lowerResponse.includes("phase 3") ||
        lowerResponse.includes("cv tailoring")
      ) {
        setCurrentStep(3);
      } else if (
        lowerResponse.includes("phase 4") ||
        lowerResponse.includes("cover letter")
      ) {
        setCurrentStep(4);
      } else if (
        lowerResponse.includes("phase 5") ||
        lowerResponse.includes("branding")
      ) {
        setCurrentStep(5);
      }
    } catch (error) {
      console.error("Error sending message:", error);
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

  const handlePhase2Submit = () => {
    if (!phase2Questions) return;

    const formattedAnswers = phase2Questions
      .map((q) => {
        const answers = phase2Answers[q.id] || [];
        return `Question: ${q.question}\nAnswer: ${answers.join(", ")}`;
      })
      .join("\n\n");

    setPhase2Questions(null);
    setPhase2Answers({});
    handleSend(
      `Here are my answers to your motivation questions:\n\n${formattedAnswers}`,
    );
  };

  const handleOptionToggle = (
    questionId: string,
    option: string,
    allowMultiple: boolean,
  ) => {
    setPhase2Answers((prev) => {
      const current = prev[questionId] || [];
      if (allowMultiple) {
        if (current.includes(option)) {
          return { ...prev, [questionId]: current.filter((o) => o !== option) };
        } else {
          return { ...prev, [questionId]: [...current, option] };
        }
      } else {
        return { ...prev, [questionId]: [option] };
      }
    });
  };

  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (file.size > 500000) {
      // 500KB limit for text files
      alert(
        "File is too large. Please upload a smaller text file (max 500KB).",
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setUploadedFile({ name: file.name, content });
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileSubmit = () => {
    if (!uploadedFile) return;
    const content = uploadedFile.content;
    const name = uploadedFile.name;
    setUploadedFile(null);
    handleSend(
      `Here is my CV (File: ${name}):\n\n${content}`,
      `📄 Uploaded CV: **${name}** (Content sent for analysis)`,
    );
  };

  const downloadPDF = async (
    ref: React.RefObject<HTMLDivElement | null>,
    filename: string,
  ) => {
    if (!ref.current) return;
    setIsGeneratingPDF(true);

    const htmlContent = `<!DOCTYPE html><html><head><style>
    body { margin: 0; font-family: sans-serif; }
    * { box-sizing: border-box; }
  </style></head><body>${ref.current.outerHTML}</body></html>`;

    try {
      let pdfBlob: Blob | null = null;

      // --- Attempt 1: PDFShift ---
      try {
        const pdfshiftRes = await fetch(
          "https://api.pdfshift.io/v3/convert/pdf",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": import.meta.env.PDFSHIFT_API_KEY,
            },
            body: JSON.stringify({
              source: htmlContent,
              format: "A4",
              landscape: false,
              use_print: false,
              margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' },
            }),
          },
        );

        if (pdfshiftRes.ok) {
          pdfBlob = await pdfshiftRes.blob();
        } else {
          console.warn(
            "PDFShift failed:",
            pdfshiftRes.status,
            await pdfshiftRes.text(),
          );
        }
      } catch (pdfshiftErr) {
        console.warn("PDFShift request error:", pdfshiftErr);
      }

      if (pdfBlob) {
        const url = window.URL.createObjectURL(pdfBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${filename}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        // --- Attempt 2: html2canvas fallback ---
        console.warn("Falling back to html2canvas...");
        const canvas = await html2canvas(ref.current, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          windowWidth: 1200,
          onclone: (_doc, element) => {
            element.querySelectorAll<HTMLElement>("*").forEach((el) => {
              const style = window.getComputedStyle(el);
              const props = [
                "color",
                "background-color",
                "border-color",
                "border-top-color",
                "border-bottom-color",
                "border-left-color",
                "border-right-color",
              ] as const;
              props.forEach((prop) => {
                const val = style.getPropertyValue(prop);
                if (val?.includes("oklab") || val?.includes("oklch")) {
                  el.style.setProperty(
                    prop,
                    prop.includes("background") ? "#ffffff" : "#000000",
                  );
                }
              });
            });
          },
        });

        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${filename}.pdf`);
      }
    } catch (error) {
      console.error("PDF generation failed", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const steps = [
    { id: 1, name: "Research", icon: Globe },
    { id: 2, name: "Motivation", icon: Briefcase },
    { id: 3, name: "CV Tailoring", icon: FileText },
    { id: 4, name: "Cover Letter", icon: GraduationCap },
    { id: 5, name: "Branding", icon: Layout },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans flex flex-col">
      {/* Hidden Printable Components - using absolute and opacity-0 for better capture */}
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
              <p className="text-sm mb-1">{coverLetterData.date}</p>
              <p className="text-sm font-bold">{coverLetterData.recipient}</p>
              <p className="text-sm opacity-70">{coverLetterData.company}</p>
            </div>
            <div className="markdown-body">
              <Markdown>{coverLetterData.content}</Markdown>
            </div>
            <div
              className="mt-12 pt-8 border-t"
              style={{ borderColor: brandingColor }}
            >
              <p className="text-sm font-bold" style={{ color: brandingColor }}>
                {cvData?.name || "Applicant"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Header */}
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

        {/* Progress Tracker */}
        <div className="hidden md:flex items-center gap-4">
          {steps.map((step, idx) => (
            <React.Fragment key={step.id}>
              <div
                className={`flex items-center gap-2 ${currentStep >= step.id ? "text-black" : "text-black/30"}`}
              >
                <div
                  className={`w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-bold transition-colors ${currentStep >= step.id ? "bg-black text-white border-black" : "border-black/20"}`}
                >
                  {currentStep > step.id ? <CheckCircle2 size={12} /> : step.id}
                </div>
                <span className="text-xs font-medium">{step.name}</span>
              </div>
              {idx < steps.length - 1 && (
                <div className="w-4 h-[1px] bg-black/10" />
              )}
            </React.Fragment>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 flex flex-col gap-6">
        {/* Chat Area */}
        <div className="flex-1 bg-white rounded-3xl shadow-sm border border-black/5 overflow-hidden flex flex-col min-h-[500px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${msg.role === "user" ? "bg-black text-white" : "bg-[#f0f0f0] text-black"}`}
                    >
                      {msg.role === "user" ? (
                        <User size={16} />
                      ) : (
                        <Bot size={16} />
                      )}
                    </div>
                    <div
                      className={`p-4 rounded-2xl text-sm leading-relaxed ${msg.role === "user" ? "bg-black text-white rounded-tr-none" : "bg-[#f8f8f8] border border-black/5 rounded-tl-none"}`}
                    >
                      {msg.role === "user" ? (
                        <div className="whitespace-pre-wrap">
                          {msg.displayContent ? (
                            <Markdown>{msg.displayContent}</Markdown>
                          ) : (
                            msg.content
                          )}
                        </div>
                      ) : (
                        <div className="markdown-body">
                          <Markdown>{msg.content}</Markdown>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Interactive Phase 2 Questions */}
            {phase2Questions && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#f8f8f8] border border-black/5 rounded-3xl p-6 space-y-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-black text-white rounded-lg">
                    <Briefcase size={18} />
                  </div>
                  <h3 className="font-semibold text-base">
                    Motivation Discovery
                  </h3>
                </div>
                {phase2Questions.map((q) => (
                  <div key={q.id} className="space-y-3">
                    <p className="text-sm font-medium text-black/80">
                      {q.question}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((option) => {
                        const isSelected = (phase2Answers[q.id] || []).includes(
                          option,
                        );
                        return (
                          <button
                            key={option}
                            onClick={() =>
                              handleOptionToggle(
                                q.id,
                                option,
                                !!q.allowMultiple,
                              )
                            }
                            className={`px-4 py-2 rounded-xl text-xs font-medium transition-all border ${
                              isSelected
                                ? "bg-black text-white border-black"
                                : "bg-white text-black/60 border-black/5 hover:border-black/20"
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <button
                  onClick={handlePhase2Submit}
                  disabled={
                    Object.keys(phase2Answers).length < phase2Questions.length
                  }
                  className="w-full bg-black text-white py-3 rounded-2xl text-sm font-bold hover:bg-black/80 transition-colors disabled:opacity-30"
                >
                  Submit Answers
                </button>
              </motion.div>
            )}

            {/* Phase 3 File Upload Component */}
            {currentStep === 3 &&
              !uploadedFile &&
              !messages.some(
                (m) => m.role === "user" && m.content.includes("Here is my CV"),
              ) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-3xl p-10 text-center space-y-4 transition-all cursor-pointer ${
                    isDragging
                      ? "border-black bg-black/5 scale-[1.02]"
                      : "border-black/10 hover:border-black/20"
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleFileUpload}
                    accept=".txt,.md"
                  />
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto transition-colors ${
                      isDragging
                        ? "bg-black text-white"
                        : "bg-black/5 text-black/40"
                    }`}
                  >
                    <Upload size={32} />
                  </div>
                  <div>
                    <p className="text-base font-semibold">Drop your CV here</p>
                    <p className="text-xs text-black/40 mt-1">
                      or click to browse from your computer
                    </p>
                    <p className="text-[10px] text-black/30 mt-4 uppercase tracking-widest font-bold">
                      Supports .txt, .md
                    </p>
                  </div>
                </motion.div>
              )}

            {uploadedFile && (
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
                      <p className="text-sm font-bold text-emerald-900">
                        {uploadedFile.name}
                      </p>
                      <p className="text-xs text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 size={12} /> File uploaded successfully
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setUploadedFile(null)}
                    className="p-2 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleFileSubmit}
                    className="flex-1 bg-emerald-600 text-white py-3 rounded-2xl text-sm font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20"
                  >
                    Analyze CV for Tailoring
                  </button>
                  <button
                    onClick={() => setUploadedFile(null)}
                    className="px-6 bg-white text-emerald-600 border border-emerald-200 py-3 rounded-2xl text-sm font-bold hover:bg-emerald-50 transition-colors"
                  >
                    Change File
                  </button>
                </div>
              </motion.div>
            )}

            {/* Phase 5 Branding & PDF Generation */}
            {currentStep === 5 && (cvData || coverLetterData) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-black/5 rounded-3xl p-8 space-y-8 shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center">
                      <Palette size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">
                        Branding & PDF Export
                      </h3>
                      <p className="text-sm text-black/40">
                        Customize and generate your professional documents
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-xs font-bold uppercase tracking-widest text-black/40">
                    Branding Color
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="color"
                      value={brandingColor}
                      onChange={(e) => setBrandingColor(e.target.value)}
                      className="w-12 h-12 rounded-xl border-none cursor-pointer overflow-hidden"
                    />
                    <div className="flex-1">
                      <input
                        type="text"
                        value={brandingColor}
                        onChange={(e) => setBrandingColor(e.target.value)}
                        className="w-full bg-[#f5f5f5] border-none rounded-xl px-4 py-2 text-sm font-mono focus:ring-2 focus:ring-black/5 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                  {cvData && (
                    <button
                      onClick={() =>
                        downloadPDF(
                          cvPrintRef,
                          `${cvData.name.replace(/\s+/g, "_")}_CV`,
                        )
                      }
                      disabled={isGeneratingPDF}
                      className="flex items-center justify-center gap-3 bg-black text-white py-4 rounded-2xl text-sm font-bold hover:bg-black/80 transition-all disabled:opacity-30"
                    >
                      {isGeneratingPDF ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <Download size={18} />
                      )}
                      Download Tailored CV
                    </button>
                  )}
                  {coverLetterData && (
                    <button
                      onClick={() =>
                        downloadPDF(
                          clPrintRef,
                          `${cvData?.name.replace(/\s+/g, "_") || "Applicant"}_Cover_Letter`,
                        )
                      }
                      disabled={isGeneratingPDF}
                      className="flex items-center justify-center gap-3 bg-white text-black border-2 border-black py-4 rounded-2xl text-sm font-bold hover:bg-black/5 transition-all disabled:opacity-30"
                    >
                      {isGeneratingPDF ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <Download size={18} />
                      )}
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
            )}

            {isLoading && (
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
                      <span
                        className="w-1.5 h-1.5 bg-black/20 rounded-full animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 bg-black/20 rounded-full animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 bg-black/20 rounded-full animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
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

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-black/5 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <CheckCircle2 size={18} />
              </div>
              <h3 className="text-sm font-semibold">Finnish Style</h3>
            </div>
            <p className="text-xs text-black/60 leading-relaxed">
              Minimal, factual, and modest. We avoid American-style
              self-promotion to align with local culture.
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
              Naturally integrated keywords from the Job Description to ensure
              your CV passes automated filters.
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
              We guide you through research, motivation, CV tailoring, and cover
              letter creation in sequence.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 px-8 text-center border-t border-black/5 bg-white">
        <p className="text-xs text-black/40 font-medium">
          © 2024 Finnish Career Consultant • Designed for ICT Students in Turku
        </p>
      </footer>
    </div>
  );
}
