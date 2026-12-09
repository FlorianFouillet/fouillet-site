# The site's text

Every word of florianfouillet.com is in this folder, one file per section, in the order of the page. Edit a file on GitHub (the pencil icon), commit to `main`, and the site updates within a minute or two. If the build finds a problem, the site stays as it was, and the failed check on your commit says which file and which line.

| Page | Files |
|---|---|
| Home `/` | `home/01-head.md` (name, welcome, intro, links) · `02-bio` · `03-projects` · `04-work` · `05-education` · `06-masterclass` · `07-reading` · `08-people` · `09-how` · `10-else` (Beyond work) |
| `/masterclass/` | `masterclass/01-head.md` · `02-ai` · `03-llm` · `04-parameters` · `05-tokens` · `06-more` (Coming next) |
| `/flopedia/` | `flopedia/01-head.md` · `02-data-layer` · `03-notes` · `04-two-brains` · `05-engine-visor` · `06-autonomous` |
| Both | `map.md`: the Flopedia map's description and caption |

**In each file**, the lines between the two `---` at the top are its fields (`id`, `title`, ...); the lines starting with `#` there are examples, not shown on the site. Below them: the section's `## Title`, then its text.

**Markdown you can use:** a blank line between paragraphs; `**bold**`; `*Title*` for the title of a book or a work (in italics); `- ` at the start of a line for a list. No HTML: the build refuses it.

**Links:** `[the words](address)`. Outside the site: `[GitHub](https://github.com/FlorianFouillet)`, which opens in a new tab. Inside the site: `[my masterclass](/masterclass/)`, or a section by its id: `[Bio](#bio)` or `[Tokens](/masterclass/#tokens)`. An email: `[write to me](mailto:you@example.com)`. The build sets the tab behaviour itself, and fails if an inside link points nowhere.

**Side notes:** a paragraph ending in `{.aside}` is shown as a side note; `{.intro}` marks an intro line.

**Add a book to Recent reading** (`home/07-reading.md`): one line in the list, the title as a link, a comma, then who and what:
`- [Why Machines Learn](https://anilananthaswamy.com/why-machines-learn), Anil Ananthaswamy, book`

**Add a person to People I follow** (`home/08-people.md`): a `### Name` line, a blank line, then one or more paragraphs about them.

**For Cody, through a spec:** a new section, page or file, a change to the layout or the look, and any update of the masterclass beyond a small fix.
