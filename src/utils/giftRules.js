const GIFT_RULES = {
  pouch: {
    minAmount: 0,
    info: '일 5명 선착순 한정 (1회 최대 5개)',
    dailyLimit: 5,
    maxPerSale: 5,
  },
  'shower-glove': {
    minAmount: 10000,
    info: '1만 원 이상 구매 시 2가지 랜덤',
  },
  'soap-tray': {
    minAmount: 30000,
    info: '3만 원 이상 구매 시 2가지 랜덤',
  },
  guasha: {
    type: 'mission',
    info: '팝업미션3종완료',
  },
  'bath-soap-tray-set': {
    minAmount: 70000,
    info: '7만 원 이상 구매 시',
  },
}

const PURCHASE_GIFT_ORDER = [
  'shower-glove',
  'soap-tray',
  'bath-soap-tray-set',
]

export function getGiftRule(giftId) {
  return GIFT_RULES[giftId] || null
}

export function getGiftMaxPerSale(giftId) {
  const max = getGiftRule(giftId)?.maxPerSale
  return max != null ? max : null
}

/** 판매 화면에서 선택 가능한 최대 수량 (재고·일일 한도·1회 한도 반영) */
export function getGiftSelectableMax(gift, pouchGivenToday = 0) {
  const stock = gift.stockDisplay ?? gift.currentStock ?? 0
  const rule = getGiftRule(gift.id)
  const perSaleMax = rule?.maxPerSale

  if (gift.id === 'pouch') {
    const dailyLimit = rule?.dailyLimit ?? 5
    const remainingToday = Math.max(0, dailyLimit - pouchGivenToday)
    const limits = [stock, remainingToday]
    if (perSaleMax != null) limits.push(perSaleMax)
    return Math.min(...limits)
  }

  if (perSaleMax != null) return Math.min(perSaleMax, stock)
  return stock
}

function sortByOrder(gifts, order) {
  const orderMap = Object.fromEntries(order.map((id, index) => [id, index]))
  return [...gifts].sort((a, b) => (orderMap[a.id] ?? 99) - (orderMap[b.id] ?? 99))
}

function mapGiftEligibility(gift, totalAmount, pouchGivenToday) {
  const rule = getGiftRule(gift.id)
  const hasStock = (gift.stockDisplay ?? gift.currentStock ?? 0) > 0
  let eligible = false
  let info = gift.conditionText || rule?.info || ''

  if (gift.id === 'pouch') {
    const underDailyLimit = pouchGivenToday < (rule?.dailyLimit ?? 5)
    eligible = totalAmount > 0 && hasStock && underDailyLimit
    if (!underDailyLimit) {
      info = `${info} (오늘 한도 소진)`
    }
  } else if (rule?.type === 'mission') {
    eligible = hasStock
    info = gift.conditionText || rule.info || ''
  } else if (rule) {
    eligible = totalAmount >= rule.minAmount && hasStock
  }

  return {
    ...gift,
    eligible,
    info,
    outOfStock: !hasStock,
  }
}

/** 판매 입력용: 구매 연동 증정품 + 미션(괄사) 분리 */
export function getGiftsForSalesView(gifts, totalAmount, pouchGivenToday = 0) {
  const active = gifts.filter((g) => g.isActive !== false)
  const mapped = active.map((gift) => mapGiftEligibility(gift, totalAmount, pouchGivenToday))

  const pouch = mapped.find((g) => g.id === 'pouch')
  const guasha = mapped.find((g) => g.id === 'guasha')
  const purchaseOthers = mapped.filter((g) => g.id !== 'pouch' && g.id !== 'guasha')

  const purchaseGifts = []
  const pouchDailyLimit = getGiftRule('pouch')?.dailyLimit ?? 5
  if (pouch && pouchGivenToday < pouchDailyLimit) {
    purchaseGifts.push(pouch)
  }
  purchaseGifts.push(...sortByOrder(purchaseOthers, PURCHASE_GIFT_ORDER))

  const missionGifts = guasha ? [guasha] : []

  return {
    purchaseGifts,
    missionGifts,
    hasGifts: purchaseGifts.length > 0 || missionGifts.length > 0,
  }
}

/** @deprecated getGiftsForSalesView 사용 */
export function getEligibleGifts(gifts, totalAmount, pouchGivenToday = 0) {
  const { purchaseGifts, missionGifts } = getGiftsForSalesView(gifts, totalAmount, pouchGivenToday)
  return [...purchaseGifts, ...missionGifts]
}

export function countPouchGivenToday(sales) {
  return sales
    .filter((s) => !s.isCanceled)
    .reduce((sum, sale) => {
      const pouch = (sale.gifts || []).find((g) => g.giftId === 'pouch')
      return sum + (pouch?.quantity || 0)
    }, 0)
}
