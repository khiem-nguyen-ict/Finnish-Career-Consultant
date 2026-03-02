import Markdown from "react-markdown";

interface Props {
  clPrintRef: React.RefObject<HTMLDivElement | null>;
  brandingColor: string;
  cvData: any;
  coverLetterData: any;
}

export function PrintableCoverLetter({
  cvData,
  coverLetterData,
  clPrintRef,
  brandingColor,
}: Props) {
  return (
    <div
      ref={clPrintRef}
      className="w-[210mm] bg-white text-black font-sans"
      style={{ color: "#000", fontSize: "11px" }}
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
      <div className="mb-12">
        <p className="text-sm opacity-70">{cvData.name}</p>
      </div>
    </div>
  );
}
