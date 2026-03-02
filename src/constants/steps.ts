import { Globe, Briefcase, FileText, GraduationCap, Layout } from "lucide-react";
import type { Step } from "../types";

export const STEPS: Step[] = [
  { id: 1, name: "Research",     icon: Globe },
  { id: 2, name: "Motivation",   icon: Briefcase },
  { id: 3, name: "CV Tailoring", icon: FileText },
  { id: 4, name: "Cover Letter", icon: GraduationCap },
  { id: 5, name: "Branding",     icon: Layout },
];
