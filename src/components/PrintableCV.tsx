interface Props {
  cvPrintRef: React.RefObject<HTMLDivElement | null>;
  brandingColor: string;
  cvData: any;
}

export function PrintableCV({ cvData, cvPrintRef, brandingColor }: Props) {
  return (
    <div
      ref={cvPrintRef}
      className="w-[210mm] bg-white p-[20mm] text-black font-sans"
      style={{ color: "#000" }}
    >
      <header
        className="border-b-2 pb-6 mb-8"
        style={{ borderColor: brandingColor }}
      >
        <h1
          className="text-3xl font-bold mb-2 uppercase tracking-tight"
          style={{ color: brandingColor }}
        >
          {cvData.name}
        </h1>
        <p className="text-[13px] opacity-70">{cvData.contact}</p>
      </header>

      <section className="mb-8">
        <h2
          className="text-[11px] font-bold uppercase tracking-widest mb-4"
          style={{ color: brandingColor }}
        >
          Summary
        </h2>
        <p className="text-[13px] leading-relaxed">{cvData.summary}</p>
      </section>

      <section className="mb-8">
        <h2
          className="text-[11px] font-bold uppercase tracking-widest mb-4"
          style={{ color: brandingColor }}
        >
          Experience
        </h2>
        <div className="space-y-6">
          {cvData.experience.map((exp: any, i: number) => (
            <div key={i}>
              <div className="flex justify-between items-baseline mb-1">
                <h3 className="text-[13px] font-bold">{exp.title}</h3>
                <span className="text-[10px] opacity-50">{exp.period}</span>
              </div>
              <p className="text-[11px] font-medium mb-2 opacity-70">
                {exp.company}
              </p>
              <ul className="list-disc list-outside ml-4 space-y-1">
                {exp.description.map((bullet: string, j: number) => (
                  <li key={j} className="text-[11px] leading-relaxed">
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-12">
        <section>
          <h2
            className="text-[11px] font-bold uppercase tracking-widest mb-4"
            style={{ color: brandingColor }}
          >
            Education
          </h2>
          <div className="space-y-4">
            {cvData.education.map((edu: any, i: number) => (
              <div key={i}>
                <h3 className="text-[11px] font-bold">{edu.degree}</h3>
                <p className="text-[9px] opacity-70">{edu.school}</p>
                <p className="text-[9px] opacity-50">{edu.period}</p>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2
            className="text-[11px] font-bold uppercase tracking-widest mb-4"
            style={{ color: brandingColor }}
          >
            Skills
          </h2>
          <div className="flex flex-wrap gap-2">
            {cvData.skills.map((skill: string, i: number) => (
              <span
                key={i}
                className="text-[9px] px-2 py-1 bg-black/5 rounded"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}