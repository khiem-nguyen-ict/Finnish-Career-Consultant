import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // API routes
  app.use(express.json({ limit: '10mb' }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Finnish Career Consultant Backend is running" });
  });

  app.post("/api/pdf", async (req, res) => {
    const { html, filename } = req.body;
    const apiKey = process.env.PDFSHIFT_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "PDFSHIFT_API_KEY is not configured on the server." });
    }

    try {
      const axios = (await import("axios")).default;
      const response = await axios.post(
        "https://api.pdfshift.io/v3/convert/pdf",
        {
          source: html,
          sandbox: true, // Use sandbox for free testing if needed
        },
        {
          auth: {
            username: apiKey,
            password: "",
          },
          responseType: "arraybuffer",
        }
      );

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename=${filename}.pdf`);
      res.send(response.data);
    } catch (error: any) {
      console.error("PDFShift Error:", error.response?.data || error.message);
      res.status(500).json({ error: "Failed to generate PDF via API" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
