/// <reference types="mocha" />
import "mocha/mocha.js";
import { assert } from "chai";
import { getMochaConfig } from "@webwriter/build/test";
import "../src/widgets/webwriter-word-puzzle";
 import { cleanup, edit, hasDrawer, mount, open, parts, snippet, until } from "./helpers";

mocha.setup(getMochaConfig());

describe("<webwriter-word-puzzle> localization", function () {
  afterEach(cleanup);

  it("a language on the widget translates the widget, its drawer and its clue box", async function () {
    const widget = await open("Crossword-Animals");
    assert.include(parts(widget).clues.shadowRoot.textContent, "Across", "source language first");
    widget.setAttribute("lang", "de");
    await until(() => parts(widget).clues.shadowRoot.textContent.includes("Waagerecht"), "the clue box in German");
    const clues = parts(widget).clues;
    assert.equal(clues.shadowRoot.querySelector('.clueboxDown th[scope="col"]').textContent, "Senkrecht");
    const previous = clues._wordsClues;
    clues._wordsClues = [{ word: "Katze", x: 0, y: 0, clueNumber: 1, across: true }];
    await clues.updateComplete;
    assert.include(clues.shadowRoot.querySelector(".clueboxDown tbody").textContent, "Keine Wörter");
    assert.include(clues.shadowRoot.querySelector(".clueboxAcross tbody").textContent, "Kein Hinweis für dieses Wort");
    clues._wordsClues = previous;
    await clues.updateComplete;
    edit(widget);
    await until(() => (parts(widget).root.querySelector("#edit-words") as HTMLElement)?.title === "Wörter bearbeiten", "the button in German");
    await until(() => hasDrawer(widget) && parts(widget).input.shadowRoot.textContent.includes("Rätsel generieren"), "the drawer in German");
    assert.equal((parts(widget).root.querySelector("#answer-check") as HTMLElement).title, "Antworten überprüfen");
  });

  it("the editor's declarations follow the language", async function () {
    const widget = await open("Crossword-Animals");
    const label = () => (widget as any).options.puzzle.controls.type.label._ ?? (widget as any).options.puzzle.controls.type.label;
    assert.equal(label(), "Puzzle Type");
    let told = 0;
    widget.addEventListener("optionschange", () => told++);
    widget.setAttribute("lang", "de");
    await until(() => label() === "Puzzle-Typ", "the option label in German");
    assert.isAbove(told, 0, "optionschange was not sent");
    assert.isString((widget as any).options.puzzle.controls.type.label);
    widget.setAttribute("lang", "en");
    await until(() => label() === "Puzzle Type", "back to English");
  });

  it("the language of an ancestor counts", async function () {
    const { widget } = await mount(`<div lang="de">${snippet("Crossword-Animals")}</div>`);
    await until(() => parts(widget).clues.shadowRoot.textContent.includes("Waagerecht"), "German from the ancestor");
    assert.isFalse(widget.hasAttribute("lang"), "lang was written to the widget");
  });
});

mocha.run();
