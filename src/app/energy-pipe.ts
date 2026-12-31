import { Pipe, PipeTransform } from '@angular/core';
import { CURRENT_TARIFF, tariffForDate } from './energy.constant';

@Pipe({
  name: 'consumptionPrice',
})
export class ConsumptionPricePipe implements PipeTransform {
  transform(consumption: number | string, intervalStart?: string | Date): string {
    const tariff = intervalStart ? tariffForDate(intervalStart) : CURRENT_TARIFF;
    const total = tariff.unitRate * Number(consumption) + tariff.standingCharge;
    return `£${total.toFixed(2)}`;
  }
}
