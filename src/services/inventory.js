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
  getLocationField,
  getStockSnapshot,
} from '@/constants/stockLocations'
import { getGiftStockSnapshot, buildGiftStockPayload } from './gifts'

const COLLECTION = 'stockLogs'

export function subscribeStockLogs(callback, options = {}) {
  let q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'))

  if (options.date) {
    const start = Timestamp.fromDate(startOfDay(new Date(options.date)))
    const end = Timestamp.fromDate(endOfDay(new Date(options.date)))
    q = query(
      collection(db, COLLECTION),
      where('createdAt', '>=', start),
      where('createdAt', '<=', end),
      orderBy('createdAt', 'desc'),
    )
  }

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    callback(items)
  })
}

export async function getStockLogsByDate(dateStr) {
  const start = Timestamp.fromDate(startOfDay(new Date(dateStr)))
  const end = Timestamp.fromDate(endOfDay(new Date(dateStr)))
  const q = query(
    collection(db, COLLECTION),
    where('createdAt', '>=', start),
    where('createdAt', '<=', end),
    orderBy('createdAt', 'desc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

function buildSkuLog(sku, before, after, changeType, extra) {
  return {
    itemType: 'sku',
    skuId: sku.id,
    skuCode: sku.skuCode || sku.id,
    displayName: sku.displayName,
    productGroupName: sku.productGroupName,
    scentName: sku.scentName || '',
    designName: sku.designName || '',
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

/** SKU 위치별 재고를 숫자로 직접 설정 */
export async function setSkuStock({
  skuId,
  stockCompany,
  stockPopup,
  stockDisplay,
  reason,
  user,
}) {
  const values = [stockCompany, stockPopup, stockDisplay]
  if (values.some((v) => v < 0 || !Number.isFinite(v))) {
    throw new Error('재고는 0 이상의 숫자여야 합니다.')
  }

  const adjustReason = reason?.trim() || '재고 조정'
  const skuRef = doc(db, 'productSkus', skuId)
  const now = serverTimestamp()

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(skuRef)
    if (!snap.exists()) throw new Error('SKU를 찾을 수 없습니다.')

    const data = snap.data()
    const before = getStockSnapshot(data)
    const stockUpdate = buildSkuStockUpdate(data, {
      stockCompany,
      stockPopup,
      stockDisplay,
    })
    const after = getStockSnapshot({ ...data, ...stockUpdate })

    if (
      before.stockCompany === after.stockCompany &&
      before.stockPopup === after.stockPopup &&
      before.stockDisplay === after.stockDisplay
    ) {
      throw new Error('변경된 재고가 없습니다.')
    }

    transaction.update(skuRef, { ...stockUpdate, updatedAt: now })

    const logRef = doc(collection(db, COLLECTION))
    transaction.set(logRef, {
      id: logRef.id,
      createdAt: now,
      ...buildSkuLog(data, before, after, 'adjust', {
        locationFrom: null,
        locationTo: null,
        quantityChange: after.totalStock - before.totalStock,
        reason: adjustReason,
        userId: user.uid,
        userName: user.name,
      }),
    })
  })
}

function buildGiftLog(gift, before, after, changeType, extra) {
  return {
    itemType: 'gift',
    skuId: gift.id,
    displayName: gift.name,
    productGroupName: '증정품',
    scentName: '',
    designName: gift.name,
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

/** 증정품 위치별 재고를 숫자로 직접 설정 */
export async function setGiftStockLocations({
  giftId,
  stockCompany,
  stockPopup,
  stockDisplay,
  reason,
  user,
}) {
  const values = [stockCompany, stockPopup, stockDisplay]
  if (values.some((v) => v < 0 || !Number.isFinite(v))) {
    throw new Error('재고는 0 이상의 숫자여야 합니다.')
  }

  const adjustReason = reason?.trim() || '재고 조정'
  const giftRef = doc(db, 'gifts', giftId)
  const now = serverTimestamp()

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(giftRef)
    if (!snap.exists()) throw new Error('증정품을 찾을 수 없습니다.')

    const data = { id: giftId, ...snap.data() }
    const before = getGiftStockSnapshot(data)
    const stockPayload = buildGiftStockPayload(data, {
      stockCompany,
      stockPopup,
      stockDisplay,
    })
    const after = getStockSnapshot({ ...data, ...stockPayload })

    if (
      before.stockCompany === after.stockCompany &&
      before.stockPopup === after.stockPopup &&
      before.stockDisplay === after.stockDisplay
    ) {
      throw new Error('변경된 재고가 없습니다.')
    }

    transaction.update(giftRef, { ...stockPayload, updatedAt: now })

    const logRef = doc(collection(db, COLLECTION))
    transaction.set(logRef, {
      id: logRef.id,
      createdAt: now,
      ...buildGiftLog(data, before, after, 'adjust', {
        locationFrom: null,
        locationTo: null,
        quantityChange: after.totalStock - before.totalStock,
        reason: adjustReason,
        userId: user.uid,
        userName: user.name,
      }),
    })
  })
}

/** 증정품 위치별 재고 조정 */
export async function adjustGiftStock({
  giftId,
  location,
  newQuantity,
  reason,
  user,
}) {
  const adjustReason = reason?.trim() || '재고 조정'
  if (newQuantity < 0) throw new Error('재고는 0 이상이어야 합니다.')

  const field = getLocationField(location)
  if (!field) throw new Error('유효하지 않은 재고 위치입니다.')

  const giftRef = doc(db, 'gifts', giftId)
  const now = serverTimestamp()

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(giftRef)
    if (!snap.exists()) throw new Error('증정품을 찾을 수 없습니다.')

    const data = { id: giftId, ...snap.data() }
    const before = getGiftStockSnapshot(data)
    const current = data[field] ?? 0

    if (current === newQuantity) {
      throw new Error('재고 변경이 없습니다.')
    }

    const stockPayload = buildGiftStockPayload(data, { [field]: newQuantity })
    const after = getStockSnapshot({ ...data, ...stockPayload })

    transaction.update(giftRef, { ...stockPayload, updatedAt: now })

    const logRef = doc(collection(db, COLLECTION))
    transaction.set(logRef, {
      id: logRef.id,
      createdAt: now,
      ...buildGiftLog(data, before, after, 'adjust', {
        locationFrom: location,
        locationTo: location,
        quantityChange: newQuantity - current,
        reason: adjustReason,
        userId: user.uid,
        userName: user.name,
      }),
    })
  })
}

/** @deprecated adjustGiftStock 사용 */
export async function setGiftStock({ giftId, currentStock, user }) {
  const gifts = await import('./gifts').then((m) => m.getAllGifts())
  const gift = gifts.find((g) => g.id === giftId)
  if (!gift) throw new Error('증정품을 찾을 수 없습니다.')
  await adjustGiftStock({
    giftId,
    location: 'display',
    newQuantity: currentStock,
    reason: '수동 조정',
    user,
  })
}

export async function adjustSkuStock({
  skuId,
  location,
  newQuantity,
  reason,
  user,
}) {
  const adjustReason = reason?.trim() || '재고 조정'
  if (newQuantity < 0) throw new Error('재고는 0 이상이어야 합니다.')

  const field = getLocationField(location)
  if (!field) throw new Error('유효하지 않은 재고 위치입니다.')

  const skuRef = doc(db, 'productSkus', skuId)
  const now = serverTimestamp()

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(skuRef)
    if (!snap.exists()) throw new Error('SKU를 찾을 수 없습니다.')

    const data = snap.data()
    const before = getStockSnapshot(data)
    const current = data[field] ?? 0

    if (current === newQuantity) {
      throw new Error('재고 변경이 없습니다.')
    }

    const stockUpdate = buildSkuStockUpdate(data, { [field]: newQuantity })
    const after = getStockSnapshot({ ...data, ...stockUpdate })

    transaction.update(skuRef, { ...stockUpdate, updatedAt: now })

    const logRef = doc(collection(db, COLLECTION))
    transaction.set(logRef, {
      id: logRef.id,
      createdAt: now,
      ...buildSkuLog(data, before, after, 'adjust', {
        locationFrom: location,
        locationTo: location,
        quantityChange: newQuantity - current,
        reason: adjustReason,
        userId: user.uid,
        userName: user.name,
      }),
    })
  })
}

/** 증정품 입고 추가 (매대) */
export async function addGiftStock({ giftId, quantity, reason, user }) {
  if (quantity <= 0) throw new Error('입고 수량은 1 이상이어야 합니다.')

  const giftRef = doc(db, 'gifts', giftId)
  const now = serverTimestamp()

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(giftRef)
    if (!snap.exists()) throw new Error('증정품을 찾을 수 없습니다.')

    const data = { id: giftId, ...snap.data() }
    const before = getGiftStockSnapshot(data)
    const stockPayload = buildGiftStockPayload(data, {
      stockDisplay: before.stockDisplay + quantity,
    })
    const after = getStockSnapshot({ ...data, ...stockPayload })

    transaction.update(giftRef, { ...stockPayload, updatedAt: now })

    const logRef = doc(collection(db, COLLECTION))
    transaction.set(logRef, {
      id: logRef.id,
      createdAt: now,
      ...buildGiftLog(data, before, after, 'add', {
        locationTo: 'display',
        quantityChange: quantity,
        reason,
        userId: user.uid,
        userName: user.name,
      }),
    })
  })
}
