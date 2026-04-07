import { validateWebsitePayload } from "./validateWebsite.js";

const DEFAULT_MODEL = "gemini-2.0-flash";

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

function buildPrompt(description, businessType) {
  return `You are a senior brand strategist and website copywriter. Create concise, polished, conversion-focused landing page content with a professional digital marketing agency tone. Keep services specific and practical.

Create website content for this business.

Business description: ${description}
Business type: ${businessType}

Return only the JSON object requested by the schema. The business name should feel premium and believable. The description should be 2-3 crisp sentences. Services must be a list of at least 4 clear offerings. The CTA messages should feel warm, confident, and ready for client outreach.`;
}

export function normalizeGenerateInput(body = {}) {
  return {
    description: typeof body.description === "string" ? body.description.trim() : "",
    businessType:
      typeof body.businessType === "string" && body.businessType.trim()
        ? body.businessType.trim()
        : "Digital Marketing Agency"
  };
}

export async function generateWebsiteContent({ description, businessType }) {
  const model = process.env.GEMINI_MODEL || process.env.OPENAI_MODEL || DEFAULT_MODEL;
  const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Server configuration error: GEMINI_API_KEY is missing.");
  }

  const geminiResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: buildPrompt(description, businessType) }]
          }
        ],
        generationConfig: {
          temperature: 0.8,
          responseMimeType: "application/json",
          responseJsonSchema: responseSchema
        }
      })
    }
  );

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

  return validateWebsitePayload(JSON.parse(rawText));
}

