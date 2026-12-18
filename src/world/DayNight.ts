import { DAY_LENGTH, NIGHT_LENGTH, NIGHT_TRANSITION } from '../config';

/**
 * The heart of the unique twist: a rolling day/night cycle.
 *  - `nightFactor` (0..1) smoothly drives the darkness overlay,
 *    vision penalties and Nightshade buffs.
 *  - At night, completed Keeps distill moonstone (handled by World).
 */
export class DayNight {
  t = 12; // start a little into the day

  update(dt: number): void {
    this.t += dt;
    const total = DAY_LENGTH + NIGHT_LENGTH;
    if (this.t >= total) this.t -= total;
  }

  get isNight(): boolean { return this.t >= DAY_LENGTH; }

  /** 0 = full day, 1 = full night, smooth ramps at the edges. */
  get nightFactor(): number {
    const t = this.t;
    if (t < DAY_LENGTH - NIGHT_TRANSITION) return 0;
    if (t < DAY_LENGTH) return (t - (DAY_LENGTH - NIGHT_TRANSITION)) / NIGHT_TRANSITION;
    if (t < DAY_LENGTH + NIGHT_LENGTH - NIGHT_TRANSITION) return 1;
    return 1 - (t - (DAY_LENGTH + NIGHT_LENGTH - NIGHT_TRANSITION)) / NIGHT_TRANSITION;
  }

  /** Progress through the current phase (for the HUD dial). */
  get phaseProgress(): number {
    return this.isNight
      ? (this.t - DAY_LENGTH) / NIGHT_LENGTH
      : this.t / DAY_LENGTH;
  }

  /** Seconds until the phase flips. */
  get timeLeft(): number {
    return this.isNight
      ? DAY_LENGTH + NIGHT_LENGTH - this.t
      : DAY_LENGTH - this.t;
  }
}