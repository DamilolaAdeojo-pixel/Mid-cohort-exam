import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import {
  generateWebsiteContent,
  normalizeGenerateInput
} from "./utils/generateWebsiteContent.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFilePath);

dotenv.config({ path: path.resolve(currentDirectory, "../.env"), quiet: true });

const PORT = Number(process.env.PORT) || 5000;

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function handleGenerate(req, res) {
  try {
    const { description, businessType } = normalizeGenerateInput(req.body);

    if (!description) {
      return res.status(400).json({
        error: "Please provide a business description."
      });
    }

    const payload = await generateWebsiteContent({ description, businessType });
    return res.json(payload);
  } catch (error) {
    console.error("Generation error:", error);

    const providerMessage = typeof error?.message === "string" ? error.message : "";
    const statusCode =
      typeof error?.status === "number" && [400, 401, 403, 429].includes(error.status)
        ? error.status
        : 500;
    const errorMessage =
      statusCode === 429
        ? providerMessage.toLowerCase().includes("quota")
          ? "Gemini API quota exceeded. Please check your Gemini API plan or billing, then try again."
          : "The AI service is busy right now. Please try again in a moment."
        : error?.status === 403
          ? "The API key is not authorized for Gemini API. Please verify the key and enabled services."
        : error?.status === 400
          ? "The AI request was rejected. Please check your API key or model settings."
          : "Failed to generate website content.";

    return res.status(statusCode).json({
      error: errorMessage
    });
  }
}

app.post("/generate", handleGenerate);
app.post("/api/generate", handleGenerate);

app.use((_req, res) => {
  res.status(404).json({
    error: "Route not found."
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
