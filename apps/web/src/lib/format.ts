import { BillingCycle } from '@softmart/contracts';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInr(amount: number | null): string {
  if (amount === null) {
    return 'Custom Quote';
  }
  return inrFormatter.format(amount);
}

export function formatBillingCycle(cycle: BillingCycle | null): string {
  switch (cycle) {
    case BillingCycle.MONTHLY:
      return '/month';
    case BillingCycle.QUARTERLY:
      return '/quarter';
    case BillingCycle.ANNUAL:
      return '/year';
    case BillingCycle.CUSTOM:
      return 'custom';
    default:
      return '';
  }
}
