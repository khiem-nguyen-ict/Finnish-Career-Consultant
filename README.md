# Finnish Career Consultant

An AI-powered career consultant specialized in the Finnish job market, guiding users through a phased job application process to create a Finnish-style CV and cover letter.

## Features

- **Phase 1: Research & Data Collection** – Collect job description, company info, and extract key details (tech stack, keywords, culture, brand color).
- **Phase 2: Motivation Discovery** – Generate tailored multiple-choice questions to help you articulate your motivation for the specific company.
- **Phase 3: CV Tailoring** – Tailor your CV to the job description using Finnish style (minimal, factual, modest, impact-focused) with ATS optimization.
- **Phase 4: Cover Letter Writing** – Generate a 3-paragraph cover letter aligned with Finnish conventions and the company's values.
- **Phase 5: Branding & Visual Polish** – Extract the company's brand color and apply subtle theming to your CV and cover letter; generate PDF-ready outputs.
- **Humanized Writing** – All outputs follow Finnish workplace communication style: short sentences, everyday vocabulary, no exaggeration, action‑verbs, and specific claims.
- **Honesty Rules** – Strict adherence to Finnish honesty norms: no skill inflation, only list demonstrably usable skills, mark learning progress.
- **PDF Export** – Download your tailored CV and cover letter as PDF files with professional filenames.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend**: Express.js (serves frontend and provides API routes)
- **AI**: Google Gemini API (via `google-generativeai` package)
- **Utilities**: PDF generation (jsPDF, html2canvas), file parsing, JSON block extraction
- **TypeScript** for type safety throughout

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- A Gemini API key (get one from [Google AI Studio](https://aistudio.google.com/))

### Installation

1. Clone the repository (if not already done):
   ```bash
   git clone <repository-url>
   cd Finnish-Career-Consultant
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### Environment Variables

Create a `.env.local` file in the root directory (based on `.env.example`) and add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
VITE_API_URL=/api/
APP_VERSION=1.0.0
```

> **Note**: `VITE_API_URL` and `APP_VERSION` are optional but recommended.

### Running Locally

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3014`.

### Building for Production

To create a production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

### Available Scripts

- `npm run dev` – Start development server with Vite HMR
- `npm run build` – Build for production (outputs to `dist/`)
- `npm run preview` – Preview the production build locally
- `npm run clean` – Remove the `dist/` directory
- `npm run lint` – Run TypeScript type checking (no emit)

## Project Structure

```
Finnish-Career-Consultant/
├── api/                  # Backend Express routes and system instructions
├── src/                  # Frontend React source code
│   ├── components/       # Reusable UI components (chat, forms, panels, etc.)
│   ├── hooks/            # Custom React hooks (file upload, scroll, etc.)
│   ├── services/         # Gemini AI service functions
│   ├── utils/            # Utilities (PDF download, JSON parsing, JSONSCRIPT
  ├── types/              # TypeScript interfaces
│   ├── App.tsx           # Main application component (handles phases and chat)
│   ├── Root.tsx          # Entry point (listens for external payloads)
│   ├── index.css         # Global styles (Tailwind base)
│   └── main.tsx          # React DOM entry point
├── public/               # Static assets
├── .env.example          # Example environment variables
├── package.json          # Dependencies and scripts
├── server.ts             # Express + Vite server setup
├── tsconfig.json         # TypeScript configuration
└── README.md
```

## How It Works

1. **Launch the app** and follow the chatbot's guidance.
2. **Phase 1**: Provide the job description, company LinkedIn (if available), and position title. The AI extracts key information and returns a brand color in JSON format.
3. **Phase 2**: Answer multiple‑choice questions about your motivation for the company. Your answers are recorded.
4. **Phase 3**: Upload or paste your current CV. The AI tailors it to the job description, adhering to Finnish style and honesty rules.
5. **Phase 4**: Receive a tailored cover letter (3‑paragraph Finnish format) based on your motivation answers and the job description.
6. **Phase 5**: Review the extracted brand color, apply it to your documents, and download PDF‑ready CV and cover letter.

## Design Principles

- **Finnish Style**: Minimalist, factual, modest, impact‑focused. Avoids American‑style self‑promotion.
- **Honesty**: Only list skills you can demonstrate; inflating levels is considered dishonest in Finnish hiring culture.
- **Humanized Writing**: Short sentences, everyday vocabulary, varied rhythm, action‑verbs, specific claims with numbers.
- **ATS Optimization**: Naturally integrate keywords from the job description without stuffing.
- **PDF‑Ready Output**: Clean formatting suitable for direct export to PDF.

## Privacy & Security

- Your data (job description, CV, answers) is processed solely by the Gemini AI to generate your application materials.
- No personal data is stored permanently; session data is reset when you start a new application.
- The Gemini API key is kept client‑side (via environment variable) and is not exposed to the backend.

## Contributing

This project is bootstrapped with Kilo. For contribution guidelines, please refer to the Kilo documentation.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Ready to craft your Finnish job application?**  
Run `npm run dev` and let the Finnish Career Consultant guide you to success.