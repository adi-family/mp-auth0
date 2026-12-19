import { timingSafeEqual } from "node:crypto";
import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[auth0-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawText = await trigger.text();
const headers = await trigger.headers();

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

const secretVar = trigger.extra("webhook_secret_env", "AUTH0_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);

if (webhookSecret) {
  const auth = headers["authorization"]?.trim() ?? "";
  const stripped = auth.replace(/^bearer\s+/i, "").trim();
  if (!auth || (!safeEqual(auth, webhookSecret) && !safeEqual(stripped, webhookSecret))) {
    console.error("[auth0-webhook] invalid or missing Authorization header");
    process.exit(1);
  }
} else {
  console.warn(
    `[auth0-webhook] ${secretVar} is not set — skipping Authorization header verification`,
  );
}

// Auth0 Custom Webhook Log Streams support JSON Array, JSON Object, or JSON Lines (NDJSON).
let entries: Record<string, any>[] = [];
try {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed);
    entries = Array.isArray(parsed) ? parsed : [parsed];
  } else {
    entries = trimmed
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  }
} catch (err) {
  // Fallback: try NDJSON when multiple JSON objects are separated by newlines
  try {
    entries = rawText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  } catch {
    console.error(`[auth0-webhook] payload is not valid JSON/NDJSON: ${err}`);
    process.exit(1);
  }
}

if (entries.length === 0) {
  console.log("[auth0-webhook] empty log batch — nothing to process");
  process.exit(0);
}

const emitEvents = trigger.extraBool("emit_events", true);
const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "f,fp,fu,limit_wc,limit_ui,fapi")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

const matchedLines: string[] = [];

for (const entry of entries) {
  const data = entry.data && typeof entry.data === "object" ? entry.data : entry;
  const rawType = typeof data.type === "string" ? data.type.toLowerCase() : "event";
  const logType = rawType.replace(/[^a-z0-9._-]+/g, "_") || "event";
  const logId: string = entry.log_id ?? data.log_id ?? "";
  const description: string = data.description ?? "";
  const clientName: string = data.client_name ?? data.client_id ?? "";
  const userName: string = data.user_name ?? data.user_id ?? "";
  const ip: string = data.ip ?? "";
  const date: string = data.date ?? "";

  console.log(
    `[auth0-webhook] ${logType}${clientName ? ` [${clientName}]` : ""}${userName ? ` user=${userName}` : ""}: ${description || "(no description)"}`,
  );

  const summary = {
    ...(logId ? { log_id: String(logId) } : {}),
    type: logType,
    ...(description ? { description } : {}),
    ...(clientName ? { client: clientName } : {}),
    ...(userName ? { user: userName } : {}),
    ...(ip ? { ip } : {}),
    ...(date ? { date } : {}),
  };

  if (emitEvents) {
    const eventName = `auth0.log.${logType}`;
    try {
      await events.emit(eventName, summary);
    } catch (err) {
      console.error(`[auth0-webhook] failed to emit ${eventName}: ${err}`);
    }
  }

  if (!allowedEvents || allowedEvents.has(logType)) {
    matchedLines.push(
      `- [${logType}] ${description || "(no description)"}${clientName ? ` | app: ${clientName}` : ""}${userName ? ` | user: ${userName}` : ""}${ip ? ` | ip: ${ip}` : ""}`,
    );
  }
}

if (agent && matchedLines.length > 0) {
  const lines = [
    `Auth0 log stream alert (${matchedLines.length} matching event${matchedLines.length === 1 ? "" : "s"}):`,
    ...matchedLines.slice(0, 20),
    "",
    "Use the auth0 MCP server to inspect recent tenant logs, affected application/action config, and user activity, then summarize potential security or configuration issues.",
  ];

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[auth0-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
