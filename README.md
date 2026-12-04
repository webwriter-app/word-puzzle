<!-- webwriter:metadata:start -->
# Word Puzzle (`@webwriter/word-puzzle@2.3.0`)
[License: MIT](LICENSE) · Version 2.3.0 · `npm install @webwriter/word-puzzle`

Create crossword and word-search puzzles, then solve them.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
## Laying out the words

A crossword needs only its words and their clues. Places on the grid are optional: the widget computes them. Give each word `word` and `clueText` and leave out `x`, `y`, `across` and `clueNumber`:

```html
<webwriter-word-puzzle type="crossword"><script type="application/json" slot="data">{"wordsClues":[{"word":"Cat","clueText":"Says meow"},{"word":"Tiger","clueText":"Striped big cat"},{"word":"Goat","clueText":"Farm animal with horns"},{"word":"Eagle","clueText":"Bird with sharp eyes"}]}</script></webwriter-word-puzzle>
```

When no word has a place, the widget lays the words out when it loads and shows the grid and the clues. In WebWriter's edit mode it writes the places into the data block, so the saved document keeps the layout and every reader sees the same grid. Find-the-words takes the same data block with `type="find-the-words"` and `"clueText": null`; it fills the other cells with random letters.

The widget places the words as Generate puzzle does: each word crosses a word already placed at a shared letter, in the other direction, and the start cells are numbered in reading order, so choose words that share letters. A word it cannot place, such as one that shares no letter with the others, stays in the list without a place: it is neither in the grid nor among the clues, and the drawer marks it. A word listed twice is placed once, with its first clue. The search takes up to about 300 ms, so the layout can differ between loads until it is saved. A clue never contains its answer or part of it, such as "Sun" in the clue for SUNLIGHT.

Words that come with places keep them (see the schema for `x`, `y`, `across` and `clueNumber`). If two placed words need different letters in the same cell, or a coordinate is not a whole number from 0 to 99, the widget lays out all words again, as for words without places. A word without a place next to placed words stays without one until an author clicks Generate puzzle, which places the words of the list on a new grid and replaces the whole layout. Give places only to keep a layout of your own, such as find-the-words words spread over the grid: then give every word `x`, `y`, `across` and `clueNumber`, start in row 0 and column 0, and give a cell that two words share the same letter from both.

## Reading and printing

In a crossword, readers type letters; arrow keys move, Space changes direction, Tab and Shift+Tab jump to the next and previous clue, and Escape leaves the grid. In find-the-words, arrow keys move between letters and Enter or Space marks the first and then the last letter of a word; pointer and touch drag a line over the letters. The grid scales with the widget's width (300 to 2100 px). The puzzle prints as paper: the grid and the clues, without buttons.

## Conversions

A `dl` (a word in each `dt`, its clue in the `dd`) and a `ul` or `ol` (a word in each `li`) become a puzzle, and the puzzle converts back to a `dl`. Files: `.csv` (word and clue columns, header optional, separated by comma, semicolon or tab), `.txt` (one word per line, a tab before the clue) and `.json` (the data block, optionally with `type`) import, and the same three export. CSV, text and lists hold only words and clues, so importing them generates the layout and keeps the puzzle type. A JSON import keeps its layout and generates one only when no word has a place or its letters clash. A word repeated in the source (ignoring case) is imported once.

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
their clues and, optionally, the place of each word on the grid. Words and clues are enough: when no word has a
place, the widget lays the words out itself and, in edit mode, saves the places in the data block (see Laying out
the words). Authors edit the words in a drawer (Edit words) and can let Generate puzzle place them again; readers do
not see these controls.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `type` | `'crossword' \| 'find-the-words'` | `crossword` (default): numbered empty cells and the clues under Across and Down; readers type the answers and check them. `find-the-words`: the words hidden among random filler letters and listed without clues; readers drag from the first to the last letter of each. | `'crossword'` |

**Data block:** The words, their clues and, optionally, their places on the grid.

<details>
<summary>JSON Schema</summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://cdn.jsdelivr.net/npm/@webwriter/word-puzzle@2/schemas/puzzle.schema.json",
  "title": "Word puzzle",
  "description": "The words of a <webwriter-word-puzzle> with their clues and, optionally, their places on the grid, the same for both puzzle types (the widget's type attribute sets the type). Words and clues are enough: when no word has x and y, the widget places the words itself when it loads, each crossing a word already placed at a shared letter, and numbers them; in edit mode it writes the places into this block. Words that come with x and y are shown where x, y and across put them; when two of them put different letters in one cell, the widget replaces the whole layout in the same way. In both types, the grid is square and starts at row 0 and column 0; its side is the largest row or column index that a letter reaches, plus 2. The data block holds only the words: find-the-words fills the other cells with random letters itself.",
  "type": "object",
  "properties": {
    "wordsClues": {
      "description": "The words. A crossword lists the clues under Across and Down, each sorted by clueNumber; find-the-words lists the words in this order. A word the widget cannot place, such as one that shares no letter with the others, is kept without x and y but is neither in the grid nor in the lists; so is a word without x and y next to placed words, until an author runs Generate puzzle. Missing means no words.",
      "type": "array",
      "items": {
        "$ref": "#/$defs/word"
      },
      "examples": [
        [
          {
            "word": "Cat",
            "clueText": "Says meow"
          },
          {
            "word": "Tiger",
            "clueText": "Striped big cat"
          },
          {
            "word": "Bee",
            "clueText": "Insect that makes honey"
          }
        ]
      ]
    }
  },
  "$defs": {
    "word": {
      "description": "A word with its clue and, optionally, its place.",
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
          "description": "Optional: 0-based row of the first letter (x counts down, not across). Leave out x, y, across and clueNumber in every word to let the widget place the words. Give x and y together: a word without both next to placed words is not placed until an author runs Generate puzzle.",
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
          "description": "The number in the word's first cell and before its clue; the widget numbers the words it places itself. Number the start cells from 1 in reading order (row by row, left to right); an across and a down word that start in the same cell share the number. Find-the-words shows no numbers but marks a found word in its list by this number and its direction, so number every placed word the same way, whether it crosses another word or not.",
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
- `importJson(file)`: Reads a `.json` file in the shape of the data block, optionally with `type`; placed words keep their layout unless its letters clash.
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
<summary>Animal Crossword: <code>&lt;webwriter-word-puzzle type="crossword"&gt;</code></summary>

```html
<webwriter-word-puzzle id="ww-b4e5603a-0ac7-4051-90bb-703b6ca8c566" type="crossword"><script type="application/json" slot="data">{"wordsClues":[{"word":"Shark","clueText":"Big fish with sharp teeth"},{"word":"Whale","clueText":"Huge animal that lives in the ocean"},{"word":"Tiger","clueText":"Striped big cat"},{"word":"Bear","clueText":"Big furry animal, can be brown or white"},{"word":"Cat","clueText":"Says “meow”"},{"word":"Goat","clueText":"Farm animal with horns, likes grass"},{"word":"Otter","clueText":"Playful, swims in rivers and eats fish"},{"word":"Eagle","clueText":"Sharp eyes, flies high in the sky"},{"word":"Giraffe","clueText":"Tall with long neck"},{"word":"Sheep","clueText":"Soft, white farm animal"},{"word":"Frog","clueText":"Small green jumper"}]}</script></webwriter-word-puzzle>
```

</details>

<details>
<summary>Fruit Word Search: <code>&lt;webwriter-word-puzzle type="find-the-words"&gt;</code></summary>

```html
<webwriter-word-puzzle id="ww-de32efb1-a825-44d3-a931-f2c8c30abc8b" type="find-the-words"><script type="application/json" slot="data">{"wordsClues":[{"word":"Apple","clueText":null,"x":10,"y":2,"across":true,"clueNumber":8},{"word":"Banana","clueText":null,"clueNumber":6,"x":9,"y":2,"across":false},{"word":"Grape","clueText":null,"clueNumber":4,"x":7,"y":4,"across":false},{"word":"Mango","clueText":null,"clueNumber":1,"x":0,"y":3,"across":false},{"word":"Pineapple","clueText":null,"clueNumber":2,"x":2,"y":6,"across":false},{"word":"Orange","clueText":null,"clueNumber":3,"x":4,"y":3,"across":true},{"word":"Pear","clueText":null,"clueNumber":9,"x":12,"y":0,"across":true},{"word":"Plum","clueText":null,"clueNumber":2,"x":2,"y":6,"across":true},{"word":"Lemon","clueText":null,"clueNumber":7,"x":9,"y":6,"across":true},{"word":"Tomato","clueText":null,"clueNumber":5,"x":7,"y":8,"across":false}]}</script></webwriter-word-puzzle>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: Animal Crossword (`@webwriter/word-puzzle/snippets/Crossword-Animals.html`), Fruit Word Search (`@webwriter/word-puzzle/snippets/Find-The-Words-Fruits.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Signals are values a widget publishes; a widget with an id publishes them as `#id[signal]`, which another widget's effect attribute reads. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@1.16.0*
