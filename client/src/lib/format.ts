/** Formats a rupee amount, or masks it entirely when the user has hidden amounts in Settings. */
export function formatAmount(amount: number, hidden: boolean): string {
  return hidden ? "••••••" : `₹${amount.toLocaleString("en-IN")}`;
}
