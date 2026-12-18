/**
 * Main WebWriter Word Puzzles Widget.
 * 
 * @packageDocumentation
 * @module crossword
 */
import { checkFileSize } from '@webwriter/widget/messages/shared';
import { html, PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import { WebwriterWordPuzzleGrid } from '../components/webwriter-word-puzzle-grid';
import { WordClue, defaultCell, generateCrossword } from '../model/crossword-gen';
import { WebwriterWordPuzzleCluebox } from '../components/webwriter-word-puzzle-cluebox';
import { WebwriterWordPuzzleClueboxInput } from '../components/webwriter-word-puzzle-cluebox-input';
import { WordListError, layoutWords, needsLayout, parsePuzzleJson, parseWordCsv, parseWordRows, parseWordText, puzzleJson, wordCsv, wordText, type ParsedPuzzle } from '../model/word-list';

import { crossword_styles } from '../components/word-puzzle.styles'
import pencil_square from '@tabler/icons/outline/pencil.svg';
import check_circle from '@tabler/icons/outline/circle-check.svg';

import { type MsgFn } from "@lit/localize";
import { sourceLocale, targetLocales } from "../../localization/generated/locale-codes";

// Shoelace
import "@webwriter/lit/shoelace.css";

// Buttons
import SlButton from "@shoelace-style/shoelace/dist/components/button/button.component.js";
import SlIcon from "@shoelace-style/shoelace/dist/components/icon/icon.component.js";
import { LitElementWw, computed, signal } from '@webwriter/lit';
import { jsonData } from '@webwriter/lit/data';
import { localizer } from '@webwriter/lit/localize';
import { Permissions } from '@webwriter/lit/permissions';


declare global {interface HTMLElementTagNameMap {
        "webwriter-word-puzzle": WebwriterWordPuzzle;
    }
}

function stopCtrlPropagation(event: KeyboardEvent): void {
    if (event.ctrlKey) {
        event.stopPropagation()
    }
}

/**
 * Data type for the crossword context.
 * 
 * ```typescript
 * {
 *   across: boolean | null,
 *   clue: number | null
 * }
 * ```
 */
export interface CwContext {
    across: boolean | null,
    clue: number | null
}

/**
 * A crossword or a find-the-words puzzle (a word search). Use a crossword to practise vocabulary or definitions with
 * clues, and find-the-words for words that readers should spot (see `type`). The content is the data block: the words,
 * their clues and, optionally, the place of each word on the grid. Words and clues are enough: when no word has a
 * place, the widget lays the words out itself and, in edit mode, saves the places in the data block (see Laying out
 * the words). Authors edit the words in a drawer (Edit words) and can let Generate puzzle place them again; readers do
 * not see these controls.
 *
 * @summary Crossword and find-the-words puzzles with a word and clue editor.
 * @data {schemas/puzzle.schema.json} - The words, their clues and, optionally, their places on the grid.
 * @part puzzle - The frame around the grid and the clues.
 * @part grid - The element that holds the grid.
 * @part cell - One cell of the grid.
 * @part clues - The element that holds the clue tables.
 * @cssprop --ww-text-color - Text color of the grid and the clues.
 * @cssprop --ww-font-family - Font of the grid, the clues and the buttons.
 * @cssprop --ww-theme-accent-1 - Focus outline and the tint of the focused cell, the current clue and a started word.
 */
@customElement("webwriter-word-puzzle")
export class WebwriterWordPuzzle extends LitElementWw {
    static dataType = "application/json";

    static conversions = {
        dl: { from: "loadDl", to: "toDl" },
        ul: { from: "loadList" },
        ol: { from: "loadList" },
    };

    static styles = crossword_styles

    static scopedElements = {
        "sl-button": SlButton,
        "sl-icon": SlIcon,
        "webwriter-word-puzzle-grid": WebwriterWordPuzzleGrid,
        "webwriter-word-puzzle-cluebox": WebwriterWordPuzzleCluebox,
        "webwriter-word-puzzle-cluebox-input": WebwriterWordPuzzleClueboxInput
    }

    get options() {
        return {
            importCsv: { type: "file" as const, accept: ".csv", label: { _: "Import CSV", de: "CSV importieren" } },
            importText: { type: "file" as const, accept: ".txt", label: { _: "Import text", de: "Text importieren" } },
            importJson: { type: "file" as const, accept: ".json", label: { _: "Import JSON", de: "JSON importieren" } },
            exportCsv: { type: "button" as const, label: { _: "Export CSV", de: "CSV exportieren" } },
            exportText: { type: "button" as const, label: { _: "Export text", de: "Text exportieren" } },
            exportJson: { type: "button" as const, label: { _: "Export JSON", de: "JSON exportieren" } },
            puzzle: {
                label: this.msg("Puzzle"),
                open: true,
                controls: {
                    type: {
                        type: "select" as const,
                        label: this.msg("Puzzle Type"),
                        options: [
                            { value: "crossword", label: this.msg("Crossword") },
                            { value: "find-the-words", label: this.msg("Find the words") },
                        ],
                    },
                    editWords: { type: "button" as const, label: this.msg("Edit words"), icon: "Edit", intent: "default" as const },
                    checkAnswers: { type: "button" as const, label: this.msg("Check answers"), icon: "Check", intent: "default" as const },
                    generatePuzzle: { type: "button" as const, label: this.msg("Generate puzzle"), confirm: this.msg("Place the words on a new grid? The current layout is replaced."), intent: "danger" as const },
                    clearAnswers: { type: "button" as const, label: this.msg("Clear answers"), confirm: this.msg("Clear all letters and found words?"), intent: "danger" as const },
                },
            },
        }
    }

    // drawer: the editor reads the labels again after a language change.
    localize = localizer(this, { sourceLocale, targetLocales, load: (locale) => import(`../../localization/generated/${locale}.ts`), drawer: true });
    readonly msg = this.localize.msg;
    readonly #permissions = new Permissions(this);
    readonly #data = jsonData<{ wordsClues: WordClue[] }>(this, {
        defaults: { wordsClues: [] },
        validate: ({ wordsClues }) => Array.isArray(wordsClues),
        changed: ({ wordsClues }) => this.adoptWordsClues(wordsClues),
    });

    /**
     * The layout the widget made for a block whose words have no places or clashing ones: the words and clues it was
     * made from, as text, the placed words, and whether they were written to the block.
     */
    #layout: { words: string; wordsClues: WordClue[]; saved: boolean } | null = null;

    readonly #progress = signal(0);

    readonly signals = {
        /** The share of the puzzle the reader has solved, from 0 to 1: letters that match the answers in a crossword, words found in find-the-words. Not saved: it starts at 0 on every load. */
        progress: { signal: computed(() => this.#progress.get()), shape: "number", label: "Progress" },
        /** True once `progress` reaches 1: every letter is right, or every word is found. */
        solved: { signal: computed(() => this.#progress.get() >= 1), shape: "boolean", label: "Solved" },
    }

    /**
     * `crossword` (default): numbered empty cells and the clues under Across and Down; readers type the answers and check them.
     * `find-the-words`: the words hidden among random filler letters and listed without clues; readers drag from the first to the last letter of each.
     */
    @property({ type: String, attribute: true, reflect: true })
    accessor type: 'crossword' | 'find-the-words' = 'crossword';

    /**
     * The words of the data block as the grid and the clue lists show them.
     * @internal
     */
    @state()
    accessor _wordsClues: WordClue[] = []

    /**
     * Current crossword context; across and clue number. Not reactive: the grid and the clue box
     * take it through `set-context` and update themselves.
     * @internal
     */
    _cwContext: CwContext = { across: null, clue: null }

    /** The grid element of the puzzle. */
    private gridW: WebwriterWordPuzzleGrid

    /** The input table for words and clues (author only). */
    private clueInpW: WebwriterWordPuzzleClueboxInput

    /** The panel element of the crossword puzzle, containing the words and clues. */
    private clueW: WebwriterWordPuzzleCluebox

    /**
     * @constructor
     * Constructor for the crossword puzzle
     * 
     * Creates the grid, clue box and clue input elements in the widget's registry.
     */
    constructor() {
        super()
        this.gridW = this.createChild<WebwriterWordPuzzleGrid>("webwriter-word-puzzle-grid")
        this.clueW = this.createChild<WebwriterWordPuzzleCluebox>("webwriter-word-puzzle-cluebox")
        this.clueInpW = this.createChild<WebwriterWordPuzzleClueboxInput>("webwriter-word-puzzle-cluebox-input")
        this.gridW.setAttribute("part", "grid")
        this.gridW.setAttribute("exportparts", "cell")
        this.clueW.setAttribute("part", "clues")
        this.gridW.grid = Array.from({ length: 8 }, () => Array(8).fill(defaultCell()))
        this.gridW.newCrosswordGridDOM(this.ownerDocument)

        this.setWordsCluesChildren(this._wordsClues, false)

        this.addEventListener("keydown", stopCtrlPropagation )
        this.clueInpW.addEventListener("generateCw", event => {
            if (this.#permissions.editing) this.#placeWords((event as CustomEvent<WordClue[]>).detail)
        })
        this.addEventListener("set-context", (e) => this.setContextHandler(e as CustomEvent<CwContext>))
        this.addEventListener("set-progress", (e) => this.#progress.set((e as CustomEvent<number>).detail))
    }

    private createChild<T extends HTMLElement & { parentComponent: WebwriterWordPuzzle }>(tag: string): T {
        const child = document.createElement(tag, { customElementRegistry: this.registry }) as T
        child.parentComponent = this
        return child
    }

    protected updated(changedProperties: PropertyValues): void {
        // A widget that loaded in read mode saves its layout once it is in edit mode.
        this.#saveLayout();
        if (!changedProperties.has("type")) return;
        this.gridW.requestUpdate();
        this.clueW.requestUpdate();
        this.clueInpW.requestUpdate();
    }

    /** Moves focus into the grid, to the first cell that takes keyboard input. */
    focus(options?: FocusOptions) { this.gridW.focusFirstCell(options); }

    /** Opens the drawer with the word and clue table (edit mode only). */
    editWords() { this.clueInpW.showDrawer(); }
    /**
     * Crossword: marks right letters green for five seconds and wrong letters red until they change.
     * Find-the-words: marks the cells of every word, so it reveals the answers.
     */
    checkAnswers() { this.gridW.checkAnswers(this.gridW.grid, this.gridW.gridEl); }

    /** Places the words of the list on a new grid again. Does nothing without words. */
    generatePuzzle() {
        const words = this.#data.get().wordsClues;
        if (words.length) this.#placeWords(words.map(({ word, clueText }) => ({ word, clueText })));
    }

    /** Empties the letters the reader entered, or the words the reader found. */
    clearAnswers() { this.gridW.clearAnswers(); }

    #placeWords(words: WordClue[]) {
        const placed = words.length ? generateCrossword(words, this.gridW.locale).wordsAndClues : [];
        this.setWordsCluesChildren(placed, true);
    }

    /**
     * Takes a parsed word list as the content of the puzzle. Words that come with a layout keep it, unless its letters
     * clash; for all others the puzzle is generated.
     */
    protected applyPuzzle({ type, wordsClues, placed }: ParsedPuzzle) {
        if (type) this.type = type;
        if (placed && !needsLayout(wordsClues, this.gridW.locale)) {
            this.setWordsCluesChildren(wordsClues, true);
        }
        else this.#placeWords(this.#unplaced(wordsClues));
    }

    /** The words and clues of the entries that a layout can place, without their places. */
    #unplaced(wordsClues: WordClue[]): WordClue[] {
        return layoutWords(wordsClues, this.gridW.locale).map(({ word, clueText }) => ({ word, clueText }));
    }

    /**
     * Shows the words of a block that comes from outside: on load, after an edit by the AI or another author, and
     * after undo. Words that come with valid places keep them. When no word has a place, or two words put different
     * letters in one cell, the widget lays the words out with Generate puzzle's generator and, in edit mode, writes
     * the places into the block, so that the document keeps the layout and every reader sees the same grid.
     */
    protected adoptWordsClues(wordsClues: WordClue[]) {
        if (!needsLayout(wordsClues, this.gridW.locale)) {
            this.setWordsCluesChildren(wordsClues);
            return;
        }
        const unplaced = this.#unplaced(wordsClues);
        const words = JSON.stringify(unplaced.map(({ word, clueText }) => [word, clueText ?? null]));
        // Undo can bring back the block the layout was made from; it then shows that layout again without a write,
        // so that the next undo step is not blocked by a new layout.
        if (this.#layout?.words !== words) {
            this.#layout = { words, wordsClues: generateCrossword(unplaced, this.gridW.locale).wordsAndClues, saved: false };
        }
        this.setWordsCluesChildren(this.#layout.wordsClues);
        this.#saveLayout();
    }

    /**
     * Writes the layout the widget made into the block, once, in edit mode, while the widget still shows it. A block
     * the widget could not read in the meantime is left alone.
     */
    #saveLayout() {
        const layout = this.#layout;
        if (!layout || layout.saved || !this.#permissions.editing || this.#data.invalid || this._wordsClues !== layout.wordsClues) return;
        layout.saved = true;
        this.setWordsCluesChildren(layout.wordsClues, true);
    }

    /** Parses a file when the import runs and returns the function that applies it. */
    async #prepare(file: File, parse: (text: string) => ParsedPuzzle) {
        await checkFileSize(this, file);
        let parsed: ParsedPuzzle;
        try {
            parsed = parse(await file.text());
        }
        catch (error) {
            if (!(error instanceof WordListError)) throw error;
            switch (error.code) {
                case "empty": throw new Error(this.msg("The file contains no words."));
                case "json": throw new Error(this.msg("The file is not valid JSON."));
                case "shape": throw new Error(this.msg("The file does not describe a word puzzle."));
                case "layout": throw new Error(this.msg("The layout of the puzzle in the file is not valid."));
            }
        }
        return () => this.applyPuzzle(parsed);
    }

    /** Reads a `.csv` file (word and clue columns) and generates the puzzle from it. */
    importCsv([file]: File[]) { return this.#prepare(file, parseWordCsv); }
    /** Reads a `.txt` file (one word per line, a tab starts the clue) and generates the puzzle from it. */
    importText([file]: File[]) { return this.#prepare(file, parseWordText); }
    /** Reads a `.json` file in the shape of the data block, optionally with `type`; placed words keep their layout unless its letters clash. */
    importJson([file]: File[]) { return this.#prepare(file, parsePuzzleJson); }

    /** The words that are placed or not, the way the data block keeps them. */
    #words(): WordClue[] { return this.#data.get().wordsClues.filter(entry => entry.word); }

    /** The words as `word-puzzle.csv` with a `word,clue` header row. */
    exportCsv() { return new File([wordCsv(this.#words())], "word-puzzle.csv", { type: "text/csv" }); }
    /** The words as `word-puzzle.txt`, one per line, a tab before the clue. */
    exportText() { return new File([wordText(this.#words())], "word-puzzle.txt", { type: "text/plain" }); }
    /** The puzzle as `word-puzzle.json`: `{"type":…,"wordsClues":[…]}` with the layout. */
    exportJson() { return new File([puzzleJson(this.type, this.#words())], "word-puzzle.json", { type: "application/json" }); }

    /** A list of words (a `dt` with an optional `dd`). Declines a source without a word. */
    loadDl(fragment: DocumentFragment) {
        const rows: [string, string][] = [];
        for (const item of fragment.querySelectorAll("dl > dt, dl > dd, dl > div > dt, dl > div > dd")) {
            const text = item.textContent ?? "";
            if (item.localName === "dt") rows.push([text, ""]);
            else if (rows.length) rows[rows.length - 1][1] += ` ${text}`;
        }
        return this.loadRows(rows);
    }

    /** A list of words (one per `li`). */
    loadList(fragment: DocumentFragment) {
        const items = Array.from(fragment.querySelectorAll("ul > li, ol > li"), item => [item.textContent ?? "", ""] as [string, string]);
        return this.loadRows(items);
    }

    private loadRows(rows: [string, string][]) {
        let parsed: ParsedPuzzle;
        try {
            parsed = parseWordRows(rows);
        }
        catch {
            return false;
        }
        this.applyPuzzle(parsed);
        return true;
    }

    /** The words as a `dl`: each word in a `dt`, its clue in a `dd`. Null without words. */
    toDl() {
        const words = this.#words();
        if (!words.length) return null;
        const list = document.createElement("dl");
        for (const { word, clueText } of words) {
            const term = document.createElement("dt");
            term.textContent = word;
            list.append(term);
            if (clueText) {
                const definition = document.createElement("dd");
                definition.textContent = clueText;
                list.append(definition);
            }
        }
        return list;
    }

    protected setContextHandler(e: CustomEvent<CwContext>) {
        this._cwContext = e.detail
        this.gridW._cwContext = e.detail
        this.clueW.highlightContext(e.detail)
    }

    protected setWordsCluesChildren(wordsClues: WordClue[], persist = false) {
        this._wordsClues = wordsClues
        // A block the widget could not read is replaced, as it always was.
        if (persist) this.#data.set({ wordsClues }, { force: this.#data.invalid });
        this.gridW._wordsClues = wordsClues
        this.clueW._wordsClues = wordsClues
        this.clueInpW._wordsClues = wordsClues
        this.clueInpW.reloadUnplacedMarkers(wordsClues);
    }

    render() {
        this.setWordsCluesChildren(this._wordsClues, false)
        return (html`
            <div class="wrapper" part="puzzle">
                <div class="cw-grid-wrapper">
                    ${this.gridW}
                    <div class="button-div">
                        <sl-button id="edit-words" data-ww-can="edit" title="${this.msg("Edit words")}" class="crossword-button" variant="default" @click=${() => this.clueInpW.showDrawer()}>
                            <sl-icon slot="prefix" src=${pencil_square}></sl-icon>
                            <div class="button-content">
                                ${this.msg("Edit words")}
                            </div>
                        </sl-button>
                        ${this.type == "crossword" || this.#permissions.editing ? html`<sl-button id="answer-check" variant="success" title=${this.type == "crossword" ? this.msg("Check answers") : this.msg("Show answers")} class="crossword-button" variant="default" @click=${() => this.gridW.checkAnswers(this.gridW.grid, this.gridW.gridEl)}>
                            <sl-icon slot="prefix" src=${check_circle}></sl-icon>
                            <div class="button-content">
                                ${this.type == "crossword" ? this.msg("Check answers") : this.msg("Show answers")}
                            </div>
                        </sl-button>` : html``}
                    </div>
                </div>

                <div class="cw-cluebox-wrapper">
                    ${this.clueInpW}${this.clueW}
                </div>
            </div>
            `)
    }
}
