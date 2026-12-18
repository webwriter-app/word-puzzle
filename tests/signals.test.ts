/// <reference types="mocha" />
import "mocha/mocha.js";
import { assert } from "chai";
import { getMochaConfig } from "@webwriter/build/test";
import "../src/widgets/webwriter-word-puzzle";
import { cleanup, mount, open, parts, until, wordsOf } from "./helpers";

mocha.setup(getMochaConfig());

const press = (target: Element, key: string) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true }));

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, { pointerId: 3, pointerType: "touch", clientX: x, clientY: y, button: 0, bubbles: true, composed: true, cancelable: true });
const centre = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
const cellAt = (grid: any, row: number, col: number) => grid.shadowRoot.querySelector(`[grid-row="${row}"][grid-col="${col}"]`) as HTMLElement;

describe("<webwriter-word-puzzle> signals", function () {
  this.timeout(15000);
  afterEach(cleanup);

  it("publishes stable progress and solved signals for a crossword", async function () {
    const widget = await open("Crossword-Animals") as any;
    await until(() => wordsOf(widget).length === 11, "words");
    const progress = widget.signals.progress.signal;
    const solved = widget.signals.solved.signal;
    assert.strictEqual(widget.signals.progress.signal, progress, "the signal instance changed");
    const { grid } = parts(widget);
    const cells = await until(() => {
      const found = [...grid.gridEl.querySelectorAll('.cell[answer="true"]')] as HTMLElement[];
      return found.length ? found : null;
    }, "answer cells");
    assert.equal(progress.get(), 0);
    assert.isFalse(solved.get());
    const letter = (cell: HTMLElement) => cell.querySelector(".cell-letter") as HTMLElement;
    const answer = (cell: HTMLElement) => grid.grid[Number(cell.getAttribute("grid-row"))][Number(cell.getAttribute("grid-col"))].answer as string;
    letter(cells[0]).textContent = answer(cells[0]);
    await until(() => progress.get() > 0, "progress after one letter");
    assert.approximately(progress.get(), 1 / cells.length, 1e-9);
    letter(cells[1]).textContent = answer(cells[1]) === "X" ? "Y" : "X";
    await until(() => false, "no change for a wrong letter", 300).catch(() => undefined);
    assert.approximately(progress.get(), 1 / cells.length, 1e-9, "a wrong letter counted");
    cells.forEach(cell => (letter(cell).textContent = answer(cell)));
    await until(() => solved.get(), "solved");
    assert.equal(progress.get(), 1);
    widget.clearAnswers();
    await until(() => progress.get() === 0, "progress after clearing");
    assert.isFalse(solved.get());
  });

  it("declares each published signal with the shape of its value", async function () {
    const widget = await open("Crossword-Animals") as any;
    const declared = widget.signals as Record<string, { shape: string; signal: { get(): unknown } }>;
    assert.deepEqual(Object.fromEntries(Object.entries(declared).map(([name, { shape }]) => [name, shape])), { progress: "number", solved: "boolean" });
    for (const [name, { shape, signal }] of Object.entries(declared)) assert.typeOf(signal.get(), shape, name);
  });

  it("counts the words found in find-the-words", async function () {
    const widget = await open("Find-The-Words-Fruits") as any;
    await until(() => wordsOf(widget).length > 3, "words");
    const { grid } = parts(widget);
    await until(() => grid.gridEl?.querySelector(".cell"), "cells");
    const total = grid._wordsClues.filter((entry: any) => entry.x != null).length;
    assert.equal(widget.signals.progress.signal.get(), 0);
    const word = grid._wordsClues.find((entry: any) => entry.x != null && entry.across);
    const length = [...word.word].filter(letter => /\p{L}/u.test(letter)).length;
    cellAt(grid, word.x, word.y + length - 1).scrollIntoView({ block: "center" });
    const from = centre(cellAt(grid, word.x, word.y)), to = centre(cellAt(grid, word.x, word.y + length - 1));
    cellAt(grid, word.x, word.y).dispatchEvent(pointer("pointerdown", from.x, from.y));
    grid.gridEl.dispatchEvent(pointer("pointermove", to.x, to.y));
    grid.gridEl.dispatchEvent(pointer("pointerup", to.x, to.y));
    await until(() => widget.signals.progress.signal.get() > 0, "progress after a word");
    assert.approximately(widget.signals.progress.signal.get(), 1 / total, 1e-9);
    widget.clearAnswers();
    await until(() => widget.signals.progress.signal.get() === 0, "progress after clearing");
  });

  it("solves a find-the-words puzzle that lists a word twice once every word is found", async function () {
    const wordsClues = [
      { word: "Cat", clueText: null, x: 0, y: 0, across: true, clueNumber: 1 },
      { word: "Cow", clueText: null, x: 0, y: 0, across: false, clueNumber: 1 },
      { word: "Cow", clueText: null, x: 0, y: 0, across: false, clueNumber: 1 },
    ];
    const { widget } = await mount(`<webwriter-word-puzzle type="find-the-words"><script type="application/json" slot="data">${JSON.stringify({ wordsClues })}</script></webwriter-word-puzzle>`) as { widget: any };
    const { grid } = parts(widget);
    await until(() => grid.gridEl?.querySelector('.cell[data-x="2"][data-y="0"]'), "cells");
    const mark = (from: HTMLElement, to: HTMLElement) => { from.focus(); press(from, "Enter"); to.focus(); press(to, "Enter"); };
    mark(cellAt(grid, 0, 0), cellAt(grid, 0, 2));
    await until(() => widget.signals.progress.signal.get() > 0, "progress after Cat");
    assert.approximately(widget.signals.progress.signal.get(), 0.5, 1e-9);
    mark(cellAt(grid, 0, 0), cellAt(grid, 2, 0));
    await until(() => widget.signals.solved.signal.get(), "solved");
  });

  it("a receiver reads the signal and reacts to changes", async function () {
    const widget = await open("Crossword-Animals") as any;
    await until(() => wordsOf(widget).length === 11, "words");
    const seen: number[] = [widget.signals.progress.signal.get()];
    const lifetime = new AbortController();
    const { grid } = parts(widget);
    const cell = await until(() => grid.gridEl?.querySelector('.cell[answer="true"]') as HTMLElement | null, "a cell");
    const poll = setInterval(() => { const value = widget.signals.progress.signal.get(); if (seen.at(-1) !== value) seen.push(value); }, 20);
    lifetime.signal.addEventListener("abort", () => clearInterval(poll));
    cell.querySelector(".cell-letter")!.textContent = grid.grid[Number(cell.getAttribute("grid-row"))][Number(cell.getAttribute("grid-col"))].answer;
    await until(() => seen.length > 1, "a change");
    lifetime.abort();
    assert.equal(seen[0], 0);
    assert.isAbove(seen.at(-1)!, 0);
  });
});

mocha.run();
