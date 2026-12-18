/**
 * Component for cluebox input, author only.
 * 
 * @packageDocumentation
 * @module crossword
 * @mergeModuleWith webwriter-word-puzzles
 */
import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { property, query } from 'lit/decorators.js';
import type { WebwriterWordPuzzle } from '../widgets/webwriter-word-puzzle';
import { WordClue } from '../model/crossword-gen';
import { cluebox_styles } from './word-puzzle.styles'

// Shoelace
import "@webwriter/lit/shoelace.css";
import SlButton from "@shoelace-style/shoelace/dist/components/button/button.component.js";
import SlDrawer from "@shoelace-style/shoelace/dist/components/drawer/drawer.component.js";
import SlIcon from "@shoelace-style/shoelace/dist/components/icon/icon.component.js";

// Icons
import plus from '@tabler/icons/outline/plus.svg';
import minus from '@tabler/icons/outline/minus.svg';
import magic_wand from '@tabler/icons/outline/wand.svg';

import { LitElementWw } from "@webwriter/lit";
import {widgetMsg} from "@webwriter/lit/localize";
import {widgetPermissions} from "@webwriter/lit/permissions";


/**
 * Crossword element for word puzzle widget. Includes grid and clue panel elements.
 * @returns { void } Nothing, but renders the DOM element for the crossword puzzle
 */
export class WebwriterWordPuzzleClueboxInput extends LitElementWw {
    // All methods have the same names as in crosswords-js

    static styles = cluebox_styles

    static scopedElements = {
        "sl-button": SlButton,
        "sl-icon": SlIcon,
        "sl-drawer": SlDrawer,
    }

    /** The widget that owns this element. Set by the widget right after creation. */
    parentComponent!: WebwriterWordPuzzle

    private readonly msg = widgetMsg(this);

    readonly #permissions = widgetPermissions(this);

    /**
     * The input element for the words and clues of the crossword puzzle. 
     * 
     * It's intended exclusively for use by crossword creators (i.e. teachers).
     * 
     * See the constructor {@link WebwriterWordPuzzle.newClueBox | newClueBox()}
     */
    @query(".clueboxInput")
    accessor clueboxInput: HTMLTableElement

    /**
     * The list of words grouped with their clues, direction, and word number.
     */
    @property({type: Array, attribute: false})
    accessor _wordsClues: WordClue[] = [{word: "", across: true}]

    /**
     * drawer
     */
    @query("sl-drawer")
    accessor drawer: SlDrawer

    /** Submit the list once. Only the final layout belongs in the document. */
    private async triggerCwGeneration() {
        const active = this.shadowRoot?.activeElement?.closest("td")
        const index = active?.closest("tr")?.sectionRowIndex
        const words = this.readRows().filter(entry => entry.word)
        this.dispatchEvent(new CustomEvent("generateCw", { detail: words }))
        await this.updateComplete
        if (index != null && active && !active.isConnected && this.drawer?.open) {
            const rows = this.clueboxInput.tBodies[0].rows
            rows[Math.min(index, rows.length - 1)]?.cells[active.cellIndex]?.focus()
        }
    }

    /** New and removed rows are local until the author generates the puzzle. */
    private draft?: { source: WordClue[]; rows: WordClue[] }

    private readRows(): WordClue[] {
        return Array.from(this.clueboxInput.tBodies[0].rows, row => ({
            word: row.querySelector(".word")?.textContent?.trim() ?? "",
            clueText: row.querySelector(".clue")?.textContent?.trim() || null,
        }))
    }

    showDrawer() {
        this.drawer.show()
    }

    hideDrawer() {
        this.drawer.hide()
    }

    private restoreFocus() {
        // Shoelace first restores document.activeElement, which is the outer widget.
        const doc = this.ownerDocument
        doc.defaultView?.setTimeout(() => {
            if (!this.isConnected || this.drawer?.open !== false || this.ownerDocument !== doc) return
            if (doc.activeElement === doc.body || doc.activeElement === this.parentComponent) {
                this.parentComponent.shadowRoot?.getElementById("edit-words")?.focus({ preventScroll: true })
            }
        }, 0)
    }

    private drawerKeyHandler(event: KeyboardEvent) {
        if (event.defaultPrevented || event.isComposing) return
        if (event.key === "Escape") {
            event.preventDefault()
            event.stopPropagation()
            this.hideDrawer()
        } else if (event.ctrlKey && event.key === "Enter") {
            event.preventDefault()
            event.stopPropagation()
            this.triggerCwGeneration()
        } else if (event.key === "Tab" && this.ownerDocument.designMode === "on"
            && !event.altKey && !event.ctrlKey && !event.metaKey) {
            // In a designMode document Chrome leaves Tab on the focused control.
            const controls = Array.from(this.drawer.querySelectorAll<HTMLElement>("[contenteditable], sl-button"))
            const current = controls.indexOf(event.target as HTMLElement)
            const next = controls[current + (event.shiftKey ? -1 : 1)]
            event.preventDefault()
            event.stopPropagation()
            if (next) next.focus()
            else this.hideDrawer()
        }
    }

    private async changeRows(rows: WordClue[], focus: number) {
        this.draft = { source: this._wordsClues, rows }
        this.requestUpdate()
        await this.updateComplete
        this.clueboxInput?.tBodies[0].rows[focus]?.cells[0].focus()
    }

    private deleteRow(index: number) {
        const rows = this.readRows()
        if (rows.length > 5) rows.splice(index, 1)
        else rows[index] = { word: "" }
        return this.changeRows(rows, Math.min(index, rows.length - 1))
    }

    addRow() {
        const rows = this.readRows()
        return this.changeRows([...rows, { word: "" }], rows.length)
    }

    renderClueboxInput() {
        const crossword = this.parentComponent.type === "crossword"
        const rows = this.draft?.source === this._wordsClues ? this.draft.rows : this._wordsClues
        const words = this.msg("Words")
        const clues = this.msg("Clues")
        const remove = this.msg("Delete row")
        return html`
            <table class="clueboxInput" aria-label=${this.msg("Edit words")}>
                <colgroup>
                    <col style=${crossword ? "width: 30%" : nothing}>
                    <col class="button-column">
                    ${crossword ? html`<col>` : nothing}
                </colgroup>
                <thead>
                    <tr>
                        <th scope="col">${words}</th>
                        <th scope="col" class="button-header-cell">
                            <sl-button title=${this.msg("Add rows")} size="small" class="plus-button" circle @click=${this.addRow}>
                                <sl-icon src=${plus} label=${this.msg("Add rows")}></sl-icon>
                            </sl-button>
                        </th>
                        ${crossword ? html`<th scope="col">${clues}</th>` : nothing}
                    </tr>
                </thead>
                ${keyed(rows, html`<tbody>
                    ${Array.from({ length: Math.max(rows.length, 5) }, (_, index) => html`
                        <tr>
                            <td contenteditable="plaintext-only" class="word" aria-label="${words} ${index + 1}">${rows[index]?.word ?? ""}</td>
                            <td class="button-cell">
                                <sl-button title="${remove} ${index + 1}" size="small" class="minus-button" circle @click=${() => this.deleteRow(index)}>
                                    <sl-icon src=${minus} label="${remove} ${index + 1}"></sl-icon>
                                </sl-button>
                            </td>
                            ${crossword ? html`<td contenteditable="plaintext-only" class="clue" aria-label="${clues} ${index + 1}">${rows[index]?.clueText ?? ""}</td>` : nothing}
                        </tr>
                    `)}
                </tbody>`)}
            </table>`
    }

    reloadUnplacedMarkers(wordsClues: WordClue[]) {
        const tbody = this.renderRoot?.querySelector('tbody');
        if (!tbody) return;

        const rows = Array.from(tbody.querySelectorAll('tr'));

        for (const row of rows) {
            const firstCell = row.querySelector('td');
            const cellText = firstCell?.textContent?.trim();
            if (wordsClues.find((wc) => wc.word == cellText && wc.x == null)) {
                row.classList.add('cell-word-not-placed');
            } else {
                row.classList.remove('cell-word-not-placed');
            }
        }
    }

    render() {
        /**
        * clueboxInput template
        */
        
        const sl_drawer = html`
                <sl-drawer @keydown=${this.drawerKeyHandler} @sl-after-hide=${this.restoreFocus} contained position="relative"
                    @sl-initial-focus=${(event: Event) => {
                        event.preventDefault()
                        this.clueboxInput.tBodies[0].rows[0].cells[0].focus()
                    }}>
                    <span slot="label" class="drawer-label">${this.msg("Edit words")}</span>
                    ${this.renderClueboxInput()}
                    <sl-button title="Ctrl+Enter" variant="success" @click=${this.triggerCwGeneration}>
                        <sl-icon slot="prefix" src=${magic_wand}></sl-icon>
                        ${this.msg("Generate puzzle")}
                    </sl-button>
                </sl-drawer>
`
                
        return html`${this.#permissions.editing ? sl_drawer : html``}`
    }
}
