---
# A section of the page: its title is the ## line, then plain Markdown paragraphs.
# A paragraph that ends in {.aside} is shown as a side note. Example:
# [Read the full story of Flopedia](/flopedia/) {.aside}
id: tokens
---

## Tokens

A common misconception is that an LLM “predicts the next word”. It doesn't work with words: it works with tokens. All text is split into tokens, whether it's your question, the model's answer or the data it was trained on.

The splitting is done by a separate algorithm, the tokenizer. It cuts text into pieces and gives each piece a unique number, its ID. The model never sees letters, only these numbers. The tokenizer is built once, before the model is trained, and then frozen.

The list of every token the tokenizer knows, each with its ID, is the vocabulary: the model's dictionary. To build it, most LLMs use a method called byte-pair encoding (BPE). It starts from single characters (in practice, single bytes, the smallest building blocks of any text on a computer) and looks for the pair that appears together most often in a large sample of text, say “t” and “h”, and merges it into a new token, “th”. Then “th” and “e” become “the”. It repeats until the list reaches a size chosen in advance: about 50,000 tokens for GPT-2, about 128,000 for Llama 3.

The result: common words become a single token, rare words are split into several pieces, and since it starts from bytes, any text in any language can still be written, only with more pieces.

Try it: [Tiktokenizer](https://tiktokenizer.vercel.app/) shows how a sentence is split into tokens. {.aside}
