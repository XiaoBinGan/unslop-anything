"use strict";

const test = require("node:test");
const assert = require("node:assert");
const path = require("path");

const probePath = path.join(__dirname, "..", "skills", "unslop-anything", "scripts", "dom-probe.js");

test("the DOM probe leaves a link inside a sentence out of small targets (issue #1284)", (t) => {
  const text = (nodeValue) => ({ nodeType: 3, nodeValue });
  const control = (tagName, textContent, width, parentElement) => ({
    tagName,
    parentElement,
    getAttribute: () => null,
    getBoundingClientRect: () => ({ width, height: 19, right: width }),
    textContent,
    outerHTML: "<" + tagName.toLowerCase() + ">",
  });
  const body = { tagName: "BODY", childNodes: [] };
  const sentence = { tagName: "P", childNodes: [] };
  const terms = control("A", "terms", 36, sentence);
  const privacy = control("A", "privacy policy", 91, sentence);
  const help = control("A", "Help", 31, body);
  sentence.childNodes = [text("By signing up you agree to our "), terms, text(" and "), privacy, text(".")];
  body.childNodes = [text("\n  "), sentence, text("\n  "), help, text("\n  ")];
  let controls = [terms, privacy, help];
  body.querySelectorAll = (selector) => selector.startsWith("button,") ? controls : [];
  globalThis.getComputedStyle = () => ({});
  globalThis.document = {
    querySelector: () => null,
    getElementById: () => null,
    documentElement: { scrollWidth: 0 },
    body,
    createTreeWalker: () => ({ nextNode: () => null }),
  };
  t.after(() => {
    delete globalThis.getComputedStyle;
    delete globalThis.document;
  });

  assert.deepStrictEqual(require(probePath)().small, ["Help 31x19"]);

  const prompt = { tagName: "P", childNodes: [] };
  const ok = control("BUTTON", "OK", 30, prompt);
  prompt.childNodes = [text("Press "), ok, text(" to go on.")];
  controls = [ok];
  assert.deepStrictEqual(require(probePath)().small, ["OK 30x19"]);
});

test("the DOM probe loads outside a browser and exports one function", () => {
  assert.strictEqual(typeof require(probePath), "function");
});

test("the DOM probe reads each aria-labelledby reference in order (issue #1282)", (t) => {
  const control = (attributes, textContent = "") => ({
    tagName: "BUTTON",
    getAttribute: (name) => attributes[name] ?? null,
    getBoundingClientRect: () => ({ width: 20, height: 20, right: 20 }),
    textContent,
    outerHTML: "<button></button>",
  });
  const controls = [
    control({ "aria-labelledby": "empty missing\t verb\n object" }),
    control({ "aria-labelledby": "empty missing" }, "Cancel"),
    control({ "aria-labelledby": "verb object", "aria-label": "Keep override" }),
  ];
  const labels = new Map([["empty", " "], ["verb", " Save "], ["object", " draft "]]);
  globalThis.getComputedStyle = () => ({});
  globalThis.document = {
    querySelector: () => null,
    getElementById: (id) => labels.has(id) ? { textContent: labels.get(id) } : null,
    documentElement: { scrollWidth: 0 },
    body: { querySelectorAll: (selector) => selector.startsWith("button,") ? controls : [] },
    createTreeWalker: () => ({ nextNode: () => null }),
  };
  t.after(() => {
    delete globalThis.getComputedStyle;
    delete globalThis.document;
  });

  const { noName, small } = require(probePath)();
  assert.deepStrictEqual(noName, []);
  assert.deepStrictEqual(small, ["Save draft 20x20", "Cancel 20x20", "Keep override 20x20"]);
});
