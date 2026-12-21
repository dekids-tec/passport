import type { PassportView } from "@/features/passport/types";
export const sample: PassportView = {
  code: "DK-000-0000",
  alias: null,
  since: "2026-12-20",
  deki: null,
  planets: [
    {
      id: "a",
      name: "Antigravedad",
      experienceName: "Antigravedad",
      artKey: "antigravedad",
      color: "#855cff",
      stampShape: "hex",
      visited: true,
      nextSession: null,
      stamps: [
        {
          sessionId: "demo",
          date: "2027-01-12",
          experienceName: "Antigravedad · Enero",
          source: "qr",
        },
      ],
    },
    {
      id: "b",
      name: "Restart",
      experienceName: "Restart",
      artKey: "restart",
      color: "#15ded4",
      stampShape: "shield",
      visited: false,
      nextSession: null,
      stamps: [],
    },
  ],
};
