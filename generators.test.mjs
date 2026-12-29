/* Tests des générateurs d'exercices de MathDrill.
   Le code testé est extrait de index.html (bloc <script id="md-core">),
   pour garder une seule source de vérité et un fichier HTML unique. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const html = readFileSync(path.join(root, "index.html"), "utf8");

const block = html.match(/<script id="md-core">([\s\S]*?)<\/script>/);
assert.ok(block, "bloc <script id=\"md-core\"> introuvable dans index.html");

const dir = mkdtempSync(path.join(tmpdir(), "mathdrill-"));
const corePath = path.join(dir, "core.mjs");
writeFileSync(corePath, block[1] + "\nexport { MDCore };\n", "utf8");
const { MDCore } = await import(pathToFileURL(corePath).href);

const SAMPLES = 400;

function eachExercise(fn, onlyTopic) {
  for (const topic of MDCore.TOPICS) {
    if (onlyTopic && topic.id !== onlyTopic) continue;
    for (let i = 0; i < SAMPLES; i++) {
      const rng = MDCore.mulberry32(1000 + i * 7919);
      const ex = MDCore.buildExercise(topic.id, rng);
      fn(ex, topic, i);
    }
  }
}

test("index.html est autonome (aucune ressource externe)", () => {
  assert.ok(!/<script[^>]+src=/i.test(html), "script externe trouvé");
  assert.ok(!/<link[^>]+href=/i.test(html), "feuille de style externe trouvée");
  assert.ok(!/https?:\/\//i.test(html.replace(/<!--[\s\S]*?-->/g, "")), "URL externe trouvée");
});

test("structure : chaque exercice est complet", () => {
  eachExercise((ex, topic) => {
    assert.equal(ex.topic, topic.id);
    assert.equal(typeof ex.topicLabel, "string");
    assert.ok(ex.topicLabel.length > 2);
    assert.ok(ex.prompt && ex.prompt.length > 20, "énoncé trop court");
    assert.ok(ex.hint && ex.hint.length > 5, "indice darija manquant");
    assert.ok(Array.isArray(ex.steps) && ex.steps.length >= 2, "étapes insuffisantes");
    for (const s of [ex.prompt, ex.hint, ...ex.steps, ex.answer.value]) {
      const str = String(s);
      assert.ok(!/undefined|NaN|Infinity|null/.test(str), "valeur sale dans: " + str);
    }
    assert.ok(typeof ex.data.gen === "string" && ex.data.gen.length > 2);
    if (ex.answer.kind === "number") {
      assert.equal(typeof ex.answer.value, "number");
      assert.ok(Number.isFinite(ex.answer.value));
    } else {
      assert.equal(ex.answer.kind, "choice");
      const opts = ex.answer.options;
      assert.ok(Array.isArray(opts) && opts.length >= 3, "moins de 3 options");
      assert.equal(new Set(opts).size, opts.length, "options en double: " + opts.join(" | "));
      assert.ok(ex.answer.correctIndex >= 0 && ex.answer.correctIndex < opts.length);
      assert.equal(opts[ex.answer.correctIndex], ex.answer.value);
    }
  });
});

test("produit scalaire : les valeurs sont justes", () => {
  eachExercise((ex) => {
    const d = ex.data;
    if (d.gen === "psCoord") {
      assert.equal(d.expected, d.a * d.c + d.b * d.d);
      assert.equal(ex.answer.value, d.expected);
    } else if (d.gen === "psAngle") {
      assert.ok(Math.abs(Math.cos((d.deg * Math.PI) / 180) - d.cos) < 1e-12, "cos incohérent avec l'angle");
      assert.ok(Math.abs(d.expected - d.p * d.q * d.cos) < 1e-9);
    } else if (d.gen === "psOrtho") {
      assert.equal(d.a * d.k + d.b * d.c, 0, "vecteurs non orthogonaux");
    } else if (d.gen === "psNorm") {
      assert.equal(Math.hypot(d.x, d.y), d.expected, "triplet non pythagoricien");
    } else if (d.gen === "psNormeSomme") {
      assert.equal(d.expected, d.p * d.p + d.q * d.q + 2 * d.t);
    } else {
      assert.fail("générateur inconnu " + d.gen);
    }
  }, "scalaire");
});

test("suites : les valeurs sont justes", () => {
  eachExercise((ex) => {
    const d = ex.data;
    if (d.gen === "suTermeArith") {
      assert.equal(d.expected, d.u0 + d.k * d.r);
    } else if (d.gen === "suSommeArith") {
      let s = 0;
      for (let i = 0; i <= d.k; i++) s += d.u0 + i * d.r;
      assert.equal(d.expected, s);
    } else if (d.gen === "suTermeGeo") {
      assert.equal(d.expected, d.u0 * Math.pow(d.q, d.k));
    } else if (d.gen === "suSommeGeo") {
      let s = 0;
      for (let i = 0; i <= d.k; i++) s += d.u0 * Math.pow(d.q, i);
      assert.equal(d.expected, s);
    } else if (d.gen === "suNature") {
      const attendu = d.a === 1 && d.b !== 0 ? 0 : d.b === 0 && d.a !== 1 ? 1 : 2;
      assert.equal(d.expectedIndex, attendu, "nature mal classée");
      assert.equal(ex.answer.correctIndex, attendu);
    } else {
      assert.fail("générateur inconnu " + d.gen);
    }
  }, "suites");
});

test("dérivation : dérivées vérifiées numériquement", () => {
  const h = 1e-6;
  const numDeriv = (f, x) => (f(x + h) - f(x - h)) / (2 * h);
  eachExercise((ex) => {
    const d = ex.data;
    if (d.gen === "dePoly") {
      const f = (x) => d.a * x ** 3 + d.b * x ** 2 + d.c * x + d.d;
      const df = (x) => 3 * d.a * x ** 2 + 2 * d.b * x + d.c;
      for (const x of [-1.7, 0.3, 2.4]) {
        assert.ok(Math.abs(numDeriv(f, x) - df(x)) < 1e-3);
      }
      assert.equal(d.correct, MDCore.poly([[3 * d.a, "x²"], [2 * d.b, "x"], [d.c, ""]]));
    } else if (d.gen === "deQuotient") {
      const f = (x) => (d.a * x + d.b) / (d.c * x + d.d);
      const df = (x) => (d.a * d.d - d.b * d.c) / (d.c * x + d.d) ** 2;
      assert.equal(d.expectedNum, d.a * d.d - d.b * d.c);
      for (const x of [-2.2, 0.7, 1.9]) {
        assert.ok(Math.abs(numDeriv(f, x) - df(x)) < 1e-3, "dérivée du quotient fausse");
      }
    } else if (d.gen === "deTangente") {
      const f = (x) => d.a * x ** 2 + d.b * x + d.c;
      assert.equal(d.slope, 2 * d.a * d.x0 + d.b);
      assert.ok(Math.abs(d.slope - numDeriv(f, d.x0)) < 1e-4);
      assert.ok(Math.abs(d.slope * d.x0 + d.intercept - f(d.x0)) < 1e-9, "la tangente ne passe pas par le point");
    } else if (d.gen === "deSimple") {
      const f = (x) => d.a * x + d.b / x;
      const df = (x) => d.a - d.b / x ** 2;
      for (const x of [-2.5, 0.8, 1.6]) {
        assert.ok(Math.abs(numDeriv(f, x) - df(x)) < 1e-3);
      }
    } else {
      assert.fail("générateur inconnu " + d.gen);
    }
  }, "derivees");
});

test("limites : les valeurs sont justes", () => {
  eachExercise((ex) => {
    const d = ex.data;
    if (d.gen === "liInfini") {
      assert.ok(Math.abs(d.a / d.d - d.expected) < 1e-12);
    } else if (d.gen === "liPole") {
      assert.notEqual(d.a * d.p + d.b, 0, "numérateur nul au pôle");
      const signe = (d.a * d.p + d.b > 0 ? 1 : -1) * (d.side === "+" ? 1 : -1);
      assert.equal(d.expectedIndex, signe > 0 ? 0 : 1);
    } else if (d.gen === "liZero") {
      assert.equal(d.expected, 2 * d.a);
    } else {
      assert.fail("générateur inconnu " + d.gen);
    }
  }, "limites");
});

test("graine fixe : exercice reproductible", () => {
  const a = MDCore.buildExercise("scalaire", MDCore.mulberry32(42));
  const b = MDCore.buildExercise("scalaire", MDCore.mulberry32(42));
  assert.equal(a.prompt, b.prompt);
  assert.equal(a.answer.value, b.answer.value);
  assert.equal(a.id, b.id);
});

test("saisie : nombres, virgules, fractions, signes", () => {
  assert.equal(MDCore.parseAnswer("3,5"), 3.5);
  assert.equal(MDCore.parseAnswer("3.5"), 3.5);
  assert.equal(MDCore.parseAnswer(" 7/2 "), 3.5);
  assert.equal(MDCore.parseAnswer("\u22124"), -4);
  assert.equal(MDCore.parseAnswer("-4"), -4);
  assert.equal(MDCore.parseAnswer("0"), 0);
  assert.equal(MDCore.parseAnswer("abc"), null);
  assert.equal(MDCore.parseAnswer(""), null);
  assert.equal(MDCore.parseAnswer("1/0"), null);
});

test("correction : tolérance et QCM", () => {
  const num = { answer: { kind: "number", value: 3.5, tolerance: 1e-9 } };
  assert.equal(MDCore.checkAnswer(num, "3,50").ok, true);
  assert.equal(MDCore.checkAnswer(num, "7/2").ok, true);
  assert.equal(MDCore.checkAnswer(num, "3,6").ok, false);
  assert.equal(MDCore.checkAnswer(num, "").empty, true);
  const qcm = { answer: { kind: "choice", options: ["a", "b"], correctIndex: 1 } };
  assert.equal(MDCore.checkAnswer(qcm, 1).ok, true);
  assert.equal(MDCore.checkAnswer(qcm, 0).ok, false);
});

test("mélange : chaque thème peut sortir", () => {
  const vus = new Set();
  for (let i = 0; i < 200; i++) vus.add(MDCore.buildExercise("mix", MDCore.mulberry32(i * 131)).topic);
  assert.equal(vus.size, MDCore.TOPICS.length);
});
