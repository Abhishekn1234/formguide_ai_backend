import pdfParse = require("pdf-parse");
import { ExtractionStatus } from "../../features/common/extractionstatus";
import { getIntegerEnv, getOptionalEnv } from "../../features/config/env";

export interface TextExtractionResult {
    engine: string;
    text: string | null;
    pageCount: number;
    status: ExtractionStatus;
    errorMessage: string | null;
}

export const PDF_MIME_TYPE = "application/pdf";
export const SUPPORTED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/tiff"];

const requestTimeoutMs = (): number =>
    getIntegerEnv("OCR_TIMEOUT_SECONDS", 45, { min: 5, max: 300 }) * 1000;

type PdfParserV1 = (buffer: Buffer) => Promise<{ text?: string; numpages?: number }>;
interface PdfParserV2Instance {
    getText(): Promise<{ text?: string; total?: number; pages?: unknown[] }>;
    destroy?: () => Promise<void>;
}
type PdfParserV2 = new (options: { data: Buffer }) => PdfParserV2Instance;

const extractPdfText = async (
    buffer: Buffer,
): Promise<{ text: string; pageCount: number }> => {
    const pdfModule = pdfParse as unknown;

    if (typeof pdfModule === "function") {
        const parsed = await (pdfModule as PdfParserV1)(buffer);
        return { text: parsed.text ?? "", pageCount: parsed.numpages ?? 0 };
    }

    const Parser = (pdfModule as { PDFParse?: PdfParserV2 }).PDFParse;
    if (!Parser) {
        throw new Error("The installed pdf-parse version is not supported");
    }

    const parser = new Parser({ data: buffer });
    try {
        const result = await parser.getText();
        const pageCount =
            typeof result.total === "number"
                ? result.total
                : Array.isArray(result.pages)
                  ? result.pages.length
                  : 0;
        return { text: result.text ?? "", pageCount };
    } finally {
        await parser.destroy?.();
    }
};

const extractWithOcrApi = async (
    buffer: Buffer,
    mimeType: string,
    fileName: string,
): Promise<TextExtractionResult> => {
    const url = getOptionalEnv("OCR_API_URL");
    const apiKey = getOptionalEnv("OCR_API_KEY");

    if (!url) {
        return {
            engine: "none",
            text: null,
            pageCount: 0,
            status: ExtractionStatus.MANUAL_ENTRY_REQUIRED,
            errorMessage:
                "No OCR provider is configured for images. Set OCR_API_URL or enter the document fields manually.",
        };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), requestTimeoutMs());

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
            },
            body: JSON.stringify({
                fileName,
                mimeType,
                contentBase64: buffer.toString("base64"),
            }),
            signal: controller.signal,
        });

        if (!response.ok) {
            return {
                engine: "ocr-api",
                text: null,
                pageCount: 0,
                status: ExtractionStatus.FAILED,
                errorMessage: `OCR service responded with status ${response.status}`,
            };
        }

        const payload = (await response.json()) as { text?: unknown; pageCount?: unknown };
        const text = typeof payload.text === "string" ? payload.text : "";

        if (!text.trim()) {
            return {
                engine: "ocr-api",
                text: null,
                pageCount: 0,
                status: ExtractionStatus.MANUAL_ENTRY_REQUIRED,
                errorMessage: "The OCR service returned no readable text",
            };
        }

        return {
            engine: "ocr-api",
            text,
            pageCount:
                typeof payload.pageCount === "number" && payload.pageCount > 0
                    ? payload.pageCount
                    : 1,
            status: ExtractionStatus.COMPLETED,
            errorMessage: null,
        };
    } catch (error) {
        return {
            engine: "ocr-api",
            text: null,
            pageCount: 0,
            status: ExtractionStatus.FAILED,
            errorMessage:
                error instanceof Error && error.name === "AbortError"
                    ? "The OCR service timed out"
                    : "The OCR service could not be reached",
        };
    } finally {
        clearTimeout(timeout);
    }
};

export const extractText = async (
    buffer: Buffer,
    mimeType: string,
    fileName: string,
): Promise<TextExtractionResult> => {
    if (mimeType === PDF_MIME_TYPE) {
        try {
            const parsed = await extractPdfText(buffer);
            const text = parsed.text;

            if (!text.trim()) {
                return {
                    engine: "pdf-parse",
                    text: null,
                    pageCount: parsed.pageCount,
                    status: ExtractionStatus.MANUAL_ENTRY_REQUIRED,
                    errorMessage:
                        "The PDF contains no selectable text. It may be a scanned image and needs manual entry or OCR.",
                };
            }

            return {
                engine: "pdf-parse",
                text,
                pageCount: parsed.pageCount,
                status: ExtractionStatus.COMPLETED,
                errorMessage: null,
            };
        } catch (error) {
            return {
                engine: "pdf-parse",
                text: null,
                pageCount: 0,
                status: ExtractionStatus.FAILED,
                errorMessage:
                    error instanceof Error
                        ? `The PDF could not be read: ${error.message}`
                        : "The PDF could not be read",
            };
        }
    }

    if (SUPPORTED_IMAGE_MIME_TYPES.includes(mimeType)) {
        return extractWithOcrApi(buffer, mimeType, fileName);
    }

    return {
        engine: "none",
        text: null,
        pageCount: 0,
        status: ExtractionStatus.MANUAL_ENTRY_REQUIRED,
        errorMessage: `No text extraction is available for ${mimeType}. Enter the document fields manually.`,
    };
};
