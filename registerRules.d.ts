import '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import Game from '@civ-clone/core-game/Game';
/**
 * Joint research as a term in `game`. Nothing comes of it until the agreement is done, and then both get theirs at once:
 *  one that ends any other way leaves neither with anything.
 */
export declare const register: (game: Game) => void;
export default register;
