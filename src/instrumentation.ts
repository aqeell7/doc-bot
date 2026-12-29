// Next.js calls register() once when the server starts.
// We start the Langfuse recorder there, only in the Node.js runtime.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./lib/tracing");
  }
}
