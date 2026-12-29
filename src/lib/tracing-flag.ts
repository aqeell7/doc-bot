// Tracing is on only when both Langfuse keys are present in the environment.
// No keys → the bot works exactly as before, with nothing sent anywhere.
export const tracingOn = Boolean(process.env.LANGFUSE_SECRET_KEY && process.env.LANGFUSE_PUBLIC_KEY);
