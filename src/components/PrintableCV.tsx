interface Props {
  cvPrintRef: React.RefObject<HTMLDivElement | null>;
  brandingColor: string;
  cvData: any;
}

// Splits concatenated skill string like "ReactJS, JavaScriptBackend: Node.js"
// into proper category groups: ["Frontend: ReactJS", "Backend: Node.js", ...]
function parseSkillCategories(
  skills: string[],
): { category: string; items: string }[] {
  const raw = skills.join(" ");
  // Split wherever a word boundary precedes a capitalized category label followed by ":"
  // e.g. "JavaScriptBackend:" → split before "Backend:"
  const parts = raw.split(/(?<=[a-z\d\)])\s*(?=[A-Z][^:]+:)/);
  return parts
    .map((part) => {
      const colonIdx = part.indexOf(":");
      if (colonIdx === -1) return null;
      return {
        category: part.slice(0, colonIdx).trim(),
        items: part.slice(colonIdx + 1).trim(),
      };
    })
    .filter(Boolean) as { category: string; items: string }[];
}

export function PrintableCV({ cvData, cvPrintRef, brandingColor }: Props) {
  const skillCategories = parseSkillCategories(
    Array.isArray(cvData.skills) ? cvData.skills : [cvData.skills],
  );

  return (
    <div
      ref={cvPrintRef}
      className="w-[210mm] bg-white text-black font-sans"
      style={{ color: "#000", fontSize: "11px" }}
    >
      {/* Header */}
      <header
        className="border-b-2 pb-4 mb-5"
        style={{ borderColor: brandingColor }}
      >
        <h1
          className="text-2xl font-bold mb-1 uppercase tracking-tight"
          style={{ color: brandingColor }}
        >
          {cvData.name}
        </h1>
        <p className="text-[11px] opacity-70">{cvData.contact}</p>
      </header>

      {/* Summary */}
      <section className="mb-5">
        <h2
          className="text-[9px] font-bold uppercase tracking-widest mb-2"
          style={{ color: brandingColor }}
        >
          Summary
        </h2>
        <p className="text-[11px] leading-snug">{cvData.summary}</p>
      </section>

      {/* Experience */}
      <section className="mb-5">
        <h2
          className="text-[9px] font-bold uppercase tracking-widest mb-3"
          style={{ color: brandingColor }}
        >
          Experience
        </h2>
        <div className="space-y-4">
          {cvData.experience.map((exp: any, i: number) => (
            <div key={i}>
              <div className="flex justify-between items-baseline mb-0.5">
                <h3 className="text-[11px] font-bold">{exp.title}</h3>
                <span className="text-[9px] opacity-50">{exp.period}</span>
              </div>
              <p className="text-[10px] font-medium mb-1 opacity-70">
                {exp.company}
              </p>
              <ul className="list-disc list-outside ml-4 space-y-0.5">
                {exp.description.map((bullet: string, j: number) => (
                  <li key={j} className="text-[10px] leading-snug">
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Education + Skills */}
      <div className="grid grid-cols-2 gap-10">
        <section>
          <h2
            className="text-[9px] font-bold uppercase tracking-widest mb-3"
            style={{ color: brandingColor }}
          >
            Education
          </h2>
          <div className="space-y-3">
            {cvData.education.map((edu: any, i: number) => (
              <div key={i}>
                <h3 className="text-[10px] font-bold">{edu.degree}</h3>
                <p className="text-[9px] opacity-70">{edu.school}</p>
                <p className="text-[9px] opacity-50">{edu.period}</p>
              </div>
            ))}
          </div>
        </section>

        {skillCategories && skillCategories.length > 0 ? (
          <section>
            <h2
              className="text-[9px] font-bold uppercase tracking-widest mb-3"
              style={{ color: brandingColor }}
            >
              Skills
            </h2>
            <div className="space-y-2">
              {skillCategories.map(({ category, items }, i) => (
                <div key={i}>
                  <span
                    className="text-[9px] font-semibold"
                    style={{ color: brandingColor }}
                  >
                    {category}:{" "}
                  </span>
                  <span className="text-[9px] opacity-80">{items}</span>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
