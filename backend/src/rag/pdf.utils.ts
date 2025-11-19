import * as fs from "fs";
import pdf from "pdf-parse";

export async function extractPdfText(path: string): Promise<string> {
  const dataBuffer = fs.readFileSync(path);
  const result = await pdf(dataBuffer);
  return result.text;
}
