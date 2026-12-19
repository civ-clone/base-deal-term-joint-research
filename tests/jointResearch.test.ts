import { Agreement, agreements } from '@civ-clone/core-agreement/Agreement';
import { breakOff, endAgreement } from '@civ-clone/core-agreement/agreeing';
import Advance from '@civ-clone/core-science/Advance';
import AgreementLength from '@civ-clone/core-agreement/Rules/AgreementLength';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import JointResearchTerm from '../JointResearchTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { SaveGame } from '@civ-clone/core-save-game/SaveGame';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import { brokenAgreements } from '@civ-clone/core-agreement/BrokenAgreement';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { expect } from 'chai';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { owedEachTurn } from '@civ-clone/base-deal-term-gold-each-turn/owed';
import register from '../registerRules';
import { register as registerAgreements } from '@civ-clone/core-agreement/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';

class Pottery extends Advance {}
class Alphabet extends Advance {}
class Greek extends Civilization {}
class English extends Civilization {}

const LENGTH = 3;
let cost = 30,
  costOf: ((player: Player) => number) | null = null;

const rulesFor = (game: Game): void => {
    registerAgreements(game);
    registerGold(game);
    register(game);
    game.rules.register(
      new TermInRules(new Effect((): boolean => true)),
      new AgreementLength(new Effect((): number => LENGTH)),
      new Cost(
        new Effect(
          (_: typeof Advance, research: PlayerResearch): number =>
            costOf?.(research.player()) ?? cost
        )
      )
    );
  },
  setUp = (...amounts: number[]) => {
    const game = new Game(),
      players = amounts.map((amount) => {
        const player = new Player(game.rules),
          treasury = new PlayerTreasury(
            player,
            Gold,
            game.cityBuilds,
            game.rules
          );

        treasury.set(amount);
        game.playerTreasuries.register(treasury);
        game.playerResearch.register(
          new PlayerResearch(player, game.advances, game.rules)
        );

        return player;
      });

    game.advances.register(Pottery, Alphabet);
    rulesFor(game);

    const [a, b] = players;

    return {
      a,
      b,
      game,
      gold: () =>
        players.map((player) =>
          game.playerTreasuries.getByPlayerAndType(player, Gold).value()
        ),
      made: (deal: Deal): Promise<void> => carryOut(deal, game.rules),
      progress: () => players.map((player) => researchOf(game, player)),
      turns: (count: number, ...who: Player[]): void => {
        for (let i = 0; i < count; i++) {
          who.forEach((player) => game.rules.process(TurnStart, player));
        }
      },
      why: (...terms: JointResearchTerm[]): string | null =>
        checkDeal(new Deal(a, b, ...terms), game.rules)?.reason ?? null,
    };
  },
  researchOf = (game: Game, player: Player): number =>
    game.playerResearch.getByPlayer(player).progress().value();

describe('JointResearchTerm', (): void => {
  beforeEach((): void => {
    cost = 30;
    costOf = null;
  });

  it('takes its giver’s gold each turn, and gives both all that was put in once it is done', async (): Promise<void> => {
    const { a, b, game, gold, made, progress, turns } = setUp(100, 100);

    await made(
      new Deal(
        a,
        b,
        new JointResearchTerm(a, b, 4),
        new JointResearchTerm(b, a, 2)
      )
    );
    turns(LENGTH - 1, a, b);
    expect(gold()).eql([92, 96]);
    expect(progress()).eql([0, 0]);

    // Both at once, and not the first to have paid in full.
    turns(1, a);
    expect(progress()).eql([0, 0]);
    turns(1, b);
    expect(gold()).eql([88, 94]);
    expect(progress()).eql([18, 18]);
    expect(game.extension(agreements).entries()).eql([]);

    turns(1, a, b);
    expect([gold(), progress()]).eql([
      [88, 94],
      [18, 18],
    ]);
  });

  it('gives both as much where only one puts anything in', async (): Promise<void> => {
    const { a, b, gold, made, progress, turns } = setUp(100, 0);

    await made(new Deal(b, a, new JointResearchTerm(a, b, 5)));
    turns(LENGTH, a, b);
    expect([gold(), progress()]).eql([
      [85, 0],
      [15, 15],
    ]);
  });

  it('completes what either is researching, whosever turn it is', async (): Promise<void> => {
    const { a, b, game, made, turns } = setUp(100, 100),
      [first, second] = [a, b].map((player) =>
        game.playerResearch.getByPlayer(player)
      );

    second.research(Pottery);
    await made(
      new Deal(
        a,
        b,
        new JointResearchTerm(a, b, 10),
        new JointResearchTerm(b, a, 2)
      )
    );
    // `b` pays first, so it's done on `a`'s turn.
    turns(LENGTH, b, a);
    expect(second.completed(Pottery)).true;
    expect(second.progress().value()).equal(6);
    // Kept, for whatever is chosen next.
    expect(first.complete()).eql([]);
    expect(first.progress().value()).equal(36);
  });

  it('gives neither anything where it ends any other way', async (): Promise<void> => {
    for (const end of [
      (game: Game, agreement: Agreement, a: Player): void =>
        breakOff(game, agreement, a),
      (game: Game, agreement: Agreement): void =>
        endAgreement(game, agreement, { brokenBy: null, reason: 'war' }),
    ]) {
      const { a, b, game, gold, made, progress, turns } = setUp(100, 100);

      await made(new Deal(a, b, new JointResearchTerm(a, b, 4)));
      turns(LENGTH - 1, a, b);
      end(game, game.extension(agreements).entries()[0], a);
      turns(LENGTH, a, b);
      expect([gold(), progress()]).eql([
        [92, 100],
        [0, 0],
      ]);
    }
  });

  it('is broken by a giver who hasn’t the gold, who puts in no part of it', async (): Promise<void> => {
    const { a, b, game, gold, made, progress, turns } = setUp(10, 0);

    await made(new Deal(a, b, new JointResearchTerm(a, b, 6)));
    turns(LENGTH, a, b);
    expect([gold(), progress()]).eql([
      [4, 0],
      [0, 0],
    ]);
    expect(game.extension(brokenAgreements).brokenBy(a, b).length).equal(1);
  });

  it('gives nothing for what else is on an agreement', async (): Promise<void> => {
    const { a, b, made, progress, turns } = setUp(100, 100);

    await made(new Deal(a, b, new GoldEachTurnTerm(a, b, 5)));
    turns(LENGTH, a, b);
    expect(progress()).eql([0, 0]);
  });

  it('is a whole amount, that its giver has, and no more than their next advance costs over as long as it runs', (): void => {
    const { a, b, game, why } = setUp(8, 100),
      most = (player: Player, other: Player): number[] =>
        choicesOf(player, other, JointResearchTerm, game.rules).map((term) =>
          (term as JointResearchTerm).amount()
        );

    [0, -1, 1.5, NaN, 9].forEach((amount) =>
      expect(why(new JointResearchTerm(a, b, amount))).equal('invalid')
    );
    expect(why(new JointResearchTerm(a, b, 8))).null;
    expect(why(new JointResearchTerm(b, a, 10))).null;
    expect(why(new JointResearchTerm(b, a, 11))).equal('invalid');
    expect([most(a, b), most(b, a)]).eql([[8], [10]]);

    // The same with one under way, whatever the next would cost.
    game.playerResearch.getByPlayer(b).research(Pottery);
    cost = 31;
    expect(most(b, a)).eql([10]);
    expect(most(a, b)).eql([8]);
    game.playerTreasuries.getByPlayerAndType(a, Gold).set(100);
    expect(most(a, b)).eql([10]);
    // Nor does what the next would cost the other count, while theirs is under way.
    cost = 33;
    expect(most(a, b)).eql([10]);

    // Or nothing, with nothing left to research.
    game.playerResearch.getByPlayer(b).addAdvance(Pottery);
    game.playerResearch.getByPlayer(b).addAdvance(Alphabet);
    expect(most(b, a)).eql([]);
    expect(why(new JointResearchTerm(b, a, 1))).equal('invalid');
  });

  it('is no more than the cheaper of their next advances, so neither is handed several at once', (): void => {
    const { a, b, why } = setUp(1000, 1000);

    costOf = (player) => (player === a ? 300 : 35);
    expect(why(new JointResearchTerm(a, b, 11))).null;
    expect(why(new JointResearchTerm(a, b, 12))).equal('invalid');
    expect(why(new JointResearchTerm(b, a, 11))).null;
    expect(why(new JointResearchTerm(b, a, 12))).equal('invalid');

    // At least 1, where the cheaper costs next to nothing.
    costOf = (player) => (player === a ? 300 : 2);
    expect(why(new JointResearchTerm(a, b, 1))).null;
    expect(why(new JointResearchTerm(a, b, 2))).equal('invalid');
  });

  it('is limited only by what its giver’s next costs, to someone with nothing left to research', (): void => {
    const { a, b, game, why } = setUp(1000, 1000);

    game.playerResearch.getByPlayer(b).addAdvance(Pottery);
    game.playerResearch.getByPlayer(b).addAdvance(Alphabet);
    expect(why(new JointResearchTerm(a, b, 10))).null;
    expect(why(new JointResearchTerm(a, b, 11))).equal('invalid');
  });

  it('is put in only where its giver can pay for everything on the agreement', async (): Promise<void> => {
    const { a, b, game, gold, made, turns } = setUp(10, 0);

    await made(
      new Deal(
        a,
        b,
        new JointResearchTerm(a, b, 4),
        new GoldEachTurnTerm(a, b, 3)
      )
    );
    turns(1, a);
    expect(gold()).eql([3, 3]);
    game.playerTreasuries.getByPlayerAndType(a, Gold).set(5);
    turns(1, a);
    expect(gold()).eql([5, 3]);
    expect(game.extension(agreements).entries()).eql([]);
  });

  it('is one at a time from a player to another, and counts in what they owe', async (): Promise<void> => {
    const { a, b, game, made, turns, why } = setUp(100, 100);

    await made(new Deal(a, b, new JointResearchTerm(a, b, 4)));
    expect(why(new JointResearchTerm(a, b, 1))).equal('invalid');
    expect(choicesOf(a, b, JointResearchTerm, game.rules)).eql([]);
    expect(why(new JointResearchTerm(b, a, 1))).null;
    expect([owedEachTurn(game, a), owedEachTurn(game, b)]).eql([4, 0]);

    // With someone else, out of what is left.
    const c = new Player(game.rules);

    game.playerTreasuries.getByPlayerAndType(a, Gold).set(9);
    expect(
      choicesOf(a, c, JointResearchTerm, game.rules).map((term) =>
        (term as JointResearchTerm).amount()
      )
    ).eql([5]);

    game.playerTreasuries.getByPlayerAndType(a, Gold).set(10);
    expect(
      checkDeal(new Deal(a, b, new GoldEachTurnTerm(a, b, 7)), game.rules)
        ?.reason
    ).equal('together');

    game.playerTreasuries.getByPlayerAndType(a, Gold).set(100);
    turns(LENGTH, a);
    expect(why(new JointResearchTerm(a, b, 1))).null;
  });

  it('goes on after a save', async (): Promise<void> => {
    const { a, b, game, made, turns } = setUp(100, 100);

    const ready = (one: Game): Game => {
        registerClasses(one);
        one.classes.register(Greek, English, Gold, Pottery, Alphabet);
        one.engine.registerPlugins({ '@civ-clone/core-save-game': 'test' });

        return one;
      },
      loaded = ready(new Game());

    loaded.advances.register(Pottery, Alphabet);
    rulesFor(loaded);
    ready(game);
    a.setCivilization(new Greek());
    b.setCivilization(new English());
    game.players.register(a, b);

    await made(
      new Deal(
        a,
        b,
        new JointResearchTerm(a, b, 4),
        new JointResearchTerm(b, a, 2)
      )
    );
    turns(LENGTH - 1, a, b);
    hydrate(JSON.parse(JSON.stringify(save(game))) as SaveGame, loaded);

    const players = loaded.players.entries();

    players.forEach((player) => loaded.rules.process(TurnStart, player));
    expect(players.map((player) => researchOf(loaded, player))).eql([18, 18]);
  });
});
