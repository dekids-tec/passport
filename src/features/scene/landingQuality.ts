// A coarse pointer says nothing about the GPU. Use capability hints only to
// choose a starting range, then measure the actual frame cadence.
export function landingQuality() {
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const limited = cores <= 2 || (memory !== undefined && memory <= 2);
  const medium = memory !== undefined && memory <= 4;
  const budgets = [250000, 370000, 550000, 750000, 1000000, 1450000, 2000000];
  const ceiling = limited ? 2 : medium ? 4 : 6;
  let level = limited || cores <= 4 ? 2 : 4;
  let previous = 0,
    frames = 0,
    elapsed = 0,
    stable = 0;
  let cooldown = 0,
    warmUntil = 0;
  function reset() {
    previous = frames = elapsed = stable = 0;
  }
  return {
    antialias: !limited,
    detailedModels: !limited,
    get atMinimum() {
      return level === 0;
    },
    reset,
    ratio(w: number, h: number) {
      return Math.min(devicePixelRatio, Math.sqrt(budgets[level] / (w * h)));
    },
    sample(now: number) {
      const delta = previous ? now - previous : 0;
      previous = now;
      // Shader compilation and lazy geometry setup are one-time startup costs.
      warmUntil ||= now + 500;
      if (!delta || now < warmUntil) return;
      // Ignore isolated long tasks when deciding whether to lower resolution.
      elapsed += Math.min(34, delta);
      frames++;
      if (frames < 60 && elapsed < 1000) return;
      const ms = elapsed / frames;
      frames = elapsed = 0;
      if (ms > 17.8) {
        stable = 0;
        cooldown = 12;
        if (level === 0) return;
        level = Math.max(0, level - (ms > 24 ? 2 : 1));
        return true;
      }
      if (cooldown > 0) cooldown--;
      stable = ms < 17.1 && !cooldown ? stable + 1 : 0;
      // Require two good windows before trying a sharper image. A failed
      // promotion must not toggle the drawing buffer every second.
      if (stable >= 2 && level < ceiling) {
        level++;
        stable = 0;
        return true;
      }
    },
  };
}
