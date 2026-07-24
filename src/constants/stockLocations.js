export const STOCK_LOCATIONS = {
  company: { key: 'company', field: 'stockCompany', label: '사무실' },
  popup: { key: 'popup', field: 'stockPopup', label: '창고' },
  display: { key: 'display', field: 'stockDisplay', label: '매대' },
}

export const LOCATION_LIST = [
  STOCK_LOCATIONS.company,
  STOCK_LOCATIONS.popup,
  STOCK_LOCATIONS.display,
]

export function getLocationField(key) {
  return STOCK_LOCATIONS[key]?.field
}

export function getLocationLabel(key) {
  return STOCK_LOCATIONS[key]?.label || key || '-'
}

export function calcTotalStock(sku) {
  return (sku.stockCompany ?? 0) + (sku.stockPopup ?? 0) + (sku.stockDisplay ?? 0)
}

export function getStockSnapshot(sku) {
  const stockCompany = sku.stockCompany ?? 0
  const stockPopup = sku.stockPopup ?? 0
  const stockDisplay = sku.stockDisplay ?? 0
  return {
    stockCompany,
    stockPopup,
    stockDisplay,
    totalStock: stockCompany + stockPopup + stockDisplay,
  }
}

export function buildSkuStockUpdate(sku, updates) {
  const next = {
    stockCompany: updates.stockCompany ?? sku.stockCompany ?? 0,
    stockPopup: updates.stockPopup ?? sku.stockPopup ?? 0,
    stockDisplay: updates.stockDisplay ?? sku.stockDisplay ?? 0,
  }
  return {
    ...next,
    totalStock: next.stockCompany + next.stockPopup + next.stockDisplay,
  }
}
