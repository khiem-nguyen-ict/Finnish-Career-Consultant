interface Props {
  cvPrintRef: React.RefObject<HTMLDivElement | null>;
  brandingColor: string;
  cvData: any;
}

// Splits concatenated skill string like "ReactJS, JavaScriptBackend: Node.js"
// into proper category groups: ["Frontend: ReactJS", "Backend: Node.js", ...]
// Also handles technicalSkills without categories by assigning them to "Other Skills"
function parseSkillCategories(
  technicalSkills: string[],
): { category: string; items: string }[] {
  const raw = technicalSkills.join(" ");
  console.log("[parseSkillCategories] Raw joined string:", raw);
  
  // Split wherever a word boundary precedes a capitalized category label followed by ":"
  // e.g. "JavaScriptBackend:" → split before "Backend:"
  const parts = raw.split(/(?<=[a-z\d\)])\s*(?=[A-Z][^:]+:)/);
  console.log("[parseSkillCategories] Parts after regex split:", parts);
  
  // First pass: categorize technicalSkills with colons
  const categorized: { category: string; items: string }[] = [];
  // Collect technicalSkills without categories
  const uncategorizedSkills: string[] = [];
  
  parts.forEach((part) => {
    // Clean up any leading colons or malformed prefixes
    let cleanedPart = part.trim();
    
    // Handle case where AI returns technicalSkills starting with ":" like ":React, Node.js"
    // Also handle "Frontend:" without actual technicalSkills after it
    if (cleanedPart.startsWith(":")) {
      cleanedPart = cleanedPart.substring(1).trim();
      console.log("[parseSkillCategories] Cleaned leading colon, now:", cleanedPart);
    }
    
    // Skip empty parts
    if (!cleanedPart) return;
    
    const colonIdx = cleanedPart.indexOf(":");
    console.log("[parseSkillCategories] Processing part:", cleanedPart, "| colonIdx:", colonIdx);
    
    if (colonIdx === -1) {
      // No colon found - this is an uncategorized skill
      console.log("[parseSkillCategories] No colon found, adding to uncategorized:", cleanedPart);
      uncategorizedSkills.push(cleanedPart);
    } else {
      // Check if there's actually content after the colon
      const category = cleanedPart.slice(0, colonIdx).trim();
      const items = cleanedPart.slice(colonIdx + 1).trim();
      
      if (category && items) {
        categorized.push({ category, items });
      } else if (category && !items) {
        // Category exists but no items after it - treat as uncategorized
        console.log("[parseSkillCategories] Category without items, adding to uncategorized:", category);
        uncategorizedSkills.push(category);
      } else {
        // Empty or malformed - skip
        console.log("[parseSkillCategories] Empty/malformed part, skipping:", cleanedPart);
      }
    }
  });
  
  console.log("[parseSkillCategories] Categorized:", categorized);
  console.log("[parseSkillCategories] Uncategorized technicalSkills:", uncategorizedSkills);
  
  // If we have uncategorized technicalSkills, add them as "Other Skills" at the end
  const result = [...categorized];
  if (uncategorizedSkills.length > 0) {
    result.push({
      category: "Other Skills",
      items: uncategorizedSkills.join(", "),
    });
  }
  
  console.log("[parseSkillCategories] Final result:", result);
  return result;
}

export function PrintableCV({ cvData, cvPrintRef, brandingColor }: Props) {
  // Log skill data for debugging
  console.log("[PrintableCV] Raw cvData.technicalSkills:", cvData.technicalSkills);
  
  const rawSkills = Array.isArray(cvData.technicalSkills) ? cvData.technicalSkills : [cvData.technicalSkills];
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

      {/* Projects */}
      {cvData.projects && cvData.projects.length > 0 && (
        <section className="mb-5">
          <h2
            className="text-[12px] font-bold uppercase tracking-widest mb-3"
            style={{ color: brandingColor }}
          >
            Projects
          </h2>
          <div className="space-y-3">
            {cvData.projects.map((project: any, i: number) => (
              <div key={i}>
                <h3 className="text-[14px] font-bold">{project.name}</h3>
                <p className="text-[13px] opacity-80 mb-1 leading-snug">
                  {project.description}
                </p>
                {project.tech && Array.isArray(project.tech) && (
                  <p className="text-[12px] opacity-60">
                    <span className="font-semibold">Tech: </span>
                    {project.tech.join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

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