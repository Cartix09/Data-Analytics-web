/**
 * The lesson's player, for the notes panel (add the current time, jump to a
 * timestamp). One player per lesson page.
 */
export interface PlayerHandle {
  time: () => number;
  seek: (seconds: number) => void;
}
let current: PlayerHandle | null = null;
export const registerPlayer = (p: PlayerHandle | null) => {
  current = p;
};
export const player = () => current;
