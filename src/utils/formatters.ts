export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatWeightKg(weightKg: number): string {
  return `${new Intl.NumberFormat('en-IN').format(weightKg)} kg`;
}
