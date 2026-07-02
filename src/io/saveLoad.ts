import type { DsaDocument } from "../model/types";

/** Trigger a browser download of the document as a `.dsa.json` file. */
export function downloadDocument(doc: DsaDocument, filename = "diagram.dsa.json") {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Read and parse a user-selected `.dsa.json` file. */
export function readDocumentFile(file: File): Promise<DsaDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const doc = JSON.parse(String(reader.result)) as DsaDocument;
        if (!doc || typeof doc !== "object" || !Array.isArray(doc.nodes)) {
          throw new Error("Not a valid DSA document.");
        }
        resolve(doc);
      } catch (err) {
        reject(err instanceof Error ? err : new Error("Failed to parse file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}
