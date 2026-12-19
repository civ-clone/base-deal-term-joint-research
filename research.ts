import Cost from '@civ-clone/core-science/Rules/Cost';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import JointResearchTerm from './JointResearchTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import { lengthOf } from '@civ-clone/core-agreement/agreeing';

/** The gold `terms` put into joint research each turn. */
export const putInEachTurn = (terms: Term[]): number =>
  terms
    .filter(
      (term): term is JointResearchTerm => term instanceof JointResearchTerm
    )
    .reduce((total, term) => total + term.amount(), 0);

/** What the next advance costs `player`, or `null` if they have none left to research. */
export const nextCost = (game: Game, player: Player): number | null => {
  const [research] = game.playerResearch.getBy('player', player);

  if (research === undefined) {
    return null;
  }

  if (research.researching() !== null) {
    return research.cost().value();
  }

  const [next] = research.available();

  return next === undefined
    ? null
    : game.rules.process(Cost, next, research)[0] ?? null;
};

/**
 * The most `from` may put into research with `to` each turn: over as long as it runs, no more than the next advance costs
 *  whichever of them it costs less. So the most one term gives either is about an advance of theirs, and a player who is
 *  behind isn't handed several by one who is ahead. At least 1, where an advance costs next to nothing.
 */
export const mostInto = (game: Game, from: Player, to: Player): number => {
  const cost = nextCost(game, from),
    theirs = nextCost(game, to);

  return cost === null || cost <= 0
    ? 0
    : Math.max(
        1,
        Math.floor(
          Math.min(cost, theirs ?? cost) /
            lengthOf(
              game,
              new Deal(from, to, new JointResearchTerm(from, to, 1))
            )
        )
      );
};

/** Whether `from` is putting into research with `to` already. */
export const isPuttingIn = (game: Game, from: Player, to: Player): boolean =>
  game
    .extension(agreements)
    .getByPlayers(from, to)
    .some((agreement) =>
      agreement.running(from).some((term) => term instanceof JointResearchTerm)
    );
