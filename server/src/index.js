import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { validateWebsitePayload } from "./utils/validateWebsite.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFilePath);

dotenv.config({ path: path.resolve(currentDirectory, "../.env"), quiet: true });

const PORT = Number(process.env.PORT) || 5000;
const MODEL = process.env.GEMINI_MODEL || process.env.OPENAI_MODEL || "gemini-2.0-flash";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const responseSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "description", "services", "cta"],
  properties: {
    name: {
      type: "string"
    },
    description: {
      type: "string"
    },
    services: {
      type: "array",
      minItems: 4,
      items: {
        type: "string"
      }
    },
    cta: {
      type: "object",
      additionalProperties: false,
      required: ["whatsapp", "email", "formMessage"],
      properties: {
        whatsapp: {
          type: "string"
        },
        email: {
          type: "string"
        },
        formMessage: {
          type: "string"
        }
      }
    }
  }
};

const app = express();

function extractTextFromGeminiResponse(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;

  if (!Array.isArray(parts) || parts.length === 0) {
    return "";
  }

  return parts
    .map((part) => (typeof part?.text === "string" ? part.text : ""))
    .join("")
    .trim();
}

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/generate", async (req, res) => {
  try {
    const description = typeof req.body.description === "string" ? req.body.description.trim() : "";
    const businessType =
      typeof req.body.businessType === "string" && req.body.businessType.trim()
        ? req.body.businessType.trim()
        : "Digital Marketing Agency";

    if (!description) {
      return res.status(400).json({
        error: "Please provide a business description."
      });
    }

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        error: "Server configuration error: GEMINI_API_KEY is missing."
      });
    }

    const prompt = `You are a senior brand strategist and website copywriter. Create concise, polished, conversion-focused landing page content with a professional digital marketing agency tone. Keep services specific and practical.

Create website content for this business.

Business description: ${description}
Business type: ${businessType}

Return only the JSON object requested by the schema. The business name should feel premium and believable. The description should be 2-3 crisp sentences. Services must be a list of at least 4 clear offerings. The CTA messages should feel warm, confident, and ready for client outreach.`;

    const geminiResponse = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.8,
          responseMimeType: "application/json",
          responseJsonSchema: responseSchema
        }
      })
    });

    const geminiPayload = await geminiResponse.json();

    if (!geminiResponse.ok) {
      const apiMessage = geminiPayload?.error?.message;
      const apiError = new Error(apiMessage || "Gemini API request failed.");
      apiError.status = geminiResponse.status;
      throw apiError;
    }

    if (geminiPayload?.promptFeedback?.blockReason) {
      throw new Error(`The AI model blocked the request: ${geminiPayload.promptFeedback.blockReason}.`);
    }

    const rawText = extractTextFromGeminiResponse(geminiPayload);

    if (!rawText) {
      throw new Error("The AI model returned an empty response.");
    }

    const parsed = JSON.parse(rawText);
    const validatedPayload = validateWebsitePayload(parsed);

    return res.json(validatedPayload);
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
});

app.use((_req, res) => {
  res.status(404).json({
    error: "Route not found."
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
