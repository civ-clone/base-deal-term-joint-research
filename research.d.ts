import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/** The gold `terms` put into joint research each turn. */
export declare const putInEachTurn: (terms: Term[]) => number;
/** What the next advance costs `player`, or `null` if they have none left to research. */
export declare const nextCost: (game: Game, player: Player) => number | null;
/**
 * The most `from` may put into research with `to` each turn: over as long as it runs, no more than the next advance costs
 *  whichever of them it costs less. So the most one term gives either is about an advance of theirs, and a player who is
 *  behind isn't handed several by one who is ahead. At least 1, where an advance costs next to nothing.
 */
export declare const mostInto: (game: Game, from: Player, to: Player) => number;
/** Whether `from` is putting into research with `to` already. */
export declare const isPuttingIn: (
  game: Game,
  from: Player,
  to: Player
) => boolean;
