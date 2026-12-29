import { llm, MODEL } from "./openai";
import { REFUSAL } from "./refusal";
import { recordChat, type Meter } from "./meter";

// One chunk as it comes back from the database.
export type RetrievedChunk = {
    id: number;              // the row id — needed so the merge can spot the SAME chunk in two lists
    source: string;
    page: number | null;
    position: number;
    content: string;
    similarity: number;
};

// The exam rules. This is what makes "I don't know" possible.
const SYSTEM_PROMPT = `You answer questions using ONLY the numbered context passages provided.
Rules:
1. Use only facts stated in the context. Do not use outside knowledge.
2. After each fact, cite the passage number in square brackets, like [2]. Only use numbers of passages you were given.
3. Answer only what was asked, but include EVERY fact in the context that answers it, even if it is worded differently from the question.
4. If the context answers only part of the question, give that part, then say in one sentence what the documents do not cover.
5. If the context contains nothing that answers the question, reply exactly: "${REFUSAL}" and nothing else.
6. Never repeat a fact. Keep answers short and plain.`;

export async function answerQuestion(question: string, chunks: RetrievedChunk[], meter?: Meter): Promise<string> {

    const context = chunks.map((chunk, i) => `[${i + 1}] ${chunk.content}`).join("\n\n")

    const userMessage = "Content:\n" + context + "\n\nQuestion: " + question;

    const started = Date.now();    
    const response = await llm("answer").chat.completions.create({
        model: MODEL,
        messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userMessage }
        ]
    })
    
    recordChat(meter, "generate", MODEL, Date.now() - started, response.usage);
    return response.choices[0]?.message?.content ?? "";
}

// Same prompt and context as answerQuestion, but the reply arrives in PIECES.
export async function* streamAnswer(question: string, chunks: RetrievedChunk[]): AsyncGenerator<string> {
    const context = chunks.map((chunk, i) => `[${i + 1}] ${chunk.content}`).join("\n\n");
    const userMessage = "Content:\n" + context + "\n\nQuestion: " + question;

    const stream = await llm("answer-stream").chat.completions.create({
        model: MODEL,
        reasoning_effort: "low",   // middle ground: some thinking for the "does the context answer this?" judgement       
        messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userMessage },
        ],
        stream: true,
    });

    for await (const event of stream) {
        const piece = event.choices[0]?.delta?.content;
        if (piece) yield piece;
    }
}