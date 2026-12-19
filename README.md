# base-deal-term-joint-research

`JointResearchTerm`: research two players do together. Its giver puts in an amount of gold as each of their turns starts,
for as long as the agreement it leaves runs ([core-agreement](https://github.com/civ-clone/core-agreement)). The other
player isn't given that gold: when the agreement is done, **both** get research worth all that was put in, by either of
them, at the same moment. Each usually has one on the deal, but one alone will do.

- An agreement that ends any other way (broken off, not paid, a war, a defeat) leaves neither with anything.
- What arrives goes to whatever each is researching, or is kept for what they choose next.
- It must be a whole amount, and no more than its giver has. Spread over as long as the agreement runs, it can't come to
  more than the next advance costs whichever of the two it costs less (`mostInto`), or its giver where the other has none
  left to research, so one player can't hand another several advances at once. 1 a turn is always allowed, which is more
  than that where an advance costs next to nothing.
- One runs at a time from each player to each other player (`isPuttingIn`).
- It counts in what its giver owes each turn, with everything else that does
  ([base-deal-term-gold-each-turn](https://github.com/civ-clone/base-deal-term-gold-each-turn)'s `owedEachTurn`).

`nextCost(game, player)` is what their next advance costs, or `null` with none left to research.

Whether a game has it is the rule set's (`TermInRules`).
