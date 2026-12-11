export const VIDEOFAST_BASE_PATH = "/video-downloader";

export const SUPPORTED_PLATFORMS = [
  "TikTok",
  "Instagram",
  "Facebook",
  "X",
  "Vimeo",
] as const;

export type VideoPlatform = (typeof SUPPORTED_PLATFORMS)[number];

export interface VideoFormat {
  id: string;
  label: string;
  ext: string;
  size: string;
}

export interface VideoInfo {
  title: string;
  thumbnail: string;
  duration: string;
  platform: VideoPlatform;
  formats: VideoFormat[];
  isDemo: boolean;
}

export type VideoFastErrorKind =
  | "invalid_link"
  | "unsupported_site"
  | "private_video"
  | "rate_limited"
  | "server_down"
  | "permission_required"
  | "demo_download"
  | "unknown";

export class VideoFastApiError extends Error {
  kind: VideoFastErrorKind;

  constructor(kind: VideoFastErrorKind, message: string) {
    super(message);
    this.name = "VideoFastApiError";
    this.kind = kind;
  }
}

const PLATFORM_HOSTS: ReadonlyArray<{ platform: VideoPlatform; domains: string[] }> = [
  { platform: "TikTok", domains: ["tiktok.com"] },
  { platform: "Instagram", domains: ["instagram.com"] },
  { platform: "Facebook", domains: ["facebook.com", "fb.watch"] },
  { platform: "X", domains: ["x.com", "twitter.com"] },
  { platform: "Vimeo", domains: ["vimeo.com"] },
];

function parseCandidateUrl(value: string): URL | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const withProtocol = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    return new URL(withProtocol);
  } catch {
    return null;
  }
}

function findPlatform(hostname: string): VideoPlatform | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  const entry = PLATFORM_HOSTS.find(({ domains }) =>
    domains.some((domain) => host === domain || host.endsWith(`.${domain}`)),
  );
  return entry?.platform ?? null;
}

export function detectVideoPlatform(value: string): VideoPlatform | null {
  const candidate = parseCandidateUrl(value);
  if (!candidate || !["http:", "https:"].includes(candidate.protocol)) return null;
  return findPlatform(candidate.hostname);
}

export function validateVideoUrl(value: string): { url: string; platform: VideoPlatform } {
  const candidate = parseCandidateUrl(value);
  if (
    !candidate ||
    !["http:", "https:"].includes(candidate.protocol) ||
    candidate.username.length > 0 ||
    candidate.password.length > 0 ||
    candidate.pathname === "/"
  ) {
    throw new VideoFastApiError("invalid_link", "Enter a valid public video link.");
  }

  const platform = findPlatform(candidate.hostname);
  if (!platform) {
    throw new VideoFastApiError(
      "unsupported_site",
      "That site is not supported. Use TikTok, Instagram, Facebook, X, or Vimeo.",
    );
  }

  return { url: candidate.href, platform };
}

export function assertPermissionGranted(confirmed: boolean): void {
  if (!confirmed) {
    throw new VideoFastApiError(
      "permission_required",
      "Confirm that you own this video or have permission to save it.",
    );
  }
}

export function isVideoFastDemoMode(): boolean {
  return !import.meta.env.VITE_API_URL?.trim();
}

function getApiUrl(path: string): URL {
  const baseUrl = import.meta.env.VITE_API_URL?.trim();
  if (!baseUrl) {
    throw new VideoFastApiError("demo_download", "Real downloads are unavailable in demo mode.");
  }

  try {
    const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
    const apiUrl = new URL(path.replace(/^\//, ""), base);
    if (!["http:", "https:"].includes(apiUrl.protocol)) throw new Error("Invalid API protocol");
    return apiUrl;
  } catch {
    throw new VideoFastApiError("server_down", "The download service is not configured correctly.");
  }
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "Size unavailable";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function normalizeDuration(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return "Duration unavailable";
}

function safeThumbnail(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    const thumbnailUrl = new URL(value);
    return thumbnailUrl.protocol === "https:" ? thumbnailUrl.href : "";
  } catch {
    return "";
  }
}

function normalizePlatform(value: unknown, fallback: VideoPlatform): VideoPlatform {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === "tiktok") return "TikTok";
  if (normalized === "instagram") return "Instagram";
  if (normalized === "facebook") return "Facebook";
  if (normalized === "x" || normalized === "twitter" || normalized === "x (twitter)") return "X";
  if (normalized === "vimeo") return "Vimeo";
  return fallback;
}

function parseFormats(value: unknown): VideoFormat[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((format): VideoFormat[] => {
    if (!format || typeof format !== "object") return [];
    const item = format as Record<string, unknown>;
    if (typeof item.id !== "string" || typeof item.label !== "string" || typeof item.ext !== "string") {
      return [];
    }
    const size = typeof item.size === "number"
      ? formatBytes(item.size)
      : typeof item.size === "string" && item.size.trim()
        ? item.size
        : "Size unavailable";
    return [{ id: item.id, label: item.label, ext: item.ext.replace(/^\./, ""), size }];
  });
}

function mockVideoInfo(platform: VideoPlatform): VideoInfo {
  return {
    title: "Sample public video",
    thumbnail: "",
    duration: "00:42",
    platform,
    formats: [
      { id: "1080p", label: "1080p", ext: "mp4", size: "18.4 MB" },
      { id: "720p", label: "720p", ext: "mp4", size: "8.6 MB" },
      { id: "480p", label: "480p", ext: "mp4", size: "3.2 MB" },
      { id: "mp3", label: "MP3 audio", ext: "mp3", size: "1.1 MB" },
    ],
    isDemo: true,
  };
}

export function classifyApiFailure(status: number, body = ""): VideoFastApiError {
  const detail = body.toLowerCase();
  if (status === 429 || /rate.?limit|too many requests/.test(detail)) {
    return new VideoFastApiError("rate_limited", "Too many requests. Please wait a moment and try again.");
  }
  if (/private|paid|drm|protected|subscription/.test(detail) || [401, 403, 404].includes(status)) {
    return new VideoFastApiError(
      "private_video",
      "This video is private, paid, unavailable, or DRM-protected and cannot be downloaded here.",
    );
  }
  if (/unsupported (site|platform)|not supported/.test(detail)) {
    return new VideoFastApiError("unsupported_site", "That video source is not supported.");
  }
  if (status === 400 || /invalid (url|link)|malformed/.test(detail)) {
    return new VideoFastApiError("invalid_link", "The video link could not be read. Check it and try again.");
  }
  if (status >= 500 || status === 0) {
    return new VideoFastApiError("server_down", "The download service is unavailable. Please try again later.");
  }
  return new VideoFastApiError("unknown", "Something went wrong. Please try again.");
}

async function readErrorBody(response: Response): Promise<string> {
  try {
    const value: unknown = await response.json();
    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      return [record.code, record.error, record.message].filter((part) => typeof part === "string").join(" ");
    }
    return "";
  } catch {
    return "";
  }
}

export async function fetchVideoInfo(value: string): Promise<VideoInfo> {
  const parsed = validateVideoUrl(value);
  if (isVideoFastDemoMode()) return mockVideoInfo(parsed.platform);

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(getApiUrl("api/info"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ url: parsed.url }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw classifyApiFailure(response.status, await readErrorBody(response));
    }

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") {
      throw new VideoFastApiError("server_down", "The service returned an unreadable response.");
    }

    const record = payload as Record<string, unknown>;
    const formats = parseFormats(record.formats);
    if (typeof record.title !== "string" || formats.length === 0) {
      throw new VideoFastApiError("server_down", "The service did not return video details.");
    }

    return {
      title: record.title,
      thumbnail: safeThumbnail(record.thumbnail),
      duration: normalizeDuration(record.duration),
      platform: normalizePlatform(record.platform, parsed.platform),
      formats,
      isDemo: false,
    };
  } catch (error) {
    if (error instanceof VideoFastApiError) throw error;
    throw new VideoFastApiError("server_down", "The download service is unavailable. Please try again later.");
  } finally {
    window.clearTimeout(timeout);
  }
}

function filenameFromHeader(value: string | null, format: VideoFormat): string {
  const encoded = value?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plain = value?.match(/filename="?([^";]+)"?/i)?.[1];
  let name = `videofast-${format.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${format.ext}`;
  if (encoded) {
    try {
      name = decodeURIComponent(encoded);
    } catch {
      name = encoded;
    }
  } else if (plain) {
    name = plain;
  }
  return name.split(/[\\/]/).pop()?.replace(/[\r\n]/g, "") || `videofast.${format.ext}`;
}

export async function downloadVideo(
  value: string,
  format: VideoFormat,
  onProgress: (progress: number) => void,
): Promise<{ blob: Blob; filename: string }> {
  const parsed = validateVideoUrl(value);
  if (isVideoFastDemoMode()) {
    throw new VideoFastApiError(
      "demo_download",
      "Demo mode is showing sample details. Connect VITE_API_URL to enable real downloads.",
    );
  }

  const query = new URLSearchParams({ url: parsed.url, format: format.id });
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 120_000);

  try {
    const response = await fetch(getApiUrl(`api/download?${query.toString()}`), {
      method: "GET",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw classifyApiFailure(response.status, await readErrorBody(response));
    }

    const filename = filenameFromHeader(response.headers.get("content-disposition"), format);
    const total = Number(response.headers.get("content-length")) || 0;
    const reader = response.body?.getReader();

    if (!reader) {
      const blob = await response.blob();
      onProgress(100);
      return { blob, filename };
    }

    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      chunks.push(chunk);
      received += chunk.byteLength;
      if (total > 0) onProgress(Math.min(99, Math.round((received / total) * 100)));
    }

    onProgress(100);
    const blobParts = chunks.map((chunk) => {
      const buffer = new ArrayBuffer(chunk.byteLength);
      new Uint8Array(buffer).set(chunk);
      return buffer;
    });
    return {
      blob: new Blob(blobParts, { type: response.headers.get("content-type") || "application/octet-stream" }),
      filename,
    };
  } catch (error) {
    if (error instanceof VideoFastApiError) throw error;
    throw new VideoFastApiError("server_down", "The download could not be completed. Please try again.");
  } finally {
    window.clearTimeout(timeout);
  }
}