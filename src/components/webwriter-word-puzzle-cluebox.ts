/**
 * Component for cluebox, for users.
 * 
 * @packageDocumentation
 * @module crossword
 * @mergeModuleWith webwriter-word-puzzles
 */
import { html, HTMLTemplateResult, LitElement, PropertyValues } from 'lit';
import { property, query } from 'lit/decorators.js';
import type { CwContext, WebwriterWordPuzzle } from '../widgets/webwriter-word-puzzle';
import { WordClue, clueOrder } from '../model/crossword-gen';
import { cluebox_styles } from './word-puzzle.styles'

import {widgetMsg} from "@webwriter/lit/localize";

// Shoelace
import "@webwriter/lit/shoelace.css";


/**
 * Crossword element for word puzzle widget. Includes grid and clue panel elements.
 * @returns { void } Nothing, but renders the DOM element for the crossword puzzle
 */
export class WebwriterWordPuzzleCluebox extends LitElement {
    // All methods have the same names as in crosswords-js

    static styles = cluebox_styles

    /** The widget that owns this element. Set by the widget right after creation. */
    parentComponent!: WebwriterWordPuzzle

    private readonly msg = widgetMsg(this);

    /**
     * The panel elements of the find the words puzzle, containing the words.
     * 
     * See the constructor {@link WebwriterWordPuzzle.newClueBox | newClueBox()}
     */
    @query(".wordsbox")
    accessor wordsbox: HTMLTableElement | null

    /**
     * The panel elements of the crossword puzzle, containing the words and clues. (WIP)
     * 
     * These ones are intended for the crossword solver (i.e. student).
     * 
     * See the constructor {@link WebwriterWordPuzzle.newClueBox | newClueBox()}
     */
    @query(".clueboxAcross")
    accessor clueboxAcross: HTMLTableElement | null

    @query(".clueboxDown")
    accessor clueboxDown: HTMLTableElement | null

    /**
     * The list of words grouped with their clues, direction, and word number.
     */
    @property({type: Array, attribute: true, reflect: true})
    accessor _wordsClues: WordClue[] = [{word: "", across: true}]

    /**
     * Sets the "current" attribute in the cluebox to highlight the cell corresponding to the current context for crosswords
     * and highlights the words that were already found for the Find the words puzzles.
     * 
     * @param newContext 
     * @param oldContext 
     * @returns {boolean} always returns false to prevent re-rendering the whole cluebox component.
     */
    highlightContext(context: CwContext): void {
        // A crossword marks only the current clue. Find the words keeps the found words marked until the answers
        // are cleared, which sends no context.
        if(this.parentComponent.type == "crossword" || context.across == null || context.clue == null) {
            this.clearHighlights();
        }

        if (context.across != null && context.clue != null) {
            // Highlight current context for crosswords
            if(this.parentComponent.type == "crossword") {
                const targetTable = context.across ? this.clueboxAcross : this.clueboxDown;
                if (targetTable) {
                    const newCell = targetTable.querySelector(`td[clue="${context.clue}"]`);
                    if (newCell) {
                        newCell.setAttribute("current", "");
                    }
                }
            // Highlight correctly found word for Find the words puzzles; a word listed twice is marked twice
            }else {
                this.wordsbox?.querySelectorAll(`td[clue="${context.clue}"][${context.across ? "across" : "down"}]`)
                    .forEach(cell => cell.setAttribute("current", ""));
            }
        }
    }

    private clearHighlights() {
        this.renderRoot?.querySelectorAll('td[current]').forEach(cell => cell.removeAttribute("current"));
    }

    protected updated(changed: PropertyValues<this>) {
        // The marks belong to the rows of the previous words; the rows are reused for the new ones.
        if(changed.has("_wordsClues")) this.clearHighlights();
    }
    
    
    
    
    
    render() {

        const clueboxTemplateCellsAcross = []
        const clueboxTemplateCellsDown = []

        const clueboxFindTheWords = []

        const noClue = this.msg("No clue provided for this word", {id: "no-puzzle-clue"})
        const noWords = this.msg("No words", {id: "no-puzzle-words"})
        if(this._wordsClues != null) {
            // Only the words on the grid are listed. Find the words keeps the authored order, which gives no hint of
            // the direction; crossword clues are listed by number.
            for(let wordClue of this._wordsClues) {
                if(wordClue.x == null || wordClue.y == null) continue
                if(wordClue.across) {
                    clueboxFindTheWords.push(html`<tr><td clue="${wordClue.clueNumber}" across>${wordClue.word}</td></tr>`)
                }
                else {
                    clueboxFindTheWords.push(html`<tr><td clue="${wordClue.clueNumber}" down>${wordClue.word}</td></tr>`)
                }
            }
            for(let wordClue of clueOrder(this._wordsClues)) {
                if(wordClue.across) {
                    clueboxTemplateCellsAcross.push(html`<tr><td clue="${wordClue.clueNumber}" across>${clueboxCellContents(wordClue)}</td></tr>`)
                }
                else {
                    clueboxTemplateCellsDown.push(html`<tr><td clue="${wordClue.clueNumber}" down>${clueboxCellContents(wordClue)}</td></tr>`)
                }
            }
        }

        if(clueboxTemplateCellsAcross.length == 0) {
            clueboxTemplateCellsAcross.push(html`<tr><td style="text-align: center">${noWords}</td></tr>`)
        }
        if(clueboxTemplateCellsDown.length == 0) {
            clueboxTemplateCellsDown.push(html`<tr><td style="text-align: center">${noWords}</td></tr>`)
        }


        /**
         * The contents of a single cell element
         * @param {WordClue} wordClue 
         * @returns {HTMLTemplateResult}
         */
        function clueboxCellContents(wordClue: WordClue): HTMLTemplateResult {
            if(wordClue != null) {
                return html`
                        <b>${wordClue.clueNumber != null ? 
                        "[" + wordClue.clueNumber + "]" : ""}</b> 
                        ${wordClue.clueText || html`<i>${noClue}</i>`}
                    ` 
            }
            else {
                return html``
            }
        }

        return html`
            <div class="tables-wrapper">
                ${this.parentComponent.type == "find-the-words" ? html`
                <table class="cluebox wordsbox" aria-label=${this.msg("Words")}>
                    <colgroup>
                        <col>
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">${this.msg("Words")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${clueboxFindTheWords}
                    </tbody>
                </table>`
                :
                html`
                <table class="cluebox clueboxAcross" aria-label=${this.msg("Across")}>
                    <colgroup>
                        <col>
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">${this.msg("Across")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${clueboxTemplateCellsAcross}
                    </tbody>
                </table>
                <table class="cluebox clueboxDown" aria-label=${this.msg("Down")}>
                    <colgroup>
                        <col>
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">${this.msg("Down")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${clueboxTemplateCellsDown}
                    </tbody>
                </table>`
                }
            </div>
            `
    }
}
