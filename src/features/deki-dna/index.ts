import type { DekiDna } from "@/features/passport/types";

// Mulberry32. Keep the draw order stable for each generator revision.
export function generate(seed: number, version: number): DekiDna {
  let state = seed ^ Math.imul(version, 0x9e3779b9);
  function draw(count: number) {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * count);
  }
  return {
    seed,
    generatorVersion: version,
    species: ["Mochi", "Zumi", "Bloop", "Nubo", "Kiro", "Piko"][draw(6)],
    traits: {
      color: "hsl(" + draw(24) * 15 + ", 88%, 68%)",
      eyes: draw(8),
      antennae: draw(8),
      pattern: draw(10),
      personality: [
        "Cariñoso",
        "Hiperactivo",
        "Curioso",
        "Soñador",
        "Aventurero",
        "Travieso",
      ][draw(6)],
      proportions: draw(5),
    },
  };
}
