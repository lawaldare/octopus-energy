import { Pipe, PipeTransform } from '@angular/core';
import { CURRENT_TARIFF, tariffForDate } from './energy.constant';

@Pipe({
  name: 'consumpionPrice',
})
export class ConsumptionPricePipe implements PipeTransform {
  transform(consumption: string, intervalStart: string): string {
    const kwh = Number(parseFloat(consumption).toFixed(3));

    // Price by the tariff live on the record's own date; fall back to the
    // current tariff if the date is missing.
    const tariff = intervalStart ? tariffForDate(intervalStart) : CURRENT_TARIFF;

    const total = tariff.unitRate * kwh + tariff.standingCharge;
    return `£${Number(total.toFixed(2))}`;
  }
}
