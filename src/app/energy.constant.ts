export const OLD_UNIT_RATE = 0.2594;
export const OLD_STANDING_CHARGE = 0.4729;

export const NEW_UNIT_RATE = 0.2243;
export const NEW_STANDING_CHARGE = 0.4729;

export interface DatedTariff {
  name: string;
  from: string; // first day this tariff applies (local date, yyyy-mm-dd)
  unitRate: number;
  standingCharge: number;
  exitFee: number;
  note: string;
  current?: boolean;
}

export const TARIFF_SCHEDULE: DatedTariff[] = [
  {
    name: 'Octopus 12M Fixed November 2025 v2',
    from: '2025-11-01',
    unitRate: 0.2136,
    standingCharge: 0.4504,
    exitFee: 0,
    note: 'Ended 3 January 2027',
  },
  {
    name: 'Octopus 18M Fixed',
    from: '2027-01-03',
    unitRate: 0.291,
    standingCharge: 0.5055,
    exitFee: 75,
    note: 'Ends 3 July 2028',
    current: true,
  },
];

export const TARIFF_OPTIONS = TARIFF_SCHEDULE;

export const CURRENT_TARIFF: DatedTariff =
  TARIFF_SCHEDULE.find((tariff) => tariff.current) ?? TARIFF_SCHEDULE[TARIFF_SCHEDULE.length - 1];

export function tariffForDate(date: string | Date): DatedTariff {
  const day = new Date(date);
  return (
    [...TARIFF_SCHEDULE].reverse().find((tariff) => day >= new Date(`${tariff.from}T00:00:00`)) ??
    TARIFF_SCHEDULE[0]
  );
}

export const UNIT_RATE = CURRENT_TARIFF.unitRate;
export const STANDING_CHARGE = CURRENT_TARIFF.standingCharge;
