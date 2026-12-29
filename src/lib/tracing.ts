// =====================================================================
// src/lib/tracing.ts — Langfuse tracing (built on OpenTelemetry)
// Import this FIRST in every entry script, so the recorder is running
// before any traced call happens.
// =====================================================================
import { NodeSDK } from "@opentelemetry/sdk-node";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { startActiveObservation } from "@langfuse/tracing";
import { tracingOn } from "./tracing-flag";

// The recorder. It collects spans in memory and sends them to Langfuse in batches
// in the background, so a user never waits for tracing.
const sdk = tracingOn ? new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor()] }) : null;
sdk?.start();

type SpanKind = "span" | "retriever" | "chain";

// Run `fn` inside a named span. Every traced call made inside it (for example
// llm("answer")) is nested under it, so one question = one tree in Langfuse.
export async function traced<T>(
  name: string,
  input: unknown,
  fn: (span: { traceId: string; update: (u: { output?: unknown; metadata?: Record<string, unknown> }) => void }) => Promise<T>,
  kind: SpanKind = "span"
): Promise<T> {
  if (!tracingOn) {
    return fn({ traceId: "", update: () => {} });
  }
  return startActiveObservation(
    name,
    async (span) => {
      span.update({ input });
      const result = await fn({ traceId: span.traceId, update: (u) => span.update(u) });
      return result;
    },
    { asType: kind } as { asType: "span" }
  );
}

// Short scripts (ask, eval) must call this at the end, or the last spans
// are still in memory when the program exits and never reach Langfuse.
export async function flushTracing(): Promise<void> {
  try {
    await sdk?.shutdown();
  } catch (err) {
    // Tracing must never break the bot: if Langfuse is unreachable, warn and carry on.
    console.error("tracing: could not send traces to Langfuse:", (err as Error).message);
  }
}
