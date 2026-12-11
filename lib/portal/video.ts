/**
 * Turns a stored video link into an embeddable player URL. Unknown hosts
 * return null and the lesson shows an "open video" link instead.
 */
export function toEmbed(url: string | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = u.searchParams.get("v") || u.pathname.match(/\/(?:embed|shorts)\/([\w-]{6,})/)?.[1];
    return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` : null;
  }
  if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}?rel=0&modestbranding=1`;
  if (host === "vimeo.com") {
    const [, id, hash] = u.pathname.split("/");
    return /^\d+$/.test(id ?? "") ? `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ""}` : null;
  }
  if (host === "player.vimeo.com") return url;
  if (host === "drive.google.com") {
    const id = u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] || u.searchParams.get("id");
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }
  if (host === "iframe.mediadelivery.net" || host === "player.mediadelivery.net") return url;
  if (host === "stream.mux.com") {
    const id = u.pathname.replace(/^\//, "").replace(/\.m3u8$/, "");
    return id ? `https://player.mux.com/${id}` : null;
  }
  if (host === "player.mux.com") return url;
  return null;
}
