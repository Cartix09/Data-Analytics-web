/**
 * Captions for the video player. Browsers play WebVTT only; SubRip (.srt),
 * the other common export format, differs mainly in its header and the
 * comma before milliseconds, so it is converted when served.
 */
export function toWebVtt(input: string): string {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (/^WEBVTT/.test(text)) return text;
  const body = text.replace(/(\d{1,2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body.trim()}\n`;
}

/** Cue lines look like timings: a valid .vtt or .srt file. */
export const looksLikeCaptions = (text: string) => /\d{1,2}:\d{2}(:\d{2})?[.,]\d{3}\s+-->\s+\d{1,2}:\d{2}(:\d{2})?[.,]\d{3}/.test(text);
