/**
 * API client for the ParkSense backend.
 * Wraps fetch with typed responses and polling logic.
 */

import type { UploadResponse, JobStatus } from "@/types/api";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function uploadFile(file: File): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${BASE_URL}/upload`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Upload failed");
  }

  return res.json();
}

export async function pollJob(
  jobId: string,
  onProgress: (job: JobStatus) => void,
  intervalMs = 800
): Promise<JobStatus> {
  return new Promise((resolve, reject) => {
    const poll = async () => {
      try {
        const res = await fetch(`${BASE_URL}/analyze/${jobId}`);
        if (!res.ok) {
          throw new Error(`Poll failed: ${res.statusText}`);
        }
        const job: JobStatus = await res.json();
        onProgress(job);

        if (job.status === "completed") {
          resolve(job);
        } else if (job.status === "failed") {
          reject(new Error(job.error || "Processing failed"));
        } else {
          setTimeout(poll, intervalMs);
        }
      } catch (err) {
        reject(err);
      }
    };
    poll();
  });
}

/** Build a full URL for an output asset path */
export function assetUrl(path: string): string {
  if (path.startsWith("http")) return path;
  return `${BASE_URL}${path}`;
}

/** Data URI from base64 string */
export function b64ToDataUri(b64: string): string {
  return `data:image/jpeg;base64,${b64}`;
}
