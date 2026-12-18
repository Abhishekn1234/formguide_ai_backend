import { getIntegerEnv, getOptionalEnv } from "../../features/config/env";

export interface AiCompletionRequest {
    system: string;
    prompt: string;
    maxTokens?: number;
}

export interface AiClient {
    readonly provider: string;
    readonly model: string | null;
    readonly available: boolean;
    complete(request: AiCompletionRequest): Promise<string | null>;
}

const timeoutMs = (): number =>
    getIntegerEnv("AI_TIMEOUT_SECONDS", 30, { min: 5, max: 180 }) * 1000;

const postJson = async (
    url: string,
    headers: Record<string, string>,
    body: unknown,
): Promise<unknown> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs());

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json", ...headers },
            body: JSON.stringify(body),
            signal: controller.signal,
        });

        if (!response.ok) {
            console.warn(`AI provider responded with status ${response.status}`);
            return null;
        }
        return (await response.json()) as unknown;
    } catch (error) {
        console.warn(
            "AI provider request failed:",
            error instanceof Error ? error.message : error,
        );
        return null;
    } finally {
        clearTimeout(timeout);
    }
};

class OpenAiClient implements AiClient {
    readonly provider = "openai";
    readonly model: string;
    readonly available = true;

    constructor(
        private readonly apiKey: string,
        model: string,
    ) {
        this.model = model;
    }

    async complete(request: AiCompletionRequest): Promise<string | null> {
        const payload = (await postJson(
            "https://api.openai.com/v1/chat/completions",
            { authorization: `Bearer ${this.apiKey}` },
            {
                model: this.model,
                temperature: 0.2,
                max_tokens: request.maxTokens ?? 500,
                messages: [
                    { role: "system", content: request.system },
                    { role: "user", content: request.prompt },
                ],
            },
        )) as { choices?: Array<{ message?: { content?: string } }> } | null;

        const content = payload?.choices?.[0]?.message?.content;
        return typeof content === "string" && content.trim() ? content.trim() : null;
    }
}

class GeminiClient implements AiClient {
    readonly provider = "gemini";
    readonly model: string;
    readonly available = true;

    constructor(
        private readonly apiKey: string,
        model: string,
    ) {
        this.model = model;
    }

    async complete(request: AiCompletionRequest): Promise<string | null> {
        const payload = (await postJson(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
            { "x-goog-api-key": this.apiKey },
            {
                systemInstruction: { parts: [{ text: request.system }] },
                contents: [{ role: "user", parts: [{ text: request.prompt }] }],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: request.maxTokens ?? 500,
                },
            },
        )) as {
            candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
            }>;
        } | null;

        const content = payload?.candidates?.[0]?.content?.parts
            ?.map((part) => part.text ?? "")
            .join("");
        return typeof content === "string" && content.trim() ? content.trim() : null;
    }
}

class AnthropicClient implements AiClient {
    readonly provider = "anthropic";
    readonly model: string;
    readonly available = true;

    constructor(
        private readonly apiKey: string,
        model: string,
    ) {
        this.model = model;
    }

    async complete(request: AiCompletionRequest): Promise<string | null> {
        const payload = (await postJson(
            "https://api.anthropic.com/v1/messages",
            {
                "x-api-key": this.apiKey,
                "anthropic-version": "2023-06-01",
            },
            {
                model: this.model,
                max_tokens: request.maxTokens ?? 500,
                system: request.system,
                messages: [{ role: "user", content: request.prompt }],
            },
        )) as { content?: Array<{ type?: string; text?: string }> } | null;

        const block = payload?.content?.find((item) => item.type === "text");
        return block?.text?.trim() ? block.text.trim() : null;
    }
}

class UnavailableClient implements AiClient {
    readonly provider = "none";
    readonly model = null;
    readonly available = false;

    async complete(): Promise<string | null> {
        return null;
    }
}

const selectClient = (): AiClient => {
    const provider = (getOptionalEnv("AI_PROVIDER") ?? "none").toLowerCase();
    const model = getOptionalEnv("AI_MODEL");

    if (provider === "openai") {
        const apiKey = getOptionalEnv("OPENAI_API_KEY");
        if (apiKey) return new OpenAiClient(apiKey, model ?? "gpt-4o-mini");
        console.warn("AI_PROVIDER=openai but OPENAI_API_KEY is missing; using template fallback");
    }

    if (provider === "gemini") {
        const apiKey = getOptionalEnv("GEMINI_API_KEY");
        if (apiKey) return new GeminiClient(apiKey, model ?? "gemini-2.5-flash");
        console.warn("AI_PROVIDER=gemini but GEMINI_API_KEY is missing; using template fallback");
    }

    if (provider === "anthropic") {
        const apiKey = getOptionalEnv("ANTHROPIC_API_KEY");
        if (apiKey) return new AnthropicClient(apiKey, model ?? "claude-3-5-haiku-latest");
        console.warn(
            "AI_PROVIDER=anthropic but ANTHROPIC_API_KEY is missing; using template fallback",
        );
    }

    if (provider !== "none" && provider !== "openai" && provider !== "gemini" && provider !== "anthropic") {
        throw new Error(
            `Unsupported AI_PROVIDER "${provider}". Use none, openai, gemini, or anthropic.`,
        );
    }

    return new UnavailableClient();
};

export const aiClient: AiClient = selectClient();

export const parseJsonFromModel = <T>(raw: string | null): T | null => {
    if (!raw) return null;

    const cleaned = raw.replace(/```json/gi, "```").split("```").join("").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) return null;

    try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
    } catch {
        return null;
    }
};
