import React from "react";
import { CheckCircle2 } from "lucide-react";
import { STEPS } from "../constants/steps";

interface Props {
  currentStep: number;
}

export function ProgressTracker({ currentStep }: Props) {
  return (
    <div className="hidden md:flex items-center gap-4">
      {STEPS.map((step, idx) => (
        <React.Fragment key={step.id}>
          <div
            className={`flex items-center gap-2 ${
              currentStep >= step.id ? "text-black" : "text-black/30"
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-bold transition-colors ${
                currentStep >= step.id
                  ? "bg-black text-white border-black"
                  : "border-black/20"
              }`}
            >
              {currentStep > step.id ? <CheckCircle2 size={12} /> : step.id}
            </div>
            <span className="text-xs font-medium">{step.name}</span>
          </div>
          {idx < STEPS.length - 1 && <div className="w-4 h-[1px] bg-black/10" />}
        </React.Fragment>
      ))}
    </div>
  );
}
