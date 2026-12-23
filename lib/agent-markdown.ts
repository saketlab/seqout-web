import type { NextRequest } from "next/server";

const WHITESPACE_RE = /\s/g;

/** True when a media-range in Accept is text/markdown with a nonzero q value. */
export function wantsMarkdown(request: NextRequest): boolean {
  const accept = request.headers.get("accept") ?? "";
  return accept.split(",").some((range) => {
    const [type, ...params] = range.trim().toLowerCase().split(";");
    if (type !== "text/markdown") return false;
    return !params.some((p) => p.replace(WHITESPACE_RE, "") === "q=0");
  });
}

export function markdownResponse(body: string, revalidateSeconds: number) {
  return new Response(`${body.trim()}\n`, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": `public, max-age=0, s-maxage=${revalidateSeconds}`,
      vary: "accept",
    },
  });
}
