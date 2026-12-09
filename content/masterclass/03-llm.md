---
# A section of the page: its title is the ## line, then plain Markdown paragraphs.
# A paragraph that ends in {.aside} is shown as a side note. Example:
# [Read the full story of Flopedia](/flopedia/) {.aside}
id: llm
---

## What is an LLM?

An LLM, a large language model, is the kind of model behind ChatGPT, Claude or Gemini. It's a model that gives a probability to every possible next [token](#tokens) (a small piece of text), given everything before it.

At its heart, it's two things: a huge file of numbers, the [parameters](#parameters) (billions to trillions of them), and a small program that runs them, the inference code. The model takes [tokens](#tokens) as input and “predicts” the next one. Then it adds that token to its input and runs again, one token at a time. That is called autoregressive generation.

When I say “predicts”, it actually computes a probability for every token it knows. A separate step then picks one: the most likely (greedy decoding), or one drawn at random according to settings you can tune, like the temperature. That's why the same question can give two different answers.

Most of what the parameters hold comes from pre-training: the model reads a huge amount of text, trillions of tokens, on a large cluster of GPUs, for weeks or months. It's by far the most expensive step; later, lighter training steps turn the result into a helpful assistant. The inference code implements the neural network architecture, the transformer. The architecture plus the parameters make the neural network.

So an LLM you could download comes as three pieces: the parameter file, the inference code that runs the transformer, and the tokenizer that turns text into tokens and back. {.aside}
