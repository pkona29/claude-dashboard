import fs from "fs";
import { AssistantMessage, RawJsonlEntry, RawAssistantMessage } from "@/lib/types";

export function extractAssistantMessages(filePath: string): AssistantMessage[] {
  let content: string;
  try {
    content = fs.readFileSync(filePath, "utf-8");
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const messages: AssistantMessage[] = [];

  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    let entry: RawJsonlEntry;
    try {
      entry = JSON.parse(trimmed);
    } catch {
      continue;
    }

    if (entry.type !== "assistant") continue;
    const msg = entry as RawAssistantMessage;
    if (!msg.requestId || seen.has(msg.requestId)) continue;

    seen.add(msg.requestId);
    messages.push({
      requestId: msg.requestId,
      timestamp: new Date(msg.timestamp),
      model: msg.message.model ?? "unknown",
      inputTokens: msg.message.usage.input_tokens,
      outputTokens: msg.message.usage.output_tokens,
      cacheCreationTokens: msg.message.usage.cache_creation_input_tokens ?? 0,
      cacheReadTokens: msg.message.usage.cache_read_input_tokens ?? 0,
    });
  }

  return messages;
}
