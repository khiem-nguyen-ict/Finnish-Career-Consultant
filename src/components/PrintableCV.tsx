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
  console.log("[parseSkillCategories] Raw joined string:", raw);
  
  // Split wherever a word boundary precedes a capitalized category label followed by ":"
  // e.g. "JavaScriptBackend:" → split before "Backend:"
  const parts = raw.split(/(?<=[a-z\d\)])\s*(?=[A-Z][^:]+:)/);
  console.log("[parseSkillCategories] Parts after regex split:", parts);
  
  const result = parts
    .map((part) => {
      const colonIdx = part.indexOf(":");
      console.log("[parseSkillCategories] Processing part:", part, "| colonIdx:", colonIdx);
      if (colonIdx === -1) {
        console.log("[parseSkillCategories] No colon found in part, returning null");
        return null;
      }
      return {
        category: part.slice(0, colonIdx).trim(),
        items: part.slice(colonIdx + 1).trim(),
      };
    })
    .filter(Boolean) as { category: string; items: string }[];
    
  console.log("[parseSkillCategories] Final filtered result:", result);
  return result;
}

export function PrintableCV({ cvData, cvPrintRef, brandingColor }: Props) {
  // Log skill data for debugging
  console.log("[PrintableCV] Raw cvData.skills:", cvData.skills);
  
  const rawSkills = Array.isArray(cvData.skills) ? cvData.skills : [cvData.skills];
  console.log("[PrintableCV] Processed rawSkills array:", rawSkills);
  
  const skillCategories = parseSkillCategories(rawSkills);
  console.log("[PrintableCV] Parsed skillCategories:", skillCategories);
  console.log("[PrintableCV] skillCategories.length:", skillCategories?.length ?? 0);

  return (
    <div
      ref={cvPrintRef}
      className="w-[210mm] bg-white text-black font-sans"
      style={{ color: "#000", fontSize: "15px" }} // was 13px
    >
      {/* Header */}
      <header
        className="border-b-2 pb-4 mb-5"
        style={{ borderColor: brandingColor }}
      >
        <h1
          className="text-3xl font-bold mb-1 uppercase tracking-tight" // was text-2xl
          style={{ color: brandingColor }}
        >
          {cvData.name}
        </h1>
        <p className="text-[15px] opacity-70">{cvData.contact}</p> {/* was 13px */}
      </header>

      {/* Summary */}
      <section className="mb-5">
        <h2
          className="text-[12px] font-bold uppercase tracking-widest mb-2" // was 11px
          style={{ color: brandingColor }}
        >
          Summary
        </h2>
        <p className="text-[15px] leading-snug">{cvData.summary}</p> {/* was 13px */}
      </section>

      {/* Experience */}
      <section className="mb-5">
        <h2
          className="text-[12px] font-bold uppercase tracking-widest mb-3" // was 11px
          style={{ color: brandingColor }}
        >
          Experience
        </h2>
        <div className="space-y-4">
          {cvData.experience.map((exp: any, i: number) => (
            <div key={i}>
              <div className="flex justify-between items-baseline mb-0.5">
                <h3 className="text-[15px] font-bold">{exp.title}</h3> {/* was 13px */}
                <span className="text-[13px] opacity-50">{exp.period}</span> {/* was 11px */}
              </div>
              <p className="text-[13px] font-medium mb-1 opacity-70"> {/* was 11px */}
                {exp.company}
              </p>
              <ul className="list-disc list-outside ml-4 space-y-0.5">
                {exp.description.map((bullet: string, j: number) => (
                  <li key={j} className="text-[13px] leading-snug"> {/* was 11px */}
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Education + Skills */}
      <div className="grid grid-cols-2 gap-10 mb-12">
        <section>
          <h2
            className="text-[12px] font-bold uppercase tracking-widest mb-3" // was 11px
            style={{ color: brandingColor }}
          >
            Education
          </h2>
          <div className="space-y-3">
            {cvData.education.map((edu: any, i: number) => (
              <div key={i}>
                <h3 className="text-[13px] font-bold">{edu.degree}</h3> {/* was 11px */}
                <p className="text-[13px] opacity-70">{edu.school}</p> {/* was 11px */}
                <p className="text-[13px] opacity-50">{edu.period}</p> {/* was 11px */}
              </div>
            ))}
          </div>
        </section>

        {skillCategories && skillCategories.length > 0 ? (
          <section>
            <h2
              className="text-[12px] font-bold uppercase tracking-widest mb-3" // was 11px
              style={{ color: brandingColor }}
            >
              Skills
            </h2>
            <div className="space-y-2">
              {skillCategories.map(({ category, items }, i) => (
                <div key={i}>
                  <span
                    className="text-[13px] font-semibold" // was 11px
                    style={{ color: brandingColor }}
                  >
                    {category}:{" "}
                  </span>
                  <span className="text-[13px] opacity-80">{items}</span> {/* was 11px */}
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}