import {
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  where,
  getDocs,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'
import { db } from '@/firebase/config'
import { startOfDay, endOfDay } from '@/utils/date'
import {
  buildSkuStockUpdate,
  getStockSnapshot,
} from '@/constants/stockLocations'
import { isGroupSaleItem } from '@/constants/productSkuCatalog'
import { getGiftStockSnapshot, buildGiftStockPayload } from './gifts'
import { getGiftMaxPerSale, getGiftRule, countPouchGivenToday } from '@/utils/giftRules'
import { toDateInputValue } from '@/utils/date'

const COLLECTION = 'sales'

export function subscribeSales(callback, options = {}) {
  let q = query(collection(db, COLLECTION), orderBy('soldAt', 'desc'))

  if (options.date) {
    const start = Timestamp.fromDate(startOfDay(new Date(options.date)))
    const end = Timestamp.fromDate(endOfDay(new Date(options.date)))
    q = query(
      collection(db, COLLECTION),
      where('soldAt', '>=', start),
      where('soldAt', '<=', end),
      orderBy('soldAt', 'desc'),
    )
  }

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    callback(items)
  })
}

export async function getSalesByDate(dateStr) {
  const start = Timestamp.fromDate(startOfDay(new Date(dateStr)))
  const end = Timestamp.fromDate(endOfDay(new Date(dateStr)))
  const q = query(
    collection(db, COLLECTION),
    where('soldAt', '>=', start),
    where('soldAt', '<=', end),
    orderBy('soldAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

function buildSkuLogBase(data, before, after, changeType, extra) {
  return {
    itemType: 'sku',
    skuId: data.id || extra.skuId,
    skuCode: data.skuCode || extra.skuCode || data.id,
    displayName: data.displayName,
    productGroupName: data.productGroupName,
    scentName: data.scentName || '',
    designName: data.designName || '',
    changeType,
    locationFrom: extra.locationFrom ?? null,
    locationTo: extra.locationTo ?? null,
    quantityChange: extra.quantityChange ?? 0,
    beforeStockCompany: before.stockCompany,
    afterStockCompany: after.stockCompany,
    beforeStockPopup: before.stockPopup,
    afterStockPopup: after.stockPopup,
    beforeStockDisplay: before.stockDisplay,
    afterStockDisplay: after.stockDisplay,
    beforeTotalStock: before.totalStock,
    afterTotalStock: after.totalStock,
    reason: extra.reason,
    userId: extra.userId,
    userName: extra.userName,
  }
}

function buildGiftLogBase(gift, before, after, changeType, extra) {
  return {
    itemType: 'gift',
    skuId: gift.giftId || gift.id,
    displayName: gift.giftName || gift.name,
    productGroupName: '증정품',
    scentName: '',
    designName: gift.giftName || gift.name,
    changeType,
    locationFrom: extra.locationFrom ?? null,
    locationTo: extra.locationTo ?? null,
    quantityChange: extra.quantityChange ?? 0,
    beforeStockCompany: before.stockCompany,
    afterStockCompany: after.stockCompany,
    beforeStockPopup: before.stockPopup,
    afterStockPopup: after.stockPopup,
    beforeStockDisplay: before.stockDisplay,
    afterStockDisplay: after.stockDisplay,
    beforeTotalStock: before.totalStock,
    afterTotalStock: after.totalStock,
    reason: extra.reason,
    userId: extra.userId,
    userName: extra.userName,
  }
}

function getItemSkuId(item) {
  return item.skuId || item.productId
}

function applySkuDisplaySale(transaction, { ref, data, quantity, amount, saleRef, seller, now }) {
  const before = getStockSnapshot(data)
  const newDisplay = before.stockDisplay - quantity

  if (newDisplay < 0) {
    throw new Error(
      `${data.displayName} 매대 재고가 부족합니다. (현재: ${before.stockDisplay})`,
    )
  }

  const stockUpdate = buildSkuStockUpdate(data, { stockDisplay: newDisplay })
  const after = getStockSnapshot({ ...data, ...stockUpdate })

  transaction.update(ref, {
    ...stockUpdate,
    soldCount: (data.soldCount ?? 0) + quantity,
    totalSalesAmount: (data.totalSalesAmount ?? 0) + amount,
    updatedAt: now,
  })

  const logRef = doc(collection(db, 'stockLogs'))
  transaction.set(logRef, {
    id: logRef.id,
    createdAt: now,
    ...buildSkuLogBase(data, before, after, 'sale', {
      locationFrom: 'display',
      locationTo: null,
      quantityChange: -quantity,
      reason: `판매 등록 (${saleRef.id})`,
      userId: seller.uid,
      userName: seller.name,
    }),
  })

  return { ...data, ...stockUpdate }
}

function restoreSkuDisplayStock(transaction, { ref, data, quantity, amount, reason, admin, now }) {
  const before = getStockSnapshot(data)
  const stockUpdate = buildSkuStockUpdate(data, {
    stockDisplay: before.stockDisplay + quantity,
  })
  const after = getStockSnapshot({ ...data, ...stockUpdate })

  transaction.update(ref, {
    ...stockUpdate,
    soldCount: Math.max(0, (data.soldCount ?? 0) - quantity),
    totalSalesAmount: Math.max(0, (data.totalSalesAmount ?? 0) - amount),
    updatedAt: now,
  })

  const logRef = doc(collection(db, 'stockLogs'))
  transaction.set(logRef, {
    id: logRef.id,
    createdAt: now,
    ...buildSkuLogBase(data, before, after, 'cancel', {
      locationFrom: null,
      locationTo: 'display',
      quantityChange: quantity,
      reason,
      userId: admin.uid,
      userName: admin.name,
    }),
  })
}

export async function registerSale({ items, gifts, memo, seller }) {
  const saleRef = doc(collection(db, COLLECTION))
  const now = serverTimestamp()

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalAmount = items.reduce((sum, i) => sum + i.amount, 0)

  const giftQuantity = (gifts || []).reduce((sum, g) => sum + (g.quantity || 0), 0)

  if (totalQuantity === 0 && giftQuantity === 0) {
    throw new Error('판매할 상품 또는 증정품을 선택해주세요.')
  }

  for (const gift of gifts || []) {
    const maxPerSale = getGiftMaxPerSale(gift.giftId)
    if (maxPerSale != null && gift.quantity > maxPerSale) {
      throw new Error(`${gift.giftName}은(는) 1회 증정 시 ${maxPerSale}개까지만 가능합니다.`)
    }
  }

  const pouchGift = (gifts || []).find((g) => g.giftId === 'pouch' && g.quantity > 0)
  if (pouchGift) {
    const todaySales = await getSalesByDate(toDateInputValue(new Date()))
    const givenToday = countPouchGivenToday(todaySales)
    const dailyLimit = getGiftRule('pouch')?.dailyLimit ?? 5
    const remainingToday = dailyLimit - givenToday
    if (pouchGift.quantity > remainingToday) {
      throw new Error(
        remainingToday <= 0
          ? '파우치 일일 증정 한도(5명)가 소진되었습니다.'
          : `파우치는 오늘 ${remainingToday}개 더 증정 가능합니다.`,
      )
    }
  }

  await runTransaction(db, async (transaction) => {
    const skuItems = items.filter((i) => !isGroupSaleItem(i))
    const skuState = new Map()
    const giftReads = []

    // 1) 모든 read 먼저
    for (const item of skuItems) {
      const skuId = getItemSkuId(item)
      if (!skuId) throw new Error('SKU 정보가 없습니다.')

      const ref = doc(db, 'productSkus', skuId)
      const snap = await transaction.get(ref)
      if (!snap.exists()) {
        throw new Error(`SKU를 찾을 수 없습니다: ${item.displayName || skuId}`)
      }
      skuState.set(skuId, { ref, data: { id: skuId, ...snap.data() } })
    }

    for (const gift of gifts) {
      if (gift.quantity <= 0) continue
      const ref = doc(db, 'gifts', gift.giftId)
      const snap = await transaction.get(ref)
      if (!snap.exists()) {
        throw new Error(`증정품을 찾을 수 없습니다: ${gift.giftName}`)
      }
      giftReads.push({
        ref,
        gift,
        data: { id: gift.giftId, ...snap.data() },
      })
    }

    // 2) 모든 write
    for (const item of skuItems) {
      const skuId = getItemSkuId(item)
      const entry = skuState.get(skuId)
      applySkuDisplaySale(transaction, {
        ref: entry.ref,
        data: entry.data,
        quantity: item.quantity,
        amount: item.amount,
        saleRef,
        seller,
        now,
      })
    }

    for (const { ref, gift, data } of giftReads) {
      const before = getGiftStockSnapshot(data)
      const newDisplay = before.stockDisplay - gift.quantity
      if (newDisplay < 0) {
        throw new Error(
          `${gift.giftName} 매대 재고가 부족합니다. (현재: ${before.stockDisplay})`,
        )
      }

      const stockPayload = buildGiftStockPayload(data, { stockDisplay: newDisplay })
      const after = getStockSnapshot({ ...data, ...stockPayload })

      transaction.update(ref, {
        ...stockPayload,
        givenCount: (data.givenCount ?? 0) + gift.quantity,
        updatedAt: now,
      })

      const logRef = doc(collection(db, 'stockLogs'))
      transaction.set(logRef, {
        id: logRef.id,
        createdAt: now,
        ...buildGiftLogBase(data, before, after, 'gift', {
          locationFrom: 'display',
          quantityChange: -gift.quantity,
          reason: `증정 지급 (${saleRef.id})`,
          userId: seller.uid,
          userName: seller.name,
        }),
      })
    }

    transaction.set(saleRef, {
      id: saleRef.id,
      soldAt: now,
      sellerId: seller.uid,
      sellerName: seller.name,
      items,
      gifts: gifts.filter((g) => g.quantity > 0),
      totalQuantity,
      totalAmount,
      memo: memo || '',
      isCanceled: false,
      canceledAt: null,
      cancelReason: '',
      createdAt: now,
      updatedAt: now,
    })
  })

  return saleRef.id
}

export async function cancelSale(saleId, reason, admin) {
  const saleRef = doc(db, COLLECTION, saleId)
  const now = serverTimestamp()

  await runTransaction(db, async (transaction) => {
    const saleSnap = await transaction.get(saleRef)
    if (!saleSnap.exists()) {
      throw new Error('판매 내역을 찾을 수 없습니다.')
    }

    const sale = saleSnap.data()
    if (sale.isCanceled) {
      throw new Error('이미 취소된 판매입니다.')
    }

    const skuRestores = []
    for (const item of sale.items || []) {
      if (isGroupSaleItem(item)) continue

      const skuId = getItemSkuId(item)
      if (!skuId) continue

      const ref = doc(db, 'productSkus', skuId)
      const snap = await transaction.get(ref)
      if (!snap.exists()) continue

      skuRestores.push({
        ref,
        data: { id: skuId, ...snap.data() },
        quantity: item.quantity,
        amount: item.amount,
      })
    }

    const giftRestores = []
    for (const gift of sale.gifts || []) {
      const ref = doc(db, 'gifts', gift.giftId)
      const snap = await transaction.get(ref)
      if (!snap.exists()) continue

      giftRestores.push({
        ref,
        gift,
        data: { id: gift.giftId, ...snap.data() },
      })
    }

    for (const { ref, data, quantity, amount } of skuRestores) {
      restoreSkuDisplayStock(transaction, {
        ref,
        data,
        quantity,
        amount,
        reason: `판매 취소: ${reason}`,
        admin,
        now,
      })
    }

    for (const { ref, gift, data } of giftRestores) {
      const before = getGiftStockSnapshot(data)
      const stockPayload = buildGiftStockPayload(data, {
        stockDisplay: before.stockDisplay + gift.quantity,
      })
      const after = getStockSnapshot({ ...data, ...stockPayload })

      transaction.update(ref, {
        ...stockPayload,
        givenCount: Math.max(0, (data.givenCount ?? 0) - gift.quantity),
        updatedAt: now,
      })

      const logRef = doc(collection(db, 'stockLogs'))
      transaction.set(logRef, {
        id: logRef.id,
        createdAt: now,
        ...buildGiftLogBase(data, before, after, 'cancel', {
          locationTo: 'display',
          quantityChange: gift.quantity,
          reason: `판매 취소: ${reason}`,
          userId: admin.uid,
          userName: admin.name,
        }),
      })
    }

    transaction.update(saleRef, {
      isCanceled: true,
      canceledAt: now,
      cancelReason: reason,
      updatedAt: now,
    })
  })
}
