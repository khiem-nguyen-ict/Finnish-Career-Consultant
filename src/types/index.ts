export interface Message {
    role: "user" | "assistant";
    content: string;
    displayContent?: string;
}

export interface Question {
    id: string;
    question: string;
    options: string[];
    allowMultiple?: boolean;
}

export interface CVData {
    company: string;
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
    projects?: Array<{
        name: string;
        description: string;
        tech: string[];
    }>;
    technicalSkills: string[];
    targetCompany?: string;
}

export interface CoverLetterData {
    recipient: string;
    company: string;
    content: string;
}

export interface UploadedFile {
    name: string;
    content: string;
}

import type { ComponentType } from "react";

export interface Step {
    id: number;
    name: string;
    icon: ComponentType<{ size?: number }>;
}
