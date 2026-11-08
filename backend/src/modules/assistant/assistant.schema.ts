import * as z from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);

export const assistantQuerySchema = z.object({
  query: z.string().trim().min(1).max(500),
  roomId: z.string().min(1).nullable(),
  date,
  start: time,
  end: time,
  history: z
    .array(
      z.object({
        sender: z.enum(["user", "ai"]),
        text: z.string().max(1000),
      }),
    )
    .max(12)
    .optional(),
});

export type AssistantQueryInput = z.infer<typeof assistantQuerySchema>;

/** Oczekiwany kształt odpowiedzi modelu (wymuszony responseSchema). */
export const modelOutputSchema = z.object({
  text: z.string(),
  intent: z.enum(["recommend", "modify", "info", "clarify"]),
  proposals: z
    .array(
      z.object({
        kind: z.enum(["create", "modify", "create_series"]),
        roomSignature: z.string(),
        date: z.string().default(""),
        start: z.string().default(""),
        end: z.string().default(""),
        reason: z.string().optional(),
        reservationId: z.string().optional(),
        /** Tylko create_series: osobny przedział na każdy dzień. */
        title: z.string().optional(),
        slots: z
          .array(z.object({ date: z.string(), start: z.string(), end: z.string() }))
          .optional(),
      }),
    )
    .default([]),
});

export type ModelOutput = z.infer<typeof modelOutputSchema>;
export type ModelProposal = ModelOutput["proposals"][number];

export interface SeriesSlot {
  date: string;
  start: string;
  end: string;
}

export interface ActionCard {
  kind: "create" | "modify" | "create_series";
  roomId: string;
  roomSignature: string;
  roomName: string;
  roomType: string;
  buildingCode: string;
  floor: number;
  date: string;
  start: string;
  end: string;
  reason: string;
  reservationId?: string;
  /** create_series: wszystkie terminy; date/start/end = pierwszy z nich */
  slots?: SeriesSlot[];
  title?: string;
  previous?: {
    roomSignature: string;
    roomName: string;
    date: string;
    start: string;
    end: string;
  };
}

export interface AssistantResponse {
  text: string;
  actionCards: ActionCard[];
}
