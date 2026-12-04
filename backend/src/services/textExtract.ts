// Real extraction for .txt/.csv/.log (direct read), .pdf (pdf-parse), .docx (mammoth).
// PLUG-IN POINT: add Tesseract.js here for scanned image/PDF OCR support (currently not
// implemented - a known, documented gap, same as the original spec's Tesseract recommendation).

export async function extractText(buffer: Buffer, mimeType: string, originalName: string): Promise<string> {
  const lower = originalName.toLowerCase();

  try {
    if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
      const pdfParse = (await import("pdf-parse")).default;
      const result = await pdfParse(buffer);
      return result.text;
    }
    if (lower.endsWith(".docx") || mimeType.includes("wordprocessingml")) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    return buffer.toString("utf-8");
  } catch (err) {
    throw new Error(`Could not extract text from "${originalName}": ${(err as Error).message}`);
  }
}
