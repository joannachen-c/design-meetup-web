/**
 * Pull an event's rich description out of its public Luma page.
 *
 * Luma embeds the TipTap document as `description_mirror` in the page's JSON
 * payload. Shared by refresh:summaries, sync:luma and the daily sync route, so
 * it stays free of Node-only imports.
 */

import {
  stripLiabilityContent,
  tipTapToHtml,
  tipTapToPlainText,
} from "./tiptap.mjs";

export function extractDescriptionMirror(html) {
  const marker = '"description_mirror":';
  const start = html.indexOf(marker);
  if (start === -1) {
    throw new Error("description_mirror not found in Luma HTML");
  }

  let index = start + marker.length;
  while (index < html.length && /\s/.test(html[index])) index += 1;
  if (html[index] !== "{") {
    throw new Error("description_mirror is not an object");
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let cursor = index; cursor < html.length; cursor += 1) {
    const char = html[cursor];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return JSON.parse(html.slice(index, cursor + 1));
      }
    }
  }

  throw new Error("Failed to parse description_mirror JSON");
}

export async function scrapeDescription(lumaUrl, eventTitle = "", { fetchImpl = fetch } = {}) {
  const response = await fetchImpl(lumaUrl, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (compatible; DesignMeetupBot/1.0; +https://designmeetup.com)",
      accept: "text/html,application/xhtml+xml",
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${lumaUrl}: ${response.status}`);
  }
  const html = await response.text();
  const options = { eventTitle };
  const doc = stripLiabilityContent(extractDescriptionMirror(html), options);
  const summary = tipTapToPlainText(doc, options);
  const summary_html = tipTapToHtml(doc, options);
  if (!summary || !summary_html) {
    throw new Error(`Empty summary for ${lumaUrl}`);
  }
  return { summary, summary_html };
}
