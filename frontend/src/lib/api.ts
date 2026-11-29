const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

export const API_URL =
  rawApiUrl && rawApiUrl.length > 0
    ? rawApiUrl.replace(/\/$/, "")
    : process.env.NODE_ENV === "development"
      ? "http://127.0.0.1:5000"
      : "";

export function apiEndpoint(endpoint: string) {
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_URL}${normalizedEndpoint}`;
}

export type ConvertOptions = {
  /** Called with 0–100 while the file uploads, then `null` while the server processes it. */
  onProgress?: (percent: number | null) => void;
  signal?: AbortSignal;
};

/** Uploads a file to a backend converter and returns the resulting blob. */
export function convertToBlob(
  endpoint: string,
  file: File,
  fields: Record<string, string> = {},
  options: ConvertOptions = {}
): Promise<Blob> {
  const formData = new FormData();
  formData.append("file", file);
  Object.entries(fields).forEach(([key, value]) => formData.append(key, value));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiEndpoint(endpoint));
    xhr.responseType = "blob";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        options.onProgress?.(percent >= 100 ? null : percent);
      }
    };
    xhr.upload.onload = () => options.onProgress?.(null);

    xhr.onload = async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.response as Blob);
        return;
      }
      reject(new Error(await readErrorMessage(xhr.status, xhr.response as Blob)));
    };
    xhr.onerror = () =>
      reject(new Error("Could not reach the conversion server. Check your connection and try again."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));

    options.signal?.addEventListener("abort", () => xhr.abort());
    xhr.send(formData);
  });
}

/** Backwards-compatible helper: convert and immediately download. */
export async function convertFile(
  endpoint: string,
  file: File,
  downloadName: string,
  fields: Record<string, string> = {},
  options: ConvertOptions = {}
) {
  const blob = await convertToBlob(endpoint, file, fields, options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = downloadName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function readErrorMessage(status: number, body: Blob | null): Promise<string> {
  if (status === 429) return "Too many requests. Please wait a minute and try again.";
  if (status === 413) return "This file is too large for the server.";

  try {
    const text = body ? await body.text() : "";
    const payload = JSON.parse(text);
    if (typeof payload?.message === "string") return payload.message;
    if (Array.isArray(payload?.message)) return payload.message.join(", ");
  } catch {
    // not JSON
  }
  if (status === 503) return "The server is busy right now. Please try again shortly.";
  return "Conversion failed. Please try again.";
}
