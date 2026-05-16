import Tesseract from "tesseract.js";
import { logEvent } from "./logger";

export async function extractImageText(buffer: Buffer): Promise<string> {
  const lang = process.env.TESSERACT_LANG ?? "por";
  const start = Date.now();
  const result = await Tesseract.recognize(buffer, lang, {
    logger: () => {},
  });
  logEvent("ocr.completed", { duration_ms: Date.now() - start, lang });
  return (result.data.text ?? "").trim();
}
