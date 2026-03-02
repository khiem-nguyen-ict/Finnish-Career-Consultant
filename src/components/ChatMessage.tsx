import { motion } from "motion/react";
import Markdown from "react-markdown";
import { User, Bot } from "lucide-react";
import type { Message } from "../types";

interface Props {
  message: Message;
  index: number;
}

export function ChatMessage({ message: msg, index }: Props) {
  const isUser = msg.role === "user";

  return (
    <motion.div
      key={index}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div className={`flex gap-3 max-w-[85%] ${isUser ? "flex-row-reverse" : ""}`}>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
            isUser ? "bg-black text-white" : "bg-[#f0f0f0] text-black"
          }`}
        >
          {isUser ? <User size={16} /> : <Bot size={16} />}
        </div>

        <div
          className={`p-4 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? "bg-black text-white rounded-tr-none"
              : "bg-[#f8f8f8] border border-black/5 rounded-tl-none"
          }`}
        >
          {isUser ? (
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
  );
}
