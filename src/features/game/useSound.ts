import { useRef, useState, useEffect } from "react";
export function useSound() {
  const audio = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(false);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function play(notes = [523, 659, 784], active = enabled) {
    if (!active || !window.AudioContext) return;
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    notes.forEach((frequency, i) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + 0.1 * i;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.6);
    });
  }
  return {
    enabled,
    play,
    toggle() {
      setEnabled(!enabled);
      play(undefined, !enabled);
    },
  };
}
