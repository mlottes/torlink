import { bittorrented } from "./bittorrented";
import { eztv } from "./eztv";
import { fitgirl } from "./fitgirl";
import { nnmclubMovies, nnmclubTv } from "./nnmclub";
import { nyaa, nyaaSoftware } from "./nyaa";
import { subsplease } from "./subsplease";
import { tpbMovies, tpbSoftware, tpbTv } from "./piratebay";
import { rutorMovies, rutorSoftware, rutorTv } from "./rutor";
import { yts } from "./yts";
import { SOURCE_GROUPS, type Source, type SourceGroup, type SourceId } from "./types";

const BUILT_IN: readonly Source[] = [
  fitgirl,
  yts,
  tpbMovies,
  rutorMovies,
  nnmclubMovies,
  eztv,
  tpbTv,
  rutorTv,
  nnmclubTv,
  nyaa,
  subsplease,
  rutorSoftware,
  tpbSoftware,
  nyaaSoftware,
  bittorrented,
];

// The built-in list, then the indexers the user added in config.json. One array,
// filled in place at startup before anything searches, so every reader of
// SOURCES sees the same list without being handed it.
const all: Source[] = [...BUILT_IN];

export const SOURCES: readonly Source[] = all;

export function setCustomSources(custom: readonly Source[]): void {
  all.length = BUILT_IN.length;
  all.push(...custom);
}

export const DEFAULT_SOURCE: Source = SOURCES[0]!;

export function getSource(id: SourceId): Source {
  return SOURCES.find((s) => s.id === id) ?? DEFAULT_SOURCE;
}

export function sourcesByGroup(): { group: SourceGroup; sources: Source[] }[] {
  return SOURCE_GROUPS.map((group) => ({
    group,
    sources: SOURCES.filter((s) => s.groups?.includes(group)),
  })).filter((g) => g.sources.length > 0);
}
