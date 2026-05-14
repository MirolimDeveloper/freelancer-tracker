// Считаем итоги по строкам счета.
// Вынесено в отдельный файл, чтобы можно было тестировать.
export function calcInvoiceTotals(items, taxRate) {
  const subtotal = items.reduce((sum, item) => {
    const q = Number(item.quantity) || 0;
    const r = Number(item.rate) || 0;
    return sum + q * r;
  }, 0);
  const tax = subtotal * (Number(taxRate) || 0);
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

export function formatHours(minutes) {
  const h = minutes / 60;
  return Math.round(h * 10) / 10;
}
