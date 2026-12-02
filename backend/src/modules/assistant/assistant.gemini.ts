import { modelOutputSchema } from "./assistant.schema.js";
import type { ModelOutput } from "./assistant.schema.js";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
// Gemini bywa, że zawiesza pojedyncze żądanie - krótszy timeout + jedna ponowna próba.
const TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 2;

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

export interface GeminiTurn {
  role: "user" | "model";
  text: string;
}

export interface GeminiRequest {
  apiKey: string;
  model: string;
  systemInstruction: string;
  turns: GeminiTurn[];
  /** Do podmiany w testach. */
  fetchImpl?: typeof fetch;
}

/** Schemat odpowiedzi w formacie Gemini (podzbiór OpenAPI). */
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    text: { type: "STRING" },
    intent: {
      type: "STRING",
      enum: ["recommend", "modify", "info", "clarify"],
    },
    proposals: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          kind: { type: "STRING", enum: ["create", "modify", "create_series"] },
          roomSignature: { type: "STRING" },
          date: { type: "STRING" },
          start: { type: "STRING" },
          end: { type: "STRING" },
          reason: { type: "STRING" },
          reservationId: { type: "STRING" },
          title: { type: "STRING" },
          slots: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                date: { type: "STRING" },
                start: { type: "STRING" },
                end: { type: "STRING" },
              },
              required: ["date", "start", "end"],
            },
          },
        },
        required: ["kind", "roomSignature", "date", "start", "end", "reason", "slots"],
      },
    },
  },
  required: ["text", "intent", "proposals"],
} as const;

interface GeminiApiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

function isRetryable(status: number): boolean {
  return status === 429 || status >= 500;
}

export async function askGemini(request: GeminiRequest): Promise<ModelOutput> {
  const doFetch = request.fetchImpl ?? fetch;
  const url = `${API_BASE}/${encodeURIComponent(request.model)}:generateContent`;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: request.systemInstruction }] },
    contents: request.turns.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    generationConfig: {
      temperature: 0.3,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  let response: Response | undefined;
  let failure: GeminiError | undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await doFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": request.apiKey,
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) {
        response = res;
        break;
      }
      // Treść błędu zawiera szczegóły konta/klucza - tylko do logów serwera.
      console.error("Gemini error", request.model, res.status, await res.text());
      failure = new GeminiError("Model zwrócił błąd", res.status);
      if (!isRetryable(res.status)) break;
    } catch (error) {
      console.error("Gemini request failed", request.model, attempt, error);
      failure = new GeminiError(
        error instanceof Error && error.name === "TimeoutError"
          ? "Model nie odpowiedział w czasie"
          : "Nie udało się połączyć z modelem",
      );
    }
  }
  if (!response) throw failure ?? new GeminiError("Nie udało się połączyć z modelem");

  const data = (await response.json()) as GeminiApiResponse;
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new GeminiError("Model zwrócił pustą odpowiedź");

  try {
    return modelOutputSchema.parse(JSON.parse(raw));
  } catch {
    throw new GeminiError("Model zwrócił niepoprawny format odpowiedzi");
  }
}
