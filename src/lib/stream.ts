export type StreamEvent = { type: "delta"; text: string } | { type: "error"; message: string };

export function encodeStreamEvent(event: StreamEvent): string {
  return `${JSON.stringify(event)}\n`;
}
