// =====================================================================
// src/lib/openai.ts — ONE shared OpenAI client + ONE model name for the whole project
// =====================================================================

import OpenAI from "openai";
import "dotenv/config";
import { observeOpenAI } from "@langfuse/openai";
import { tracingOn } from "./tracing-flag";

// Change the model in ONE place. (gpt-5-nano was deprecated in Dec 2026.)
export const MODEL = "gpt-6-luna";

// The plain client (embeddings and anything we don't want traced use this).
export const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// llm("rerank") = the same client, but every call is recorded in Langfuse as a
// "generation" named "rerank" (model, prompt, reply, tokens, cost, time).
// With no Langfuse keys in .env it is just the plain client.
export function llm(name: string): OpenAI {
  return tracingOn ? observeOpenAI(client, { generationName: name }) : client;
}
