import { Component, computed, inject, signal } from '@angular/core';
import { EnergyService } from './energy';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { CommonModule, DatePipe } from '@angular/common';
import { ConsumptionPricePipe } from './energy-pipe';
import { DownloadFileTypeService } from './download-file-type.service';
import { STANDING_CHARGE, UNIT_RATE } from './energy.constant';

@Component({
  selector: 'app-root',
  imports: [CommonModule, ConsumptionPricePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  providers: [DatePipe, ConsumptionPricePipe],
})
export class App {
  private readonly NEW_DATE_START = new Date('2026-12-23T00:00:00+01:00');

  private readonly energyService = inject(EnergyService);
  private readonly consumpionPricePipe = inject(ConsumptionPricePipe);
  private readonly datePipe = inject(DatePipe);
  private readonly downloadFileTypeService = inject(DownloadFileTypeService);
  public readonly loadError = signal(false);
  public readonly energyBillsByDay = toSignal(
    this.energyService.getEnergyBillsByDay().pipe(
      map((data: any) => {
        return data.results.filter(
          (bill: any) => new Date(bill.interval_start).getTime() >= this.NEW_DATE_START.getTime(),
        );
      }),
      catchError(() => {
        this.loadError.set(true);
        return of(null);
      }),
    ),
    { initialValue: null },
  );

  public readonly allBills = computed(() => this.energyBillsByDay() ?? []);

  public readonly displayBills = computed(() =>
    [...this.allBills()].sort(
      (a: any, b: any) =>
        new Date(b.interval_start).getTime() - new Date(a.interval_start).getTime(),
    ),
  );

  public readonly summary = computed(() => {
    const bills = this.allBills();
    console.log(bills);
    const total = bills.reduce((sum: number, bill: any) => sum + Number(bill.consumption), 0);
    const cost = bills.reduce(
      (sum: number, bill: any) => sum + UNIT_RATE * Number(bill.consumption) + STANDING_CHARGE,
      0,
    );
    const highest = bills.reduce(
      (max: any, bill: any) =>
        !max || Number(bill.consumption) > Number(max.consumption) ? bill : max,
      null,
    );
    return { total, average: bills.length ? total / bills.length : 0, cost, highest };
  });

  private readonly chartData = computed(() =>
    [...this.allBills()].sort(
      (a: any, b: any) =>
        new Date(a.interval_start).getTime() - new Date(b.interval_start).getTime(),
    ),
  );

  private readonly chartScale = computed(() => {
    const max = Math.max(...this.allBills().map((bill: any) => Number(bill.consumption)), 1);
    return Math.ceil(max / 3) * 3;
  });

  public readonly chartPointList = computed(() => {
    const bills = this.chartData();
    if (!bills.length) return [];
    const max = this.chartScale();
    return bills.map((bill: any, index: number) => ({
      date: bill.interval_start,
      consumption: Number(bill.consumption),
      x: bills.length === 1 ? 464 : 52 + (index / (bills.length - 1)) * 824,
      y: 220 - (Number(bill.consumption) / max) * 174,
    }));
  });

  public readonly chartPoints = computed(() =>
    this.chartPointList()
      .map((point: any) => `${point.x},${point.y}`)
      .join(' '),
  );

  public readonly chartTicks = computed(() => {
    const step = this.chartScale() / 3;
    return [0, 1, 2, 3].map((index) => ({ value: step * index, y: 220 - (index / 3) * 174 }));
  });

  public readonly chartStart = computed(() => this.chartData()[0]?.interval_start ?? new Date());
  public readonly chartEnd = computed(() => this.chartData().at(-1)?.interval_start ?? new Date());

  public readonly chartDescription = computed(() => {
    const bills = this.chartData();
    return `Daily electricity consumption from ${bills[0]?.interval_start ?? 'no readings'} to ${bills.at(-1)?.interval_start ?? 'no readings'}.`;
  });

  public formatKwh(value: number | string): string {
    return Number(value).toFixed(1);
  }

  public total = computed(() => {
    const bills = this.energyBillsByDay();
    if (!bills) return;
    const sum = bills.reduce((acc: number, bill: any) => {
      // let price = 0;
      // if (new Date(bill.interval_start).getTime() >= this.NEW_TARIFF_START.getTime()) {
      //   price = NEW_UNIT_RATE * bill.consumption + NEW_STANDING_CHARGE;
      // } else {
      //   price = OLD_UNIT_RATE * bill.consumption + OLD_STANDING_CHARGE;
      // }
      // return acc + price;
      const price = UNIT_RATE * bill.consumption + STANDING_CHARGE;
      return acc + price;
    }, 0);
    return sum.toFixed(2);
  });

  public exportToCSV(): void {
    const dataToExport = this.energyBillsByDay().map((bill: any, index: number) => {
      return {
        'S/N': index + 1,
        Date: this.datePipe.transform(bill.interval_start, 'longDate'),
        'Consumption Unit (kWh)': bill.consumption,
        'Consumption Price (SC Inc.)': this.consumpionPricePipe.transform(
          bill.consumption,
          bill.interval_start,
        ),
      };
    });
    this.downloadFileTypeService.downloadCSV(dataToExport, 'energy-bills');
  }
}
