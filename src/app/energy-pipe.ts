import { Pipe, PipeTransform } from '@angular/core';
import { STANDING_CHARGE, UNIT_RATE } from './energy.constant';

@Pipe({
  name: 'consumptionPrice',
})
export class ConsumptionPricePipe implements PipeTransform {
  transform(consumption: number | string): string {
    const total = UNIT_RATE * Number(consumption) + STANDING_CHARGE;
    return `£${total.toFixed(2)}`;
  }
}
