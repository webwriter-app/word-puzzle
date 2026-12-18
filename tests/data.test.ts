/// <reference types="mocha" />
import "mocha/mocha.js";
import { assert } from "chai";
import { getMochaConfig } from "@webwriter/build/test";
import "../src/widgets/webwriter-word-puzzle";
import { needsLayout } from "../src/model/word-list";
 import { block, cleanup, crosswordWith, edit, hasDrawer, mount, open, parts, positionedAnimals, snippet, until, wait, wordsOf } from "./helpers";

mocha.setup(getMochaConfig());

const firstRow = (widget: HTMLElement) =>
  (parts(widget).input.shadowRoot.querySelector(".clueboxInput") as HTMLTableElement).tBodies[0].rows[0];
// Typing changes the text node Lit rendered; replacing it with textContent would break Lit's part.
const type = (cell: HTMLElement, text: string) => {
  const node = [...cell.childNodes].find((child): child is Text => child.nodeType === Node.TEXT_NODE);
  if (node) node.data = text; else cell.append(text);
};
const save = (widget: HTMLElement) =>
  (parts(widget).input.shadowRoot.querySelector('sl-button[variant="success"]') as HTMLElement).click();

describe("<webwriter-word-puzzle> data block", function () {
  afterEach(cleanup);

  it("the authored block is read", async function () {
    const widget = await open("Crossword-Animals");
    await until(() => wordsOf(widget).length === 11, "11 words in the grid");
    assert.include(wordsOf(widget), "Giraffe");
    await until(() => parts(widget).clues.shadowRoot.textContent.includes("Tall with long neck"), "clues rendered");
  });

  it("an author's change is written to the same block, keeping other keys and attributes", async function () {
    const widget = await open("Crossword-Animals");
    await until(() => wordsOf(widget).length === 11, "words");
    const before = block(widget)!;
    const data = JSON.parse(before.textContent!);
    before.textContent = JSON.stringify({ ...data, other: { keep: "<me>" } });
    await wait(100);
    edit(widget);
    await until(() => hasDrawer(widget), "the drawer");
    const row = firstRow(widget);
    type(row.cells[0], "Dolphin");
    type(row.cells[2], "Clever sea mammal");
    save(widget);
    await until(() => block(widget)!.textContent!.includes("Dolphin"), "the block to carry the new word");
    const after = JSON.parse(block(widget)!.textContent!);
    assert.isTrue(widget.querySelectorAll(":scope > script").length === 1 && block(widget) === before, "the block was replaced or duplicated");
    assert.equal(block(widget)!.getAttribute("slot"), "data");
    assert.equal(block(widget)!.getAttribute("type"), "application/json");
    assert.equal(after.other?.keep, "<me>", "a key the widget does not know was lost");
    assert.isTrue(Array.isArray(after.wordsClues) && after.wordsClues.some((w: any) => w.word === "Dolphin" && w.clueText === "Clever sea mammal"), "the word is not in the data");
    assert.notInclude(block(widget)!.textContent!, "<", "an angle bracket is not escaped");
    assert.equal(widget.getAttribute("type"), "crossword", "the type attribute changed");
    await until(() => wordsOf(widget).includes("Dolphin"), "the grid to show the new word");
  });

  it("the first write creates the block as slot=data JSON", async function () {
    const { widget } = await mount(`<webwriter-word-puzzle type="crossword"></webwriter-word-puzzle>`);
    edit(widget);
    await until(() => hasDrawer(widget), "the drawer");
    const row = firstRow(widget);
    type(row.cells[0], "Cat"); type(row.cells[2], "Pet");
    save(widget);
    await until(() => block(widget), "a data block");
    assert.equal(block(widget)!.getAttribute("slot"), "data");
    assert.equal(block(widget)!.getAttribute("type"), "application/json");
    assert.equal(JSON.parse(block(widget)!.textContent!).wordsClues[0].word, "Cat");
  });

  it("a change made from outside (undo, remote) reaches the widget", async function () {
    const widget = await open("Crossword-Animals");
    await until(() => wordsOf(widget).length === 11, "words");
    block(widget)!.textContent = JSON.stringify({ wordsClues: [{ word: "Owl", clueText: "Night bird", x: 0, y: 0, across: true, clueNumber: 1 }] });
    await until(() => wordsOf(widget).length === 1 && wordsOf(widget)[0] === "Owl", "the grid to follow the block");
  });

  it("an unreadable block is replaced by the author's next change, as before", async function () {
    const widget = await open("Crossword-Animals");
    await until(() => wordsOf(widget).length === 11, "words");
    const errors: unknown[] = [];
    widget.addEventListener("ww-dataerror", event => errors.push((event as CustomEvent).detail), true);
    block(widget)!.textContent = "{ not json";
    await until(() => errors.length > 0, "the data error");
    edit(widget);
    await until(() => hasDrawer(widget), "the drawer");
    const row = firstRow(widget);
    type(row.cells[0], "Fox"); type(row.cells[2], "Red");
    save(widget);
    await until(() => { try { return JSON.parse(block(widget)!.textContent!).wordsClues.some((w: any) => w.word === "Fox"); } catch { return false; } }, "the block to be repaired");
  });

  for (const kind of ["crossword", "find-the-words"]) {
    it(`keeps words, controls and clues aligned when adding and deleting ${kind} rows`, async function () {
      const { widget } = await mount(crosswordWith({ wordsClues: [] }).replace('type="crossword"', `type="${kind}"`));
      edit(widget);
      await until(() => hasDrawer(widget), "the drawer");
      const { input } = parts(widget);
      const table = input.clueboxInput as HTMLTableElement;
      const rows = () => table.tBodies[0].rows;
      const columns = kind === "crossword" ? 3 : 2;
      assert.lengthOf(table.querySelectorAll('thead th[scope="col"]'), columns);
      const remove = async (index: number) => {
        rows()[index].querySelector<HTMLElement>(".minus-button")!.click();
        await input.updateComplete;
      };
      type(rows()[0].cells[0], "Fox");
      if (columns === 3) type(rows()[0].cells[2], "Red");
      type(rows()[1].cells[0], "Cat");
      await remove(0);
      assert.lengthOf(rows(), 5);
      assert.lengthOf(rows()[0].cells, columns);
      assert.equal(rows()[0].cells[0].textContent, "");
      if (columns === 3) assert.equal(rows()[0].cells[2].textContent, "");
      assert.isNotNull(rows()[0].querySelector(".minus-button"));
      table.querySelector<HTMLElement>(".plus-button")!.click();
      await input.updateComplete;
      assert.lengthOf(rows(), 6);
      type(rows()[5].cells[0], "Dog");
      if (columns === 3) type(rows()[5].cells[2], "Barks");
      await remove(1);
      assert.lengthOf(rows(), 5);
      assert.equal(rows()[4].cells[0].textContent, "Dog");
      assert.isFalse(block(widget)?.textContent?.includes("Dog") ?? false);
      save(widget);
      await until(() => block(widget)?.textContent?.includes("Dog"), "saved word");
      const [entry] = JSON.parse(block(widget)!.textContent!).wordsClues;
      assert.equal(entry.word, "Dog");
      assert.equal(entry.clueText ?? null, columns === 3 ? "Barks" : null);
    });
  }

  it("Ctrl+Enter in the drawer still generates the puzzle", async function () {
    const widget = await open("Crossword-Animals");
    edit(widget);
    await until(() => hasDrawer(widget), "the drawer");
    const cell = firstRow(widget).cells[0];
    type(cell, "Lynx");
    const writes: string[] = [];
    const source = block(widget)!;
    const watch = new MutationObserver(records => records.forEach(() => writes.push(source.textContent!)));
    watch.observe(source, { childList: true, characterData: true, subtree: true });
    try {
      const shortcut = new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true, composed: true, cancelable: true });
      cell.dispatchEvent(shortcut);
      assert.isTrue(shortcut.defaultPrevented);
      await until(() => source.textContent!.includes("Lynx"), "the block to carry Lynx");
      await wait(50);
      assert.lengthOf(writes, 1, "only the final layout was saved");
    } finally {
      watch.disconnect();
    }
    await until(() => wordsOf(widget).includes("Lynx"), "the grid to show Lynx");
  });

  it("reads a layout that does not start at row and column 0 and a word without a place before it", async function () {
    const wordsClues = [
      { word: "Dog", clueText: "Barks" },
      { word: "Cat", clueText: "Says meow", x: 2, y: 3, across: true, clueNumber: 1 },
    ];
    const { widget } = await mount(`<webwriter-word-puzzle type="crossword"><script type="application/json" slot="data">${JSON.stringify({ wordsClues })}</script></webwriter-word-puzzle>`);
    const { grid, clues } = parts(widget);
    await until(() => grid.gridEl?.querySelector('[grid-row="2"][grid-col="5"][answer="true"]'), "the last letter of Cat");
    for (const col of [3, 4, 5]) assert.equal(grid.grid[2][col].answer, "CAT"[col - 3]);
    const listed = clues.shadowRoot.textContent;
    assert.include(listed, "Says meow");
    assert.notInclude(listed, "Barks", "a word that is not on the grid is listed");
  });

  it("generates a word that is listed twice once, places every word that can cross another and numbers them in reading order", async function () {
    const { widget } = await mount(`<webwriter-word-puzzle type="crossword"></webwriter-word-puzzle>`);
    edit(widget);
    await until(() => hasDrawer(widget), "the drawer");
    const rows = (parts(widget).input.shadowRoot.querySelector(".clueboxInput") as HTMLTableElement).tBodies[0].rows;
    [["Cat", "Meows"], ["Dog", "Barks"], ["Bird", "Flies"], ["Dog", "Barks"]].forEach(([word, clue], i) => { type(rows[i].cells[0], word); type(rows[i].cells[2], clue); });
    save(widget);
    await until(() => block(widget) && JSON.parse(block(widget)!.textContent!).wordsClues.some((w: any) => w.x != null), "a generated layout");
    const saved = JSON.parse(block(widget)!.textContent!).wordsClues as { word: string; x?: number | null; y?: number | null; clueNumber?: number | null }[];
    assert.deepEqual(saved.map(w => w.word), ["Cat", "Dog", "Bird"]);
    const placed = saved.filter(w => w.x != null && w.y != null);
    assert.sameMembers(placed.map(w => w.word), ["Dog", "Bird"], "Dog and Bird share a letter and must both be placed");
    assert.isNull(saved.find(w => w.word === "Cat")!.clueNumber ?? null, "a word that is not placed has a number");
    const starts = [...new Map(placed.map(w => [`${w.x},${w.y}`, w])).values()].sort((a, b) => a.x! - b.x! || a.y! - b.y!);
    assert.deepEqual(starts.map(w => w.clueNumber), starts.map((_, i) => i + 1));
    await until(() => parts(widget).clues.shadowRoot.textContent.includes("Flies"), "the clues");
    assert.notInclude(parts(widget).clues.shadowRoot.textContent, "Meows");
  });

  it("focusing a cell keeps the grid and re-renders neither the widget nor the clue box", async function () {
    const widget = await open("Crossword-Animals");
    await until(() => wordsOf(widget).length === 11, "words");
    await wait(300);
    const { grid, clues } = parts(widget);
    let renders = 0;
    for (const element of [widget, clues]) { const render = element.render.bind(element); element.render = () => { renders++; return render(); }; }
    const before = grid.gridEl;
    (grid.gridEl.querySelector('[contenteditable="true"]') as HTMLElement).focus();
    await wait(200);
    assert.strictEqual(grid.gridEl, before);
    assert.strictEqual(renders, 0);
  });
});

describe("<webwriter-word-puzzle> words without places", function () {
  this.timeout(15000);
  afterEach(cleanup);

  type Entry = { word: string; clueText?: string | null; x?: number | null; y?: number | null; across?: boolean | null; clueNumber?: number | null };
  const animals: Entry[] = [
    { word: "Cat", clueText: "Says meow" },
    { word: "Tiger", clueText: "Striped big cat" },
    { word: "Goat", clueText: "Farm animal with horns" },
    { word: "Eagle", clueText: "Bird with sharp eyes" },
  ];
  const saved = (widget: HTMLElement) => JSON.parse(block(widget)!.textContent!) as { wordsClues: Entry[]; [key: string]: unknown };
  const isPlaced = (entry: Entry) => entry.x != null && entry.y != null;

  /**
   * Checks a layout of words with ASCII letters: every placed word has a whole place, a direction and a number, a
   * cell that two words share gets the same letter from both, the words connect through such crossings, and the grid
   * shows them.
   */
  function assertValidLayout(entries: Entry[], grid?: any) {
    const placed = entries.filter(isPlaced);
    assert.isNotEmpty(placed, "no word is placed");
    const cells = new Map<string, { letter: string; words: number }>();
    for (const { word, x, y, across, clueNumber } of placed) {
      assert.isTrue(Number.isInteger(x) && x! >= 0 && Number.isInteger(y) && y! >= 0, `${word} has no whole place`);
      assert.isBoolean(across, `${word} has no direction`);
      assert.isTrue(Number.isInteger(clueNumber) && clueNumber! >= 1, `${word} has no number`);
      [...word.toUpperCase()].forEach((letter, i) => {
        const key = across ? `${x},${y! + i}` : `${x! + i},${y}`;
        const cell = cells.get(key);
        if (cell) {
          assert.equal(letter, cell.letter, `${word} clashes in cell ${key}`);
          cell.words++;
        }
        else cells.set(key, { letter, words: 1 });
      });
    }
    assert.isAtLeast([...cells.values()].filter(cell => cell.words > 1).length, placed.length - 1, "the words do not connect through crossings");
    if (grid) for (const [key, { letter }] of cells) {
      const [row, col] = key.split(",").map(Number);
      assert.equal(grid.grid[row]?.[col]?.answer, letter, `the grid does not show ${letter} in cell ${key}`);
    }
  }

  it("tells a list without places and clashing places from a layout to keep", function () {
    assert.isTrue(needsLayout(animals), "words without places");
    assert.isFalse(needsLayout([]), "no words");
    assert.isFalse(needsLayout(positionedAnimals.data.wordsClues), "the former snippet layout");
    const cat = { word: "Cat", x: 0, y: 0, across: true, clueNumber: 1 };
    assert.isFalse(needsLayout([cat, { word: "Car", x: 0, y: 0, across: false, clueNumber: 1 }]), "a crossing at a shared letter");
    assert.isFalse(needsLayout([{ word: "Dog" }, { ...cat, x: 2, y: 3 }]), "a word without a place next to a placed one");
    assert.isTrue(needsLayout([cat, { word: "Tiger", x: 0, y: 0, across: false, clueNumber: 1 }]), "C and T in one cell");
    assert.isTrue(needsLayout([{ ...cat, x: -1 }]), "a negative coordinate");
    assert.isTrue(needsLayout([{ ...cat, y: 1.5 }]), "a coordinate between cells");
    const greek = [{ word: "πρόβατο", x: 0, y: 5, across: false }, { word: "αρκούδα", x: 2, y: 2, across: true }];
    assert.isFalse(needsLayout(greek, "el"), "Greek letters that the grid shows alike");
    assert.isTrue(needsLayout([greek[0], { ...greek[1], y: 3 }], "el"), "Greek letters that differ");
  });

  it("lays out words and clues in read mode without writing the block", async function () {
    const { widget } = await mount(crosswordWith({ wordsClues: animals }));
    const text = block(widget)!.textContent;
    const { grid, clues } = parts(widget);
    await until(() => grid._wordsClues?.length === 4 && grid._wordsClues.every(isPlaced), "every word placed");
    await until(() => grid.gridEl?.querySelector('.cell[answer="true"]'), "the cells of the words");
    assertValidLayout(grid._wordsClues, grid);
    assert.deepEqual(grid._wordsClues.map((entry: Entry) => [entry.word, entry.clueText]), animals.map(entry => [entry.word, entry.clueText]), "the words or their order changed");
    for (const { clueText } of animals) await until(() => clues.shadowRoot.textContent.includes(clueText), `the clue "${clueText}"`);
    await wait(200);
    assert.equal(block(widget)!.textContent, text, "read mode wrote the layout into the block");
  });

  it("in edit mode writes the layout into the same block, keeping its other keys", async function () {
    document.designMode = "on";
    const { widget } = await mount(crosswordWith({ wordsClues: animals, other: { keep: true } }, ' contenteditable=""'));
    const before = block(widget);
    await until(() => saved(widget).wordsClues.some(isPlaced), "the layout in the block");
    const data = saved(widget);
    assert.strictEqual(block(widget), before, "the block was replaced");
    assert.deepEqual(data.other, { keep: true }, "a key the widget does not know was lost");
    assert.lengthOf(data.wordsClues.filter(isPlaced), 4, "a word was left without a place");
    assertValidLayout(data.wordsClues, parts(widget).grid);
    assert.isFalse(needsLayout(data.wordsClues), "the saved layout would be laid out again");
    assert.deepEqual(parts(widget).grid._wordsClues, data.wordsClues, "readers would see another grid than the author");
  });

  it("writes the layout it shows once the widget enters edit mode", async function () {
    const { widget } = await mount(snippet("Crossword-Animals"));
    const { grid } = parts(widget);
    await until(() => grid._wordsClues?.some(isPlaced), "a layout");
    const shown = grid._wordsClues;
    assertValidLayout(shown, grid);
    assert.isFalse(saved(widget).wordsClues.some(isPlaced), "read mode wrote the layout");
    edit(widget);
    await until(() => saved(widget).wordsClues.some(isPlaced), "the layout in the block");
    assert.deepEqual(saved(widget).wordsClues, shown, "the block holds another layout than the one shown");
    assert.strictEqual(grid._wordsClues, shown, "the grid was laid out again");
  });

  it("shows the same layout again without a write when undo brings back the words without places", async function () {
    document.designMode = "on";
    const { widget } = await mount(crosswordWith({ wordsClues: animals }, ' contenteditable=""'));
    await until(() => saved(widget).wordsClues.some(isPlaced), "the layout in the block");
    const layout = saved(widget).wordsClues;
    const original = JSON.stringify({ wordsClues: animals });
    block(widget)!.textContent = original;
    await wait(300);
    assert.equal(block(widget)!.textContent, original, "the layout was written again, so undo could not get past it");
    assert.deepEqual(parts(widget).grid._wordsClues, layout, "the grid changed");
  });

  it("keeps given places as they are, in edit mode too", async function () {
    document.designMode = "on";
    const { widget } = await mount(crosswordWith(positionedAnimals.data, ' contenteditable=""'));
    const text = block(widget)!.textContent;
    const { grid } = parts(widget);
    await until(() => grid.gridEl?.querySelector('[grid-row="0"][grid-col="3"][answer="true"]'), "the first letter of Tiger");
    assert.deepEqual(grid._wordsClues, positionedAnimals.data.wordsClues);
    for (const col of [1, 2, 3]) assert.equal(grid.grid[0][col].answer, "CAT"[col - 1], "Cat is not where its place puts it");
    await wait(200);
    assert.equal(block(widget)!.textContent, text, "the block was rewritten");
  });

  it("lays out places whose letters clash again", async function () {
    document.designMode = "on";
    const clashing = [
      { word: "Cat", clueText: "Says meow", x: 0, y: 0, across: true, clueNumber: 1 },
      { word: "Tiger", clueText: "Striped big cat", x: 0, y: 0, across: false, clueNumber: 1 },
    ];
    const { widget } = await mount(crosswordWith({ wordsClues: clashing }, ' contenteditable=""'));
    await until(() => !needsLayout(saved(widget).wordsClues), "a layout without clashes in the block");
    const data = saved(widget).wordsClues;
    assert.lengthOf(data.filter(isPlaced), 2, "Cat and Tiger share a T and must both be placed");
    assertValidLayout(data, parts(widget).grid);
  });
});

mocha.run();
