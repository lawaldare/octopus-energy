import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, timeout } from 'rxjs';
import { EnergyBill, EnergyService } from './energy';
import { ConsumptionPricePipe } from './energy-pipe';
import { DownloadFileTypeService } from './download-file-type.service';
import { CURRENT_TARIFF, TARIFF_OPTIONS, tariffForDate } from './energy.constant';

type Period = '7' | '30' | 'all';
type SortOrder = 'newest' | 'oldest' | 'highest' | 'lowest';

interface DisplayBill extends EnergyBill {
  cost: number;
  isUpdating: boolean;
  differenceFromAverage: number;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, ConsumptionPricePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  providers: [DatePipe, ConsumptionPricePipe],
})
export class App {
  private readonly DATA_START = new Date('2026-11-23T00:00:00+01:00');
  private readonly energyService = inject(EnergyService);
  private readonly datePipe = inject(DatePipe);
  private readonly downloadFileTypeService = inject(DownloadFileTypeService);

  public readonly loadError = signal(false);
  public readonly copied = signal(false);
  public readonly selectedPeriod = signal<Period>('30');
  public readonly sortOrder = signal<SortOrder>('newest');
  public readonly tariffOptions = TARIFF_OPTIONS;

  public readonly energyBillsByDay = toSignal(
    this.energyService.getEnergyBillsByDay().pipe(
      timeout(15000),
      map((data) =>
        data.results
          .filter((bill) => new Date(bill.interval_start) >= this.DATA_START)
          .sort(
            (a, b) =>
              new Date(a.interval_start).getTime() - new Date(b.interval_start).getTime(),
          ),
      ),
      catchError(() => {
        this.loadError.set(true);
        return of(null);
      }),
    ),
    { initialValue: null },
  );

  public readonly allBills = computed(() => this.energyBillsByDay() ?? []);

  private readonly lastCompleteDate = computed(() => {
    const now = new Date();
    const complete = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    complete.setDate(complete.getDate() - (now.getHours() >= 18 ? 1 : 2));
    return complete;
  });

  public readonly completeBills = computed(() =>
    this.allBills().filter((bill) => this.dayStart(bill.interval_start) <= this.lastCompleteDate()),
  );

  public readonly updatingBill = computed(() =>
    this.allBills().find((bill) => this.dayStart(bill.interval_start) > this.lastCompleteDate()),
  );

  public readonly periodBills = computed(() => {
    const bills = this.completeBills();
    if (this.selectedPeriod() === 'all') return bills;
    return bills.slice(-Number(this.selectedPeriod()));
  });

  public readonly summary = computed(() => {
    const bills = this.periodBills();
    const total = bills.reduce((sum, bill) => sum + Number(bill.consumption), 0);
    const average = bills.length ? total / bills.length : 0;
    const cost = bills.reduce((sum, bill) => sum + this.dailyCost(bill), 0);
    const highest = bills.reduce<EnergyBill | null>(
      (max, bill) => (!max || bill.consumption > max.consumption ? bill : max),
      null,
    );
    const lowest = bills.reduce<EnergyBill | null>(
      (min, bill) => (!min || bill.consumption < min.consumption ? bill : min),
      null,
    );

    return {
      total,
      average,
      cost,
      highest,
      lowest,
      days: bills.length,
      projectedMonthlyCost:
        average * CURRENT_TARIFF.unitRate * 30.44 + CURRENT_TARIFF.standingCharge * 30.44,
      projectedAnnualKwh: average * 365,
    };
  });

  public readonly latestCompleteBill = computed(() => this.completeBills().at(-1) ?? null);

  public readonly trend = computed(() => {
    const bills = this.completeBills();
    const latest = bills.slice(-7);
    const previous = bills.slice(-14, -7);
    if (!latest.length || !previous.length) return null;

    const latestAverage = this.average(latest);
    const previousAverage = this.average(previous);
    const change = previousAverage
      ? ((latestAverage - previousAverage) / previousAverage) * 100
      : 0;

    return { latestAverage, previousAverage, change };
  });

  public readonly weekdayWeekend = computed(() => {
    const bills = this.periodBills();
    const weekdays = bills.filter((bill) => {
      const day = new Date(bill.interval_start).getDay();
      return day >= 1 && day <= 5;
    });
    const weekends = bills.filter((bill) => {
      const day = new Date(bill.interval_start).getDay();
      return day === 0 || day === 6;
    });

    return {
      weekdayAverage: this.average(weekdays),
      weekendAverage: this.average(weekends),
    };
  });

  public readonly tariffComparison = computed(() => {
    const average = this.summary().average;
    return this.tariffOptions.map((tariff) => ({
      ...tariff,
      monthlyCost: average * tariff.unitRate * 30.44 + tariff.standingCharge * 30.44,
      annualCost: average * tariff.unitRate * 365 + tariff.standingCharge * 365,
    }));
  });

  public readonly displayBills = computed<DisplayBill[]>(() => {
    const average = this.summary().average;
    const bills = [...this.periodBills()];
    const updating = this.updatingBill();
    if (updating && this.selectedPeriod() !== '7') bills.push(updating);

    const sorted = bills.sort((a, b) => {
      switch (this.sortOrder()) {
        case 'oldest':
          return new Date(a.interval_start).getTime() - new Date(b.interval_start).getTime();
        case 'highest':
          return b.consumption - a.consumption;
        case 'lowest':
          return a.consumption - b.consumption;
        default:
          return new Date(b.interval_start).getTime() - new Date(a.interval_start).getTime();
      }
    });

    return sorted.map((bill) => ({
      ...bill,
      cost: this.dailyCost(bill),
      isUpdating: this.dayStart(bill.interval_start) > this.lastCompleteDate(),
      differenceFromAverage: average
        ? ((bill.consumption - average) / average) * 100
        : 0,
    }));
  });

  public readonly periodLabel = computed(() => {
    switch (this.selectedPeriod()) {
      case '7':
        return 'Last 7 complete days';
      case '30':
        return 'Last 30 complete days';
      default:
        return 'All complete days';
    }
  });

  public setPeriod(period: Period): void {
    this.selectedPeriod.set(period);
  }

  public setSortOrder(event: Event): void {
    this.sortOrder.set((event.target as HTMLSelectElement).value as SortOrder);
  }

  public refresh(): void {
    window.location.reload();
  }

  public formatKwh(value: number | string, decimals = 1): string {
    return Number(value).toFixed(decimals);
  }

  public formatMoney(value: number): string {
    return `£${value.toFixed(2)}`;
  }

  public formatPercent(value: number): string {
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toFixed(0)}%`;
  }

  public async copySummary(): Promise<void> {
    const summary = this.summary();
    const text = [
      `Electricity summary — ${this.periodLabel()}`,
      `Total: ${summary.total.toFixed(1)} kWh`,
      `Daily average: ${summary.average.toFixed(1)} kWh`,
      `Cost: ${this.formatMoney(summary.cost)}`,
      `Projected monthly cost: ${this.formatMoney(summary.projectedMonthlyCost)}`,
    ].join('\n');

    await navigator.clipboard.writeText(text);
    this.copied.set(true);
    window.setTimeout(() => this.copied.set(false), 2000);
  }

  public exportToCSV(): void {
    const data = this.displayBills().map((bill, index) => ({
      'S/N': index + 1,
      Date: this.datePipe.transform(bill.interval_start, 'longDate') ?? bill.interval_start,
      Status: bill.isUpdating ? 'Updating' : 'Complete',
      'Consumption Unit (kWh)': bill.consumption,
      'Consumption Price (SC Inc.)': bill.cost.toFixed(2),
    }));
    this.downloadFileTypeService.downloadCSV(data, 'energy-bills');
  }

  private average(bills: EnergyBill[]): number {
    if (!bills.length) return 0;
    return bills.reduce((sum, bill) => sum + Number(bill.consumption), 0) / bills.length;
  }

  private dailyCost(bill: EnergyBill): number {
    const tariff = tariffForDate(bill.interval_start);
    return tariff.unitRate * Number(bill.consumption) + tariff.standingCharge;
  }

  private dayStart(value: string): Date {
    const date = new Date(value);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
}
