import { describe, it, expect, vi, beforeEach } from "vitest";
import { nyaa, nyaaSoftware } from "./nyaa";
import { fetchResilient } from "../util/net";

vi.mock("../util/net", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../util/net")>();
  return { ...actual, fetchResilient: vi.fn() };
});

const mockFetch = vi.mocked(fetchResilient);

// Invented rows in the RSS shape the site sends. The category ids are the
// point: 6_1 is Software - Applications, 1_2 is Anime - English-translated.
const item = (title: string, hash: string, categoryId: string): string =>
  `<item><title>${title}</title>` +
  `<pubDate>Tue, 01 Jan 2030 00:00:00 -0000</pubDate>` +
  `<nyaa:seeders>7</nyaa:seeders><nyaa:leechers>2</nyaa:leechers>` +
  `<nyaa:infoHash>${hash}</nyaa:infoHash>` +
  `<nyaa:categoryId>${categoryId}</nyaa:categoryId>` +
  `<nyaa:size>12.5 MiB</nyaa:size></item>`;

const page = (items: string[]): Response =>
  ({
    ok: true,
    status: 200,
    text: async () => `<rss><channel>${items.join("")}</channel></rss>`,
  }) as unknown as Response;

const SOFTWARE_ROW = item("Wibble Editor 1.0 Patch", "a".repeat(40), "6_1");
const ANIME_ROW = item("Flimberwump S01 1080p", "b".repeat(40), "1_2");

const askedCategory = (): string => {
  const url = new URL(String(mockFetch.mock.calls[0]![0]));
  return url.searchParams.get("c") ?? "";
};

beforeEach(() => {
  mockFetch.mockReset();
});

describe("nyaa-software", () => {
  it("feeds Software only", () => {
    expect(nyaaSoftware.id).toBe("nyaa-software");
    expect(nyaaSoftware.label).toBe("Nyaa");
    expect(nyaaSoftware.groups).toEqual(["Software"]);
    expect(nyaaSoftware.reportsHealth).toBe(true);
  });

  it("asks only the Applications subcategory and tags its rows nyaa-software", async () => {
    mockFetch.mockResolvedValueOnce(page([SOFTWARE_ROW]));
    const results = await nyaaSoftware.search("wibble editor");
    expect(askedCategory()).toBe("6_1");
    expect(results.map((r) => [r.name, r.source])).toEqual([
      ["Wibble Editor 1.0 Patch", "nyaa-software"],
    ]);
  });
});

describe("nyaa", () => {
  it("drops Software rows from its all-categories feed", async () => {
    mockFetch.mockResolvedValueOnce(page([SOFTWARE_ROW, ANIME_ROW]));
    const results = await nyaa.search("flimberwump");
    expect(askedCategory()).toBe("0_0");
    expect(results.map((r) => [r.name, r.source])).toEqual([
      ["Flimberwump S01 1080p", "nyaa"],
    ]);
  });
});
