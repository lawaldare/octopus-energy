export interface TariffOption {
  name: string;
  unitRate: number;
  standingCharge: number;
  exitFee: number;
  note: string;
  current?: boolean;
}

export const UNIT_RATE = 0.2136;
export const STANDING_CHARGE = 0.4504;

export const TARIFF_OPTIONS: TariffOption[] = [
  {
    name: 'Current 12M Fixed',
    unitRate: UNIT_RATE,
    standingCharge: STANDING_CHARGE,
    exitFee: 0,
    note: 'Ends 3 January 2027',
    current: true,
  },
  {
    name: 'Octopus 18M Fixed',
    unitRate: 0.291,
    standingCharge: 0.5055,
    exitFee: 75,
    note: 'Lowest offered rate',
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
