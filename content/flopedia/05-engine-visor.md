---
# A section of the page: its title is the ## line, then plain Markdown paragraphs.
# A paragraph that ends in {.aside} is shown as a side note. Example:
# [Read the full story of Flopedia](/flopedia/) {.aside}
id: engine-visor
---

## The Engine and the Visor

To hold it together I built two pieces. The **Engine** runs on my own server, and it is the only door to my data layer. Many agents can read through it at the same time without stepping on each other, and each one only reaches what it is allowed to. Since November, agents also write only through it, and the Engine itself decides who may write where: the rules are in the code, not in a prompt an agent could ignore. A refused write is a reason to change the rule with me, never to go around it. It keeps the history of every file and of who changed it, so anything can be found and restored, and it numbers the decisions and the to-dos so no two agents collide. It runs scheduled scripts that check the system's health, and every morning it sends me a short message: what ran in the night, what failed, what waits for me. It is purely mechanical: it never calls a model.

The **Visor** is the page I open on any device, phone included. It shows the map at the top, what ran, what needs me, my to-dos and what's coming up, and it is where I read and edit my notes. It also captures: anything I type, say out loud, or share to it from another app on my phone, lands in an inbox, and an agent sorts it into the right place.
