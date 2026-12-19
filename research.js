"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPuttingIn = exports.mostInto = exports.nextCost = exports.putInEachTurn = void 0;
const Cost_1 = require("@civ-clone/core-science/Rules/Cost");
const Deal_1 = require("@civ-clone/core-deal/Deal");
const JointResearchTerm_1 = require("./JointResearchTerm");
const Agreement_1 = require("@civ-clone/core-agreement/Agreement");
const agreeing_1 = require("@civ-clone/core-agreement/agreeing");
/** The gold `terms` put into joint research each turn. */
const putInEachTurn = (terms) => terms
    .filter((term) => term instanceof JointResearchTerm_1.default)
    .reduce((total, term) => total + term.amount(), 0);
exports.putInEachTurn = putInEachTurn;
/** What the next advance costs `player`, or `null` if they have none left to research. */
const nextCost = (game, player) => {
    var _a;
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
        : (_a = game.rules.process(Cost_1.default, next, research)[0]) !== null && _a !== void 0 ? _a : null;
};
exports.nextCost = nextCost;
/**
 * The most `from` may put into research with `to` each turn: over as long as it runs, what their next advance costs, so a
 *  fortune can't be turned into one advance after another.
 */
const mostInto = (game, from, to) => {
    const cost = (0, exports.nextCost)(game, from);
    return cost === null
        ? 0
        : Math.ceil(cost /
            (0, agreeing_1.lengthOf)(game, new Deal_1.default(from, to, new JointResearchTerm_1.default(from, to, 1))));
};
exports.mostInto = mostInto;
/** Whether `from` is putting into research with `to` already. */
const isPuttingIn = (game, from, to) => game
    .extension(Agreement_1.agreements)
    .getByPlayers(from, to)
    .some((agreement) => agreement.running(from).some((term) => term instanceof JointResearchTerm_1.default));
exports.isPuttingIn = isPuttingIn;
//# sourceMappingURL=research.js.map