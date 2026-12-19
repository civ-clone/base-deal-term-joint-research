// What a player owes each turn is one sum, whatever it pays for, and its rule is there.
import '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import { isPuttingIn, mostInto, putInEachTurn } from './research';
import { choosing, termIs } from '@civ-clone/core-deal/criteria';
import Agreement from '@civ-clone/core-agreement/Agreement';
import AgreementEnded from '@civ-clone/core-agreement/Rules/AgreementEnded';
import { AgreementEnding } from '@civ-clone/core-agreement/agreeing';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import JointResearchTerm from './JointResearchTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Research from '@civ-clone/core-science/Yields/Research';
import Term from '@civ-clone/core-deal/Term';
import TermChoices from '@civ-clone/core-deal/Rules/TermChoices';
import TermRuns from '@civ-clone/core-agreement/Rules/TermRuns';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import owedEachTurn, {
  neededFor,
} from '@civ-clone/base-deal-term-gold-each-turn/owed';

/**
 * Joint research as a term in `game`. Nothing comes of it until the agreement is done, and then both get theirs at once:
 *  one that ends any other way leaves neither with anything.
 */
export const register = (game: Game): void => {
  game.classes.register(JointResearchTerm);

  // None, for a player who keeps no gold (`getByPlayerAndType` throws).
  const treasuryOf = (player: Player): PlayerTreasury | undefined =>
      game.playerTreasuries
        .getByPlayer(player)
        .find((treasury) => treasury.yield() === Gold),
    mayPutIn = (from: Player, to: Player): number =>
      isPuttingIn(game, from, to) ? 0 : mostInto(game, from, to);

  game.rules.register(
    new TermChoices(
      'base-deal-term-joint-research:choices',
      choosing(JointResearchTerm),
      new Effect((from: Player, to: Player): Term[] => {
        const most = Math.min(
          Math.floor(
            (treasuryOf(from)?.value() ?? 0) - owedEachTurn(game, from)
          ),
          mayPutIn(from, to)
        );

        return most > 0 ? [new JointResearchTerm(from, to, most)] : [];
      })
    ),
    new TermValid(
      'base-deal-term-joint-research:valid',
      termIs(JointResearchTerm),
      new Effect((term: Term): boolean => {
        const amount = (term as JointResearchTerm).amount();

        return (
          Number.isInteger(amount) &&
          amount > 0 &&
          amount <= (treasuryOf(term.from())?.value() ?? 0) &&
          amount <= mayPutIn(term.from(), term.to())
        );
      })
    ),
    new TermRuns(
      'base-deal-term-joint-research:runs',
      termIs(JointResearchTerm),
      new Effect((term: Term, agreement: Agreement): boolean => {
        const amount = (term as JointResearchTerm).amount(),
          treasury = treasuryOf(term.from());

        if (
          treasury === undefined ||
          treasury.value() < neededFor(term as JointResearchTerm, agreement)
        ) {
          return false;
        }

        treasury.subtract(amount);

        return true;
      })
    ),
    new AgreementEnded(
      'base-deal-term-joint-research:agreement/ended/both-learn',
      new Effect((agreement: Agreement, { reason }: AgreementEnding): void => {
        const all = putInEachTurn(agreement.terms()) * agreement.length();

        if (reason !== 'done' || all === 0) {
          return;
        }

        agreement
          .players()
          .forEach((player) =>
            game.playerResearch
              .getBy('player', player)
              .forEach((research) => research.add(new Research(all)))
          );
      })
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
