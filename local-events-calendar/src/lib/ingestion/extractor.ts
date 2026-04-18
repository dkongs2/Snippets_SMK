import Anthropic from "@anthropic-ai/sdk";

export interface ExtractedEvent {
  title: string;
  description: string | null;
  location: string | null;
  startTime: string; // ISO 8601
  endTime: string | null;
  isAllDay: boolean;
  url: string | null;
  tags: string[];
  confidence: number;
}

const client = new Anthropic();

const EXTRACT_TOOL = {
  name: "extract_events" as const,
  description:
    "Extract structured event information from content. Call this once with all events found.",
  input_schema: {
    type: "object" as const,
    properties: {
      events: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            title: {
              type: "string" as const,
              description: "Event name or title",
            },
            description: {
              type: ["string", "null"] as const,
              description: "Brief description of the event",
            },
            location: {
              type: ["string", "null"] as const,
              description: "Venue name and/or address",
            },
            startTime: {
              type: "string" as const,
              description: "Start date/time in ISO 8601 format",
            },
            endTime: {
              type: ["string", "null"] as const,
              description: "End date/time in ISO 8601 format, or null if unknown",
            },
            isAllDay: {
              type: "boolean" as const,
              description: "Whether this is an all-day event",
            },
            url: {
              type: ["string", "null"] as const,
              description: "Link to tickets, registration, or more info",
            },
            tags: {
              type: "array" as const,
              items: { type: "string" as const },
              description:
                "Category tags like 'music', 'food', 'art', 'outdoor', 'family'",
            },
            confidence: {
              type: "number" as const,
              description:
                "0.0-1.0 confidence that this is a real, specific event with correct details",
            },
          },
          required: [
            "title",
            "startTime",
            "isAllDay",
            "tags",
            "confidence",
          ],
        },
      },
    },
    required: ["events"],
  },
};

const SYSTEM_PROMPT = `You are an event extraction assistant. Given content from a social media post or newsletter, extract all specific, real events mentioned.

Rules:
- Only extract events with a specific date. Ignore vague mentions like "coming soon" or "this summer".
- If the year is not specified, assume the current year or the nearest upcoming occurrence.
- For all-day events (no specific time), set isAllDay to true.
- Set confidence based on how certain you are about the details:
  - 0.9-1.0: Clear event with specific date, time, and location
  - 0.7-0.8: Event is real but some details (time or location) are inferred
  - 0.5-0.6: Might be an event, details are vague
  - Below 0.5: Probably not a real event
- If no events are found, return an empty array.
- Extract tags that describe the event category.`;

export async function extractEvents(
  content: string,
  sourceContext?: string
): Promise<ExtractedEvent[]> {
  const userMessage = sourceContext
    ? `Source: ${sourceContext}\n\nContent:\n${content}`
    : content;

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [EXTRACT_TOOL],
    tool_choice: { type: "tool", name: "extract_events" },
    messages: [
      {
        role: "user",
        content: userMessage.slice(0, 30000), // Cap token usage
      },
    ],
  });

  const toolBlock = response.content.find((block) => block.type === "tool_use");
  if (!toolBlock || toolBlock.type !== "tool_use") {
    return [];
  }

  const result = toolBlock.input as { events: ExtractedEvent[] };
  return result.events || [];
}
