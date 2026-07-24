export function formatCurrency(amount) {
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

export function formatNumber(value) {
  return new Intl.NumberFormat('ko-KR').format(value || 0)
}
