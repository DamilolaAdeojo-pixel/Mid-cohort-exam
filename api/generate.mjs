import { generateWebsiteContent, normalizeGenerateInput } from "../server/src/utils/generateWebsiteContent.js";

function parseBody(body) {
  if (!body) {
    return {};
  }

  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }

  return body;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  try {
    const requestBody = parseBody(req.body);
    const { description, businessType } = normalizeGenerateInput(requestBody);

    if (!description) {
      return res.status(400).json({
        error: "Please provide a business description."
      });
    }

    const payload = await generateWebsiteContent({ description, businessType });
    return res.status(200).json(payload);
  } catch (error) {
    console.error("Vercel generation error:", error);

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
        : statusCode === 403
          ? "The API key is not authorized for Gemini API. Please verify the key and enabled services."
          : statusCode === 400
            ? "The AI request was rejected. Please check your API key or model settings."
            : "Failed to generate website content.";

    return res.status(statusCode).json({
      error: errorMessage
    });
  }
}

