import assert from "node:assert/strict";
import { isValidToken, normalizeCode, safeNext } from "../src/lib/code";
import { decodeSession, encodeSession, withExplorer, withoutExplorer } from "../src/lib/sessionToken";
import { buildClaim, parsePassportView } from "../src/features/passport/utils/parseView";
import { qrPath, qrSvg } from "../src/features/event/utils/qr";
import { buildPoolConfig } from "../src/services/db";
import { parseSurveyQuestions, sanitizeAnswers } from "../src/features/passport/utils/parseSurvey";
import { parseEventScreen, toEventScreenView } from "../src/features/event/services/event.service";

// Pruebas de lógica pura (sin base ni red): `pnpm check:logic`.
const secret = "x".repeat(40);

// Códigos
assert.equal(normalizeCode("4827135"), "DK-482-7135");
assert.equal(normalizeCode(" dk-482-7135 "), "DK-482-7135");
assert.equal(normalizeCode("DK4827135"), "DK-482-7135");
assert.equal(normalizeCode("482713"), null);
assert.equal(normalizeCode("48271355"), null);
assert.equal(normalizeCode("48a2135"), null);
assert.equal(normalizeCode("'; drop table x; --"), null);
assert.equal(normalizeCode(undefined), null);

// next seguro
assert.equal(safeNext("/pasaporte"), "/pasaporte");
assert.equal(safeNext("/v/abcdefghijklmnopqrstuvwx"), "/v/abcdefghijklmnopqrstuvwx");
for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "/jugar", "/v/a", "/pasaporte?x=1", undefined, 5]) assert.equal(safeNext(bad), "/pasaporte");
assert.equal(isValidToken("abcdefghijklmnopqrstuvwx"), true);
assert.equal(isValidToken("short"), false);
assert.equal(isValidToken("has space has space has space"), false);

// Sesión
let s = withExplorer(null, "DK-111-1111");
assert.deepEqual(s, { codes: ["DK-111-1111"], active: "DK-111-1111" });
const cookie = encodeSession(s, secret);
assert.deepEqual(decodeSession(cookie, secret), s);
assert.equal(decodeSession(cookie, "y".repeat(40)), null, "otra llave");
assert.equal(decodeSession(cookie.slice(0, -2) + "xx", secret), null, "firma alterada");
const [body, sig] = cookie.split(".");
const forged = Buffer.from(JSON.stringify({ v: 1, c: ["DK-222-2222"], a: "DK-222-2222" })).toString("base64url");
assert.equal(decodeSession(`${forged}.${sig}`, secret), null, "contenido alterado");
assert.equal(decodeSession(body, secret), null);
assert.equal(decodeSession(undefined, secret), null);
assert.equal(decodeSession("", secret), null);
for (let i = 2; i <= 7; i++) s = withExplorer(s, `DK-${i}${i}${i}-${i}${i}${i}${i}`);
assert.equal(s.codes.length, 5, "máximo 5");
assert.equal(s.active, "DK-777-7777");
assert.ok(!s.codes.includes("DK-111-1111"), "sale el más antiguo");
s = withExplorer(s, "DK-444-4444");
assert.equal(s.active, "DK-444-4444");
assert.equal(s.codes.length, 5);
const rest = withoutExplorer(s, "DK-444-4444");
assert.ok(rest && !rest.codes.includes("DK-444-4444") && rest.active !== "DK-444-4444");
assert.equal(withoutExplorer({ codes: ["DK-111-1111"], active: "DK-111-1111" }, "DK-111-1111"), null);

// Libreta
const planet = { id: "p1", name: "Antigravedad", experienceName: "Antigravedad", artKey: "antigravedad", color: "#7B5CFF", stampShape: "hex", visited: true, stamps: [{ sessionId: "s1", experienceName: "Antigravedad · enero 2027", date: "2027-01-10T16:00:00Z", source: "qr" }], nextSession: null };
const view = parsePassportView({ code: "DK-111-1111", alias: null, since: "2026-12-20T00:00:00Z", planets: [planet], deki: { x: 1 } });
assert.equal(view.deki, null);
assert.equal(view.planets[0].stamps.length, 1);
assert.throws(() => parsePassportView({ ...view, code: 5 }));
assert.throws(() => parsePassportView({ code: "a", alias: null, since: "x", planets: [{ ...planet, stampShape: "pentagon" }] }));
assert.equal(buildClaim("expired", null, view).result, "expired");
assert.equal(buildClaim("no_ticket", null, view).result, "no_ticket");
const claim = buildClaim("stamped", planet.stamps[0], view);
assert.equal(claim.result === "stamped" && claim.planet.id, "p1");
assert.throws(() => buildClaim("stamped", { ...planet.stamps[0], sessionId: "otra" }, view));

// QR
const qr = qrPath("https://example.com/v/abc");
assert.ok(qr.size >= 21 && qr.path.startsWith("M"));

const svg = qrSvg("https://example.com/v/abc");
assert.ok(svg.startsWith("<svg") && svg.includes("<path") && svg.endsWith("</svg>"));

// Encuesta
const questions = parseSurveyQuestions([
  { id: "q1", kind: "text", prompt: "¿Qué te gustó?", required: false, maxLength: 200 },
  { id: "q2", kind: "scale", prompt: "¿Qué tal?", required: true, minLabel: "Mal", maxLabel: "Genial" },
  { id: "q3", kind: "choice", prompt: "¿Cuál?", required: false, options: [{ id: "a", label: "A" }, { id: "b", label: "B" }] },
  { id: "q4", kind: "choice", prompt: "Sin opciones", required: false, options: [] },
  { id: "q5", kind: "otra", prompt: "?" },
  "basura",
]);
assert.deepEqual(questions.map((q) => q.id), ["q1", "q2", "q3"]);
assert.deepEqual(parseSurveyQuestions(null), []);
assert.deepEqual(sanitizeAnswers([{ questionId: "q1", text: "  hola  " }, { questionId: "q2", value: 4 }]), [{ questionId: "q1", text: "hola" }, { questionId: "q2", value: 4 }]);
assert.equal(sanitizeAnswers([{ questionId: "q2", value: 9 }]), null);
assert.equal(sanitizeAnswers([{ questionId: "q2", value: 2.5 }]), null);
assert.equal(sanitizeAnswers([{ value: 2 }]), null);
assert.equal(sanitizeAnswers("x"), null);

// Pantalla del proyector
const screen = parseEventScreen({
  sessionId: "s1", sessionName: "Enero", experienceName: "Antigravedad", planetName: "Antigravedad", artKey: "antigravedad", color: "#7B5CFF", stampShape: "hex",
  startsAt: "2027-01-10T16:00:00Z", endsAt: null, validFrom: null, validUntil: null, active: true,
  stampsCount: 3, recent: [{ maskedCode: "DK-•••-1364", at: "2027-01-10T16:05:00Z" }, { nope: 1 }],
});
assert.equal(screen.stampsCount, 3);
assert.equal(screen.recent.length, 1);
assert.equal(parseEventScreen({ sessionId: "s1", experienceName: "X", startsAt: "2027-01-10T16:00:00Z", active: true }).stampsCount, 0); // sin los campos nuevos: 0
const stage = toEventScreenView(screen, "https://example.com/v/abc");
assert.ok(stage.planet && stage.planet.stampShape === "hex" && stage.qrSvg.startsWith("<svg") && stage.recent[0].maskedCode === "DK-•••-1364");

// Conexión: fuera de localhost siempre TLS verificado; el PEM en texto tiene prioridad y no se afloja con sslmode.
const pem = "-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----";
const remote = buildPoolConfig("postgresql://pasaporte_app.abc:clave@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=disable", pem);
assert.deepEqual(remote.ssl, { rejectUnauthorized: true, ca: pem });
assert.equal(remote.port, 6543);
assert.equal(remote.user, "pasaporte_app.abc");
assert.deepEqual(buildPoolConfig("postgresql://u:p@db.example.com/postgres").ssl, { rejectUnauthorized: true });
assert.equal(buildPoolConfig("postgresql://u:p@localhost:5432/postgres").ssl, false);

console.log("check:logic OK");
