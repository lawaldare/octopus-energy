export interface TariffOption {
  name: string;
  unitRate: number;
  standingCharge: number;
  exitFee: number;
  note: string;
  current?: boolean;
}

export interface DatedTariff {
  name: string;
  /** First day (inclusive) this tariff applies, ISO date. */
  from: string;
  unitRate: number;
  standingCharge: number;
}

/**
 * Tariffs Dare has actually been on, in date order. Each day's usage is
 * priced by the tariff that was live on that day, so historical data keeps
 * the rates it was really billed at when a tariff changes.
 */
export const TARIFF_SCHEDULE: DatedTariff[] = [
  {
    name: 'Octopus 12M Fixed',
    from: '2025-11-01',
    unitRate: 0.2136,
    standingCharge: 0.4504,
  },
  {
    name: 'Octopus 18M Fixed',
    from: '2027-01-03',
    unitRate: 0.291,
    standingCharge: 0.5055,
  },
];

/** The tariff live on the given date (defaults to the earliest tariff). */
export function tariffForDate(date: string | Date): DatedTariff {
  const time = new Date(date).getTime();
  const applicable = [...TARIFF_SCHEDULE]
    .reverse()
    .find((tariff) => time >= new Date(`${tariff.from}T00:00:00`).getTime());
  return applicable ?? TARIFF_SCHEDULE[0];
}

/** The current (latest) tariff — use for projections and forecasts only. */
export const CURRENT_TARIFF: DatedTariff = TARIFF_SCHEDULE[TARIFF_SCHEDULE.length - 1];

/** Current tariff rates, kept for existing forecast/projection uses. */
export const UNIT_RATE = CURRENT_TARIFF.unitRate;
export const STANDING_CHARGE = CURRENT_TARIFF.standingCharge;

export const TARIFF_OPTIONS: TariffOption[] = [
  {
    name: 'Octopus 18M Fixed',
    unitRate: 0.291,
    standingCharge: 0.5055,
    exitFee: 75,
    note: 'Ends 3 July 2028',
    current: true,
  },
  {
    name: 'Octopus 12M Fixed November 2025 v2',
    unitRate: 0.2136,
    standingCharge: 0.4504,
    exitFee: 0,
    note: 'Ended 3 January 2027',
  },
  {
    name: 'Octopus 12M Fixed',
    unitRate: 0.3033,
    standingCharge: 0.5055,
    exitFee: 50,
    note: 'Shorter fixed term',
  },
  {
    name: 'Flexible Octopus',
    unitRate: 0.349,
    standingCharge: 0.5831,
    exitFee: 0,
    note: 'Variable, no exit fee',
  },
];
