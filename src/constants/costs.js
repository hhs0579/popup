/** 증정품 원가 (원) */
export const GIFT_COSTS = {
  'shower-glove': 2800,
  'soap-tray': 1600,
  'bath-soap-tray-set': 2600,
  guasha: 2800,
}

export function getGiftCost(giftId) {
  return GIFT_COSTS[giftId] ?? 0
}

export function buildRevenueSummary(groupSalesSummary, giftSummary) {
  const productRevenue = groupSalesSummary.reduce((sum, g) => sum + g.totalAmount, 0)
  const productCost = groupSalesSummary.reduce((sum, g) => sum + g.totalCost, 0)
  const giftCost = giftSummary.reduce((sum, g) => sum + g.totalCost, 0)
  const totalCost = productCost + giftCost
  const totalRevenue = productRevenue
  const grossProfit = totalRevenue - totalCost

  return {
    totalRevenue,
    productRevenue,
    productCost,
    giftCost,
    totalCost,
    grossProfit,
  }
}
