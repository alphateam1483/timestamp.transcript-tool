export interface YouTubeVideoMeta {
  videoId: string;
  url: string;
  thumbnailUrl: string;
  title?: string;
  authorName?: string;
}

export function extractYouTubeVideoId(input: string): string | null {
  const clean = input.trim();
  if (!clean) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }

  const match = clean.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|live\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

export function looksLikeUrlOrId(input: string): boolean {
  const clean = input.trim();
  if (!clean) return false;
  return /^(https?:\/\/|www\.|youtu\.be\/|youtube\.com\/)/i.test(clean) || /^[a-zA-Z0-9_-]{11}$/.test(clean);
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export async function fetchYouTubeOEmbed(
  videoId: string,
  signal?: AbortSignal
): Promise<{ title?: string; authorName?: string }> {
  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;

  const res = await fetch(oembedUrl, { signal });
  if (!res.ok) {
    throw new Error(`oEmbed failed with ${res.status}`);
  }
  const data = (await res.json()) as { title?: string; author_name?: string };
  return {
    title: data.title,
    authorName: data.author_name,
  };
}
