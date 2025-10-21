/**
 * Formatting utilities for consistent display across the application
 */

/**
 * Format a number as EUR currency with Dutch locale
 * @param amount - The amount to format (can be null or undefined)
 * @returns Formatted currency string or '-' if amount is null/undefined
 *
 * @example
 * formatCurrency(1234.56) // "€ 1.234,56"
 * formatCurrency(null) // "-"
 */
export const formatCurrency = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined) return '-';
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount);
};

/**
 * Format a number as EUR currency (alias for formatCurrency)
 * Provided for backwards compatibility
 */
export const formatEuro = formatCurrency;
