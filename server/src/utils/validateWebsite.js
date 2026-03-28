function ensureText(value, fieldName) {
  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string.`);
  }

  const cleaned = value.trim().replace(/\s+/g, " ");

  if (!cleaned) {
    throw new Error(`${fieldName} cannot be empty.`);
  }

  return cleaned;
}

export function validateWebsitePayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Generated payload must be an object.");
  }

  const name = ensureText(payload.name, "name");
  const description = ensureText(payload.description, "description");

  if (!Array.isArray(payload.services)) {
    throw new Error("services must be an array.");
  }

  const services = [...new Set(payload.services.map((service) => ensureText(service, "service")))];

  if (services.length < 4) {
    throw new Error("At least 4 services are required.");
  }

  if (!payload.cta || typeof payload.cta !== "object" || Array.isArray(payload.cta)) {
    throw new Error("cta must be an object.");
  }

  const cta = {
    whatsapp: ensureText(payload.cta.whatsapp, "cta.whatsapp"),
    email: ensureText(payload.cta.email, "cta.email"),
    formMessage: ensureText(payload.cta.formMessage, "cta.formMessage")
  };

  return {
    name,
    description,
    services,
    cta
  };
}

