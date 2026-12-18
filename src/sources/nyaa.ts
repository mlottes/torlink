import { fetchResilient, HttpError, USER_AGENT } from "../util/net";
import { buildMagnet } from "./magnet";
import { unescapeEntities } from "./rss";
import { parseSize, parseUnixSeconds } from "../util/format";
import type { SearchOptions, Source, SourceId, TorrentResult } from "./types";

const BASE = "https://nyaa.si/";

// Nyaa is split by sidebar group like The Pirate Bay and RuTor. The Anime
// source keeps its all-categories feed minus Software, so anime-adjacent
// rows (live action, literature) still land in Anime; the Software source asks
// only the Applications subcategory, never Games (6_2). The codes are the
// site's, named here so the two feeds cannot drift onto a wrong category.
const NYAA_ALL_CATEGORIES = "0_0";
const NYAA_SOFTWARE_APPLICATIONS = "6_1";
type NyaaCategory = typeof NYAA_ALL_CATEGORIES | typeof NYAA_SOFTWARE_APPLICATIONS;
const SOFTWARE_CATEGORY_PREFIX = "6_";

function tag(item: string, name: string): string {
  return item.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?(.*?)(?:\\]\\]>)?</${name}>`, "s"))?.[1]?.trim() ?? "";
}

async function searchInCategory(
  query: string,
  category: NyaaCategory,
  source: SourceId,
  opts: SearchOptions = {},
): Promise<TorrentResult[]> {
  const params = new URLSearchParams({ page: "rss", q: query.trim(), c: category, f: "0" });
  const res = await fetchResilient(`${BASE}?${params.toString()}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: opts.signal,
  });
  if (!res.ok) throw new HttpError(res.status, `Nyaa returned ${res.status}`);

  const xml = await res.text();
  const out: TorrentResult[] = [];
  for (const item of xml.split("<item>").slice(1)) {
    // The Anime source's feed spans every category; Software rows (6_*) belong
    // to nyaa-software alone, so they never show under Anime.
    if (source === "nyaa" && tag(item, "nyaa:categoryId").startsWith(SOFTWARE_CATEGORY_PREFIX)) {
      continue;
    }
    const infoHash = tag(item, "nyaa:infoHash").toLowerCase();
    const name = unescapeEntities(tag(item, "title"));
    if (!infoHash || !name) continue;
    const seeders = Number(tag(item, "nyaa:seeders"));
    const leechers = Number(tag(item, "nyaa:leechers"));
    const dateStr = tag(item, "pubDate");
    out.push({
      infoHash,
      name,
      sizeBytes: parseSize(tag(item, "nyaa:size")),
      seeders: Number.isFinite(seeders) ? seeders : 0,
      leechers: Number.isFinite(leechers) ? leechers : 0,
      source,
      magnet: buildMagnet(infoHash, name),
      added: parseUnixSeconds(dateStr),
    });
  }
  return out;
}

export const nyaa: Source = {
  id: "nyaa",
  label: "Nyaa",
  groups: ["Anime"],
  homepage: "https://nyaa.si",
  reportsHealth: true,
  search: (query, opts = {}) => searchInCategory(query, NYAA_ALL_CATEGORIES, "nyaa", opts),
};

export const nyaaSoftware: Source = {
  id: "nyaa-software",
  label: "Nyaa",
  groups: ["Software"],
  homepage: "https://nyaa.si",
  reportsHealth: true,
  search: (query, opts = {}) =>
    searchInCategory(query, NYAA_SOFTWARE_APPLICATIONS, "nyaa-software", opts),
};
