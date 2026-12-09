---
# A section of the page: its title is the ## line, then plain Markdown paragraphs.
# A paragraph that ends in {.aside} is shown as a side note. Example:
# [Read the full story of Flopedia](/flopedia/) {.aside}
#
# w~0~ writes w with 0 below it (subscript). A line that ends in {.formula} is a formula.
id: parameters
menu: Parameters
---

## Parameters, or weights

Parameters and weights are the same thing. They are the numbers a model learns during training: its “knowledge” and its behaviour. When the model runs, they are frozen: the input passes through them to produce the output.

Zoom in on one artificial neuron. The idea goes back to the perceptron, which Frank Rosenblatt built in 1958: one of the first machines that learned from examples, by adjusting its own weights until it gave the right answer. (More on the history of AI, which starts with the perceptron, to come.)

A neuron takes a few inputs, multiplies each one by its own weight, adds them up, and passes the sum through a small function, the activation function. With three inputs:

y = f(w~0~ + w~1~x~1~ + w~2~x~2~ + w~3~x~3~) {.formula}

The x's are the inputs, the w's are the weights, and w~0~, the one that multiplies no input, is called the bias. f is the activation function. In the perceptron it was a simple switch: +1 if the sum was positive, −1 otherwise. Today's networks use functions that have a slope instead, like ReLU, and LLMs use smoother variants of it; that slope is what lets the weights be learned, as we'll see below. The function matters for another reason too: without it, stacking layers would be useless, because any stack of them would compute nothing more than a single layer could.

A layer is many neurons side by side, all reading the same inputs. Their weights form one table of numbers, a matrix, with one row per neuron. Layers are stacked: the output of one is the input of the next. An LLM stacks many of them, for billions of weights in total. (It has other kinds of weights too, in its attention mechanism and in the table that turns each token into numbers; they are learned the same way, and they're coming next.)

How does a model learn its weights? They start as small random numbers (not zero, or every neuron would stay the same). Then the model is shown examples where the right answer is known: for an LLM, a piece of text and the real token that comes next. It makes its guess, we measure how wrong it was, and an algorithm called backpropagation works out in which direction each weight should move to make the error smaller. Gradient descent then nudges every weight a tiny step in that direction. Repeat that over trillions of tokens, and the weights end up holding what the model knows.
