// Schedule only visible frames. Reset the time origin on resume so background
// time never advances an animation, quality sample or game countdown.
export function visibleFrames(
  element: HTMLElement,
  paint: (ms: number) => void,
  reset: () => void = () => {},
) {
  let inView = false,
    disposed = false,
    request = 0,
    previous = 0,
    clock = 0;
  function tick(now: number) {
    if (!previous) clock ||= now;
    else clock += now - previous;
    previous = now;
    request = requestAnimationFrame(tick);
    paint(clock);
  }
  function sync() {
    const modal = document.querySelector("dialog[open]");
    const active =
      !disposed &&
      inView &&
      !document.hidden &&
      (!modal || modal.contains(element));
    if (active && !request) {
      previous = 0;
      reset();
      request = requestAnimationFrame(tick);
    } else if (!active && request) {
      cancelAnimationFrame(request);
      request = 0;
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  observer.observe(element);
  const dialogs = new MutationObserver(sync);
  dialogs.observe(document.body, {
    attributes: true,
    attributeFilter: ["open"],
    childList: true,
    subtree: true,
  });
  document.addEventListener("visibilitychange", sync);
  return () => {
    disposed = true;
    observer.disconnect();
    dialogs.disconnect();
    document.removeEventListener("visibilitychange", sync);
    cancelAnimationFrame(request);
  };
}
export function lowPower() {
  return (
    navigator.hardwareConcurrency <= 4 || matchMedia("(pointer:coarse)").matches
  );
}
export function pixels(w: number, h: number, budget = Infinity) {
  const low = lowPower();
  return Math.min(
    devicePixelRatio,
    low ? 1.25 : 1.75,
    Math.sqrt(Math.min(budget, low ? 550000 : 1700000) / (w * h)),
  );
}
