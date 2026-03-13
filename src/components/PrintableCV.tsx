interface Props {
  cvPrintRef: React.RefObject<HTMLDivElement | null>;
  brandingColor: string;
  cvData: any;
}

// Simple parser: each string is already "Category: items"
// Just split by first ":" to get category and items
function parseSkillCategories(
  technicalSkills: string[],
): { category: string; items: string }[] {
  const categorized: { category: string; items: string }[] = [];
  const uncategorizedSkills: string[] = [];

  technicalSkills.forEach((skill) => {
    const trimmed = skill.trim();
    if (!trimmed) return;

    const colonIdx = trimmed.indexOf(":");

    if (colonIdx === -1) {
      // No colon - treat as uncategorized skill
      uncategorizedSkills.push(trimmed);
    } else {
      const category = trimmed.slice(0, colonIdx).trim();
      const items = trimmed.slice(colonIdx + 1).trim();

      if (category && items) {
        categorized.push({ category, items });
      } else if (category && !items) {
        // Category without items
        uncategorizedSkills.push(category);
      }
    }
  });

  const result = [...categorized];
  if (uncategorizedSkills.length > 0) {
    result.push({
      category: "Other Skills",
      items: uncategorizedSkills.join(", "),
    });
  }

  return result;
}

export function PrintableCV({ cvData, cvPrintRef, brandingColor }: Props) {
  const rawSkills = Array.isArray(cvData.technicalSkills)
    ? cvData.technicalSkills
    : [cvData.technicalSkills];

  const skillCategories = parseSkillCategories(rawSkills);

  return (
    <div
      ref={cvPrintRef}
      className="w-[210mm] bg-white text-black font-sans"
      style={{ color: "#000", fontSize: "15px" }}
    >
      {/* Header */}
      <header
        className="border-b-2 pb-4 mb-5"
        style={{ borderColor: brandingColor }}
      >
        <h1
          className="text-3xl font-bold mb-1 uppercase tracking-tight"
          style={{ color: brandingColor }}
        >
          {cvData.name}
        </h1>
        <p className="text-[15px] opacity-70">{cvData.contact}</p>
      </header>

      {/* Summary */}
      <section className="mb-5">
        <h2
          className="text-[12px] font-bold uppercase tracking-widest mb-2"
          style={{ color: brandingColor }}
        >
          Summary
        </h2>
        <p className="text-[15px] leading-snug">{cvData.summary}</p>
      </section>

      {/* Experience */}
      <section className="mb-5">
        <h2
          className="text-[12px] font-bold uppercase tracking-widest mb-3"
          style={{ color: brandingColor }}
        >
          Experience
        </h2>
        <div className="space-y-4">
          {cvData.experience.map((exp: any, i: number) => (
            <div key={i}>
              <div className="flex justify-between items-baseline mb-0.5">
                <h3 className="text-[15px] font-bold">{exp.title}</h3>
                <span className="text-[13px] opacity-50">{exp.period}</span>
              </div>
              <p className="text-[13px] font-medium mb-1 opacity-70">
                {exp.company}
              </p>
              <ul className="list-disc list-outside ml-4 space-y-0.5">
                {exp.description.map((bullet: string, j: number) => (
                  <li key={j} className="text-[13px] leading-snug">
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
            className="text-[12px] font-bold uppercase tracking-widest mb-3"
            style={{ color: brandingColor }}
          >
            Education
          </h2>
          <div className="space-y-3">
            {cvData.education.map((edu: any, i: number) => (
              <div key={i}>
                <h3 className="text-[13px] font-bold">{edu.degree}</h3>
                <p className="text-[13px] opacity-70">{edu.school}</p>
                <p className="text-[13px] opacity-50">{edu.period}</p>
              </div>
            ))}
          </div>
        </section>

        {skillCategories && skillCategories.length > 0 ? (
          <section>
            <h2
              className="text-[12px] font-bold uppercase tracking-widest mb-3"
              style={{ color: brandingColor }}
            >
              Skills
            </h2>
            <div className="space-y-2">
              {skillCategories.map(({ category, items }, i) => (
                <div key={i} className="leading-[18px]">
                  <span
                    className="text-[13px] font-semibold"
                    style={{ color: brandingColor }}
                  >
                    {category}:{" "}
                  </span>
                  <span className="text-[13px] opacity-80">{items}</span>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
