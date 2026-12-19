"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
// What a player owes each turn is one sum, whatever it pays for, and its rule is there.
require("@civ-clone/base-deal-term-gold-each-turn/registerRules");
const research_1 = require("./research");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const AgreementEnded_1 = require("@civ-clone/core-agreement/Rules/AgreementEnded");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const JointResearchTerm_1 = require("./JointResearchTerm");
const Research_1 = require("@civ-clone/core-science/Yields/Research");
const TermChoices_1 = require("@civ-clone/core-deal/Rules/TermChoices");
const TermRuns_1 = require("@civ-clone/core-agreement/Rules/TermRuns");
const TermValid_1 = require("@civ-clone/core-deal/Rules/TermValid");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const owed_1 = require("@civ-clone/base-deal-term-gold-each-turn/owed");
/**
 * Joint research as a term in `game`. Nothing comes of it until the agreement is done, and then both get theirs at once:
 *  one that ends any other way leaves neither with anything.
 */
const register = (game) => {
    game.classes.register(JointResearchTerm_1.default);
    // None, for a player who keeps no gold (`getByPlayerAndType` throws).
    const treasuryOf = (player) => game.playerTreasuries
        .getByPlayer(player)
        .find((treasury) => treasury.yield() === Gold_1.default), mayPutIn = (from, to) => (0, research_1.isPuttingIn)(game, from, to) ? 0 : (0, research_1.mostInto)(game, from, to);
    game.rules.register(new TermChoices_1.default('base-deal-term-joint-research:choices', (0, criteria_1.choosing)(JointResearchTerm_1.default), new Effect_1.default((from, to) => {
        var _a, _b;
        const most = Math.min(Math.floor(((_b = (_a = treasuryOf(from)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0) - (0, owed_1.default)(game, from)), mayPutIn(from, to));
        return most > 0 ? [new JointResearchTerm_1.default(from, to, most)] : [];
    })), new TermValid_1.default('base-deal-term-joint-research:valid', (0, criteria_1.termIs)(JointResearchTerm_1.default), new Effect_1.default((term) => {
        var _a, _b;
        const amount = term.amount();
        return (Number.isInteger(amount) &&
            amount > 0 &&
            amount <= ((_b = (_a = treasuryOf(term.from())) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0) &&
            amount <= mayPutIn(term.from(), term.to()));
    })), new TermRuns_1.default('base-deal-term-joint-research:runs', (0, criteria_1.termIs)(JointResearchTerm_1.default), new Effect_1.default((term, agreement) => {
        const amount = term.amount(), treasury = treasuryOf(term.from());
        if (treasury === undefined ||
            treasury.value() < (0, owed_1.neededFor)(term, agreement)) {
            return false;
        }
        treasury.subtract(amount);
        return true;
    })), new AgreementEnded_1.default('base-deal-term-joint-research:agreement/ended/both-learn', new Effect_1.default((agreement, { reason }) => {
        const all = (0, research_1.putInEachTurn)(agreement.terms()) * agreement.length();
        if (reason !== 'done' || all === 0) {
            return;
        }
        agreement
            .players()
            .forEach((player) => game.playerResearch
            .getBy('player', player)
            .forEach((research) => research.add(new Research_1.default(all))));
    })));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map