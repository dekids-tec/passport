export const limit = 5;
export const starsFor = (jumps: number) =>
  jumps <= 2 ? 3 : jumps === 3 ? 2 : 1;
export type Tower = [x: number, z: number, rows: number, column?: boolean];
export const levels: {
  title: string;
  hint: string;
  seconds: number;
  towers: Tower[];
}[] = [
  {
    title: "Primer impacto",
    seconds: 25,
    hint: "Salta entre el centro y cada torre.",
    towers: [
      [-5, 0, 3],
      [5, 0, 3],
    ],
  },
  {
    title: "Rascacielos",
    seconds: 23,
    hint: "Busca un ángulo que alcance dos torres.",
    towers: [
      [-4.5, -2, 3],
      [-4.5, 2, 3],
      [5, -1, 4],
    ],
  },
  {
    title: "La gran pirámide",
    seconds: 22,
    hint: "Salta entre el centro y la pirámide.",
    towers: [
      [-2.35, 5, 3],
      [2.35, 5, 3],
      [0, -5, 5],
    ],
  },
  {
    title: "Efecto dominó",
    seconds: 20,
    hint: "Salta en dos esquinas opuestas.",
    towers: [
      [-5.6, -1, 4, true],
      [-3.7, -3.7, 4, true],
      [-1, -5.6, 4, true],
      [5.6, 1, 4, true],
      [3.7, 3.7, 4, true],
      [0.35, 5.85, 4, true],
    ],
  },
  {
    title: "Fortaleza polar",
    seconds: 18,
    hint: "Alinea los dos flancos de la fortaleza.",
    towers: [
      [-4, -3, 4],
      [-4, 2.8, 3],
      [4, -3, 4],
      [4, 2.8, 3],
    ],
  },
];
export type Status = {
  remaining: number;
  seconds: number;
  started: boolean;
  reason?: "time" | "crystal" | "jumps";
  score: number;
  jumps: number;
  combo: number;
  phase: "playing" | "settling" | "won" | "lost";
  ready: boolean;
  impact: number;
};
export const startStatus: Status = {
  remaining: 0,
  seconds: 0,
  started: false,
  score: 0,
  jumps: 0,
  combo: 0,
  phase: "playing",
  ready: true,
  impact: 0,
};
