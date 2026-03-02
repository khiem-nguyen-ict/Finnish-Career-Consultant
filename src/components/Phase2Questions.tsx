import { motion } from "motion/react";
import { Briefcase } from "lucide-react";
import type { Question } from "../types";

interface Props {
  questions: Question[];
  answers: Record<string, string[]>;
  onToggle: (questionId: string, option: string, allowMultiple: boolean) => void;
  onSubmit: () => void;
}

export function Phase2Questions({ questions, answers, onToggle, onSubmit }: Props) {
  const allAnswered = Object.keys(answers).length >= questions.length;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-[#f8f8f8] border border-black/5 rounded-3xl p-6 space-y-6"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-black text-white rounded-lg">
          <Briefcase size={18} />
        </div>
        <h3 className="font-semibold text-base">Motivation Discovery</h3>
      </div>

      {questions.map((q) => (
        <div key={q.id} className="space-y-3">
          <p className="text-sm font-medium text-black/80">{q.question}</p>
          <div className="flex flex-wrap gap-2">
            {q.options.map((option) => {
              const isSelected = (answers[q.id] || []).includes(option);
              return (
                <button
                  key={option}
                  onClick={() => onToggle(q.id, option, !!q.allowMultiple)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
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
        onClick={onSubmit}
        disabled={!allAnswered}
        className="w-full bg-black text-white py-3 rounded-2xl text-sm font-bold hover:bg-black/80 transition-colors disabled:opacity-30"
      >
        Submit Answers
      </button>
    </motion.div>
  );
}
