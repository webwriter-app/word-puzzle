<!-- webwriter:metadata:start -->
# Word Puzzle (`@webwriter/word-puzzle@2.2.0`)
[License: MIT](LICENSE) · Version 2.2.0 · `npm install @webwriter/word-puzzle`

Create crossword and word-search puzzles, then solve them.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
## Laying out the words

The widget shows each word where its data block entry puts it (see the schema for `x`, `y`, `across` and `clueNumber`), so work out the layout for both types:

1. Start the top-most word in row 0 and the left-most word in column 0; empty rows or columns before them can only enlarge the grid. Keep it compact: cells shrink with the widget's width down to 18 px, then the grid scrolls.
2. Crossword: each further word crosses a placed word at a shared letter, in the other direction. To make letter j (from 0) of a new word the letter i of a placed word at (x, y), start the new down word at (x − j, y + i) when the placed word runs across, or the new across word at (x + i, y − j) when it runs down; if a start falls below 0, shift every word by the same amount. Words do not lie side by side or touch end to end: the cells before the first and after the last letter, and beside each letter except at crossings, stay empty.
3. Find-the-words: mix across and down words and spread their first letters over the grid; words stacked in rows from column 0 are found at a glance. A word need not cross another; words may also cross at a shared letter or lie side by side, but two words in the same direction do not start in the same cell. Write only the words: the widget fills every other cell with a random letter.
4. Before you finish, write out the cells (row, column, letter) of every word and check that a cell used by two words gets the same letter from both. In a crossword, also check that each such cell joins an across and a down word, that all words connect through these crossings, and that two used cells are neighbours only as consecutive letters of one word.

Give every word `x`, `y`, `across` and `clueNumber`: these steps lay out any list of up to about 15 words. Leave out `x` and `y` only when the author asks for it, or when a word they insist on crosses no other, and then tell the author to click Generate puzzle. A clue never contains its answer or part of it, such as "Sun" in the clue for SUNLIGHT. It places the words of the list on a new grid, each crossing one already placed (in find-the-words too), and replaces the whole layout. It searches for about 300 ms, so the layout can differ between runs; a word it cannot place stays in the list without a place, and the drawer marks it. Generate puzzle also drops a word that is listed twice, keeping its first clue.

## Reading and printing

In a crossword, readers type letters; arrow keys move, Space changes direction, Tab and Shift+Tab jump to the next and previous clue, and Escape leaves the grid. In find-the-words, arrow keys move between letters and Enter or Space marks the first and then the last letter of a word; pointer and touch drag a line over the letters. The grid scales with the widget's width (300 to 2100 px). The puzzle prints as paper: the grid and the clues, without buttons.

## Conversions

A `dl` (a word in each `dt`, its clue in the `dd`) and a `ul` or `ol` (a word in each `li`) become a puzzle, and the puzzle converts back to a `dl`. Files: `.csv` (word and clue columns, header optional, separated by comma, semicolon or tab), `.txt` (one word per line, a tab before the clue) and `.json` (the data block, optionally with `type`) import, and the same three export. CSV, text and lists hold only words and clues, so importing them generates the layout and keeps the puzzle type. A JSON import keeps its layout and generates one only when no word has a place. A word repeated in the source (ignoring case) is imported once.

## Limitations

- The find-the-words filler letters are drawn at random from the letters of the words and change on every load.
- Find-the-words has no answer check for readers; its progress counts the words found. The letters and found words of a reader are not saved.
- The clue lists' "No words" and "No clue provided for this word" are in English in every language.
<!-- webwriter:manual:end -->

<!-- webwriter:reference:start -->
## Usage
Each widget is a custom element with a script and a stylesheet. From a CDN:

```html
<link href="https://cdn.jsdelivr.net/npm/@webwriter/word-puzzle/dist/widgets/webwriter-word-puzzle.css" rel="stylesheet">
<script type="module" src="https://cdn.jsdelivr.net/npm/@webwriter/word-puzzle/dist/widgets/webwriter-word-puzzle.js"></script>
<webwriter-word-puzzle></webwriter-word-puzzle>
```

With a bundler, run `npm install @webwriter/word-puzzle` and import `@webwriter/word-puzzle/widgets/webwriter-word-puzzle.js`.

## `WebwriterWordPuzzle` (`<webwriter-word-puzzle>`)

A crossword or a find-the-words puzzle (a word search). Use a crossword to practise vocabulary or definitions with
clues, and find-the-words for words that readers should spot (see `type`). The content is the data block: the words,
their clues and the place of each word on the grid. The widget does not lay out words when it loads, so give every
word its place (see Laying out the words). Authors edit the words in a drawer (Edit words) and can let Generate
puzzle place them; readers do not see these controls.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `type` | `'crossword' \| 'find-the-words'` | `crossword` (default): numbered empty cells and the clues under Across and Down; readers type the answers and check them. `find-the-words`: the words hidden among random filler letters and listed without clues; readers drag from the first to the last letter of each. | `'crossword'` |

**Data block:** The words, their clues and their places on the grid.

<details>
<summary>JSON Schema</summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://cdn.jsdelivr.net/npm/@webwriter/word-puzzle@2/schemas/puzzle.schema.json",
  "title": "Word puzzle",
  "description": "The words of a <webwriter-word-puzzle> with their clues and their places on the grid, the same for both puzzle types (the widget's type attribute sets the type). The widget shows each word where x, y and across put it and places nothing itself when it loads. In both types, the grid is square and starts at row 0 and column 0; its side is the largest row or column index that a letter reaches, plus 2. Each cell holds one letter, so a cell that two words share must get the same letter from both. The data block holds only the words: find-the-words fills the other cells with random letters itself.",
  "type": "object",
  "properties": {
    "wordsClues": {
      "description": "The words. A crossword lists the clues under Across and Down, each sorted by clueNumber; find-the-words lists the words in this order. Words without x and y are kept but are neither in the grid nor in the lists. Missing means no words.",
      "type": "array",
      "items": {
        "$ref": "#/$defs/word"
      },
      "examples": [
        [
          {
            "word": "Cat",
            "clueText": "Says meow",
            "x": 0,
            "y": 0,
            "across": true,
            "clueNumber": 1
          },
          {
            "word": "Tiger",
            "clueText": "Striped big cat",
            "x": 0,
            "y": 2,
            "across": false,
            "clueNumber": 2
          },
          {
            "word": "Bee",
            "clueText": "Insect that makes honey",
            "x": 3,
            "y": 1,
            "across": true,
            "clueNumber": 3
          }
        ]
      ]
    }
  },
  "$defs": {
    "word": {
      "description": "A word with its clue and its place.",
      "type": "object",
      "required": [
        "word"
      ],
      "properties": {
        "word": {
          "description": "The answer, with at least one letter, shown as written in the find-the-words list. Only letters take cells, one per grapheme (é is one cell); spaces, hyphens, digits and punctuation are skipped, so \"ice cream\" takes 8 cells. Case is ignored: the grid shows capitals. List each word once; a repeated entry is listed twice.",
          "type": "string",
          "pattern": "\\p{L}"
        },
        "clueText": {
          "description": "The crossword clue as plain text. It contains neither the answer nor any word that is part of it, such as one half of a compound or of a two-word answer. Null or missing: the crossword shows \"No clue provided for this word\". Find-the-words shows no clues; give null.",
          "type": [
            "string",
            "null"
          ]
        },
        "x": {
          "description": "0-based row of the first letter (x counts down, not across). Give x and y together: without both, the word is not placed until an author runs Generate puzzle.",
          "type": [
            "integer",
            "null"
          ],
          "minimum": 0
        },
        "y": {
          "description": "0-based column of the first letter. Letter i (from 0) of an across word is in row x, column y + i; of a down word, in row x + i, column y.",
          "type": [
            "integer",
            "null"
          ],
          "minimum": 0
        },
        "across": {
          "description": "True: the word runs left to right along its row. False, null or missing: it runs top to bottom down its column. Words never run diagonally or backwards.",
          "type": [
            "boolean",
            "null"
          ]
        },
        "clueNumber": {
          "description": "The number in the word's first cell and before its clue. Number the start cells from 1 in reading order (row by row, left to right); an across and a down word that start in the same cell share the number. Find-the-words shows no numbers but marks a found word in its list by this number and its direction, so number every placed word the same way, whether it crosses another word or not.",
          "type": [
            "integer",
            "null"
          ],
          "minimum": 1
        }
      }
    }
  }
}
```

</details>

**Signals:**
- `progress` (number): The share of the puzzle the reader has solved, from 0 to 1: letters that match the answers in a crossword, words found in find-the-words. Not saved: it starts at 0 on every load.
- `solved` (boolean): True once `progress` reaches 1: every letter is right, or every word is found.

**CSS parts:**
- `puzzle`: The frame around the grid and the clues.
- `grid`: The element that holds the grid.
- `cell`: One cell of the grid.
- `clues`: The element that holds the clue tables.

**CSS properties:**
- `--ww-text-color`: Text color of the grid and the clues.
- `--ww-font-family`: Font of the grid, the clues and the buttons.
- `--ww-theme-accent-1`: Focus outline and the tint of the focused cell, the current clue and a started word.

**Methods:**
- `focus(options)`: Moves focus into the grid, to the first cell that takes keyboard input.
- `editWords()`: Opens the drawer with the word and clue table (edit mode only).
- `checkAnswers()`: Crossword: marks right letters green for five seconds and wrong letters red until they change. Find-the-words: marks the cells of every word, so it reveals the answers.
- `generatePuzzle()`: Places the words of the list on a new grid again. Does nothing without words.
- `clearAnswers()`: Empties the letters the reader entered, or the words the reader found.
- `importCsv(file)`: Reads a `.csv` file (word and clue columns) and generates the puzzle from it.
- `importText(file)`: Reads a `.txt` file (one word per line, a tab starts the clue) and generates the puzzle from it.
- `importJson(file)`: Reads a `.json` file in the shape of the data block, optionally with `type`; placed words keep their layout.
- `exportCsv()`: The words as `word-puzzle.csv` with a `word,clue` header row.
- `exportText()`: The words as `word-puzzle.txt`, one per line, a tab before the clue.
- `exportJson()`: The puzzle as `word-puzzle.json`: `{"type":…,"wordsClues":[…]}` with the layout.
- `loadDl(fragment)`: A list of words (a `dt` with an optional `dd`). Declines a source without a word.
- `loadList(fragment)`: A list of words (one per `li`).
- `toDl()`: The words as a `dl`: each word in a `dt`, its clue in a `dd`. Null without words.

**Editing config:** `label: Word Puzzle` · `importFormats: .csv, .txt, .json` · `exportFormats: text/csv, text/plain, application/json` · `defining: true` · `isolating: true`

## Examples
Markup from the package's snippets: the most complete example of each widget variant, and one from each snippet. `…` marks a data URL shortened to its media type. Copy the structure and attribute encoding, then replace the content.

<details>
<summary>Crossword-Animals: <code>&lt;webwriter-word-puzzle type="crossword"&gt;</code></summary>

```html
<webwriter-word-puzzle id="ww-b4e5603a-0ac7-4051-90bb-703b6ca8c566" type="crossword"><script type="application/json" slot="data">{"wordsClues":[{"word":"Shark","clueText":"Big fish with sharp teeth","x":4,"y":0,"across":true,"clueNumber":9},{"word":"Whale","clueText":"Huge animal that lives in the ocean","clueNumber":6,"x":3,"y":1,"across":false},{"word":"Tiger","clueText":"Striped big cat","clueNumber":2,"x":0,"y":3,"across":false},{"word":"Bear","clueText":"Big furry animal, can be brown or white","clueNumber":11,"x":7,"y":0,"across":true},{"word":"Cat","clueText":"Says “meow”","clueNumber":1,"x":0,"y":1,"across":true},{"word":"Goat","clueText":"Farm animal with horns, likes grass","clueNumber":5,"x":2,"y":3,"across":true},{"word":"Otter","clueText":"Playful, swims in rivers and eats fish","clueNumber":3,"x":0,"y":6,"across":false},{"word":"Eagle","clueText":"Sharp eyes, flies high in the sky","clueNumber":7,"x":3,"y":6,"across":true},{"word":"Giraffe","clueText":"Tall with long neck","clueNumber":8,"x":3,"y":8,"across":false},{"word":"Sheep","clueText":"Soft, white farm animal","clueNumber":4,"x":1,"y":10,"across":false},{"word":"Frog","clueText":"Small green jumper","clueNumber":10,"x":6,"y":3,"across":false}]}</script></webwriter-word-puzzle>
```

</details>

<details>
<summary>Find-The-Words-Fruits: <code>&lt;webwriter-word-puzzle type="find-the-words"&gt;</code></summary>

```html
<webwriter-word-puzzle id="ww-de32efb1-a825-44d3-a931-f2c8c30abc8b" type="find-the-words"><script type="application/json" slot="data">{"wordsClues":[{"word":"Apple","clueText":null,"x":10,"y":2,"across":true,"clueNumber":8},{"word":"Banana","clueText":null,"clueNumber":6,"x":9,"y":2,"across":false},{"word":"Grape","clueText":null,"clueNumber":4,"x":7,"y":4,"across":false},{"word":"Mango","clueText":null,"clueNumber":1,"x":0,"y":3,"across":false},{"word":"Pineapple","clueText":null,"clueNumber":2,"x":2,"y":6,"across":false},{"word":"Orange","clueText":null,"clueNumber":3,"x":4,"y":3,"across":true},{"word":"Pear","clueText":null,"clueNumber":9,"x":12,"y":0,"across":true},{"word":"Plum","clueText":null,"clueNumber":2,"x":2,"y":6,"across":true},{"word":"Lemon","clueText":null,"clueNumber":7,"x":9,"y":6,"across":true},{"word":"Tomato","clueText":null,"clueNumber":5,"x":7,"y":8,"across":false}]}</script></webwriter-word-puzzle>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: Crossword-Animals (`@webwriter/word-puzzle/snippets/Crossword-Animals.html`), Find-The-Words-Fruits (`@webwriter/word-puzzle/snippets/Find-The-Words-Fruits.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Signals are values a widget publishes; a widget with an id publishes them as `#id[signal]`, which another widget's effect attribute reads. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@1.16.0*
