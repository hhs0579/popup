import { doc, setDoc, getDoc, serverTimestamp, collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '@/firebase/config'
import { createProductSku, getAllProductSkus, updateProductSku } from './productSkus'
import { createGift, updateGift, resolveGiftStock } from './gifts'
import { buildInitialSkus, PRODUCT_GROUP_META, getCatalogSkuCodes } from '@/constants/productSkuCatalog'
import { getStockSnapshot } from '@/constants/stockLocations'

function giftWithStock(gift) {
  const stockDisplay = gift.initialStock ?? gift.currentStock ?? 0
  return {
    ...gift,
    stockCompany: 0,
    stockPopup: 0,
    stockDisplay,
    totalStock: stockDisplay,
    currentStock: stockDisplay,
  }
}

const INITIAL_GIFTS = [
  giftWithStock({
    id: 'pouch',
    name: '파우치',
    imagePath: '/images/gifts/pouch.png',
    conditionText: '일 5명 선착순 한정',
    initialStock: 50,
    currentStock: 50,
    givenCount: 0,
    note: '일 5명 선착순 한정',
    isActive: true,
  }),
  giftWithStock({
    id: 'shower-glove',
    name: '샤워글러브',
    imagePath: '/images/gifts/shower-glove.png',
    conditionText: '1만 원 이상 구매 시 2가지 랜덤',
    initialStock: 100,
    currentStock: 100,
    givenCount: 0,
    note: '',
    isActive: true,
  }),
  giftWithStock({
    id: 'soap-tray',
    name: '사각비누받침',
    imagePath: '/images/gifts/soap-tray.png',
    conditionText: '3만 원 이상 구매 시 2가지 랜덤',
    initialStock: 100,
    currentStock: 100,
    givenCount: 0,
    note: '',
    isActive: true,
  }),
  giftWithStock({
    id: 'guasha',
    name: '괄사',
    imagePath: '/images/gifts/guasha.png',
    conditionText: '팝업미션3종완료',
    initialStock: 50,
    currentStock: 50,
    givenCount: 0,
    note: '',
    isActive: true,
  }),
  giftWithStock({
    id: 'bath-soap-tray-set',
    name: '욕조비누받침 set',
    imagePath: '/images/gifts/bath-soap-tray-set.png',
    conditionText: '7만 원 이상 구매 시',
    initialStock: 100,
    currentStock: 100,
    givenCount: 0,
    note: '100개 한정',
    isActive: true,
  }),
]

function buildSkuStockLog(sku, changeType, reason, extra = {}) {
  const snap = getStockSnapshot(sku)
  return {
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
    beforeStockCompany: snap.stockCompany,
    afterStockCompany: extra.afterStockCompany ?? snap.stockCompany,
    beforeStockPopup: snap.stockPopup,
    afterStockPopup: extra.afterStockPopup ?? snap.stockPopup,
    beforeStockDisplay: snap.stockDisplay,
    afterStockDisplay: extra.afterStockDisplay ?? snap.stockDisplay,
    beforeTotalStock: snap.totalStock,
    afterTotalStock: extra.afterTotalStock ?? snap.totalStock,
    reason,
    userId: extra.userId ?? 'system',
    userName: extra.userName ?? '시스템',
  }
}

export async function syncSkuPrices() {
  const priceMap = Object.fromEntries(
    PRODUCT_GROUP_META.map((g) => [g.productGroupName, g.price]),
  )
  const skus = await getAllProductSkus()
  let updated = 0

  for (const sku of skus) {
    const price = priceMap[sku.productGroupName]
    if (price != null && sku.price !== price) {
      await updateProductSku(sku.id, { price })
      updated++
    }
  }

  return updated
}

export async function syncGiftStocks() {
  const snap = await getDocs(query(collection(db, 'gifts'), orderBy('name')))
  let updated = 0

  for (const d of snap.docs) {
    const data = d.data()
    const needsMigration =
      data.stockCompany == null && data.stockPopup == null && data.stockDisplay == null
    if (!needsMigration) continue

    const stock = resolveGiftStock(data)
    await updateGift(d.id, stock)
    updated++
  }

  return updated
}

export async function syncGiftConditions() {
  const conditionMap = Object.fromEntries(
    INITIAL_GIFTS.map((g) => [g.id, g.conditionText]),
  )
  const snap = await getDocs(query(collection(db, 'gifts'), orderBy('name')))
  let updated = 0

  for (const d of snap.docs) {
    const conditionText = conditionMap[d.id]
    if (conditionText && d.data().conditionText !== conditionText) {
      await updateGift(d.id, { conditionText })
      updated++
    }
  }

  return updated
}

export async function syncRemovedCatalogSkus() {
  const catalogCodes = getCatalogSkuCodes()
  const snap = await getDocs(query(collection(db, 'productSkus'), orderBy('sortOrder')))
  let updated = 0

  for (const d of snap.docs) {
    const code = String(d.data().skuCode || d.id || '').trim()
    if (!code || catalogCodes.has(code)) continue
    if (d.data().isActive === false) continue
    await updateProductSku(d.id, { isActive: false })
    updated++
  }

  return updated
}

export async function seedInitialData() {
  const results = { skus: 0, gifts: 0, pricesUpdated: 0, giftsStockUpdated: 0, giftsConditionsUpdated: 0, catalogSkusDeactivated: 0, skipped: [] }
  const initialSkus = buildInitialSkus()

  for (const sku of initialSkus) {
    const ref = doc(db, 'productSkus', sku.id)
    const existing = await getDoc(ref)
    if (existing.exists()) {
      results.skipped.push(`SKU: ${sku.displayName}`)
      continue
    }
    await createProductSku(sku)

    const logRef = doc(db, 'stockLogs', `initial-sku-${sku.id}`)
    await setDoc(logRef, {
      id: logRef.id,
      createdAt: serverTimestamp(),
      itemType: 'sku',
      ...buildSkuStockLog(sku, 'initial', '초기 데이터 등록', {
        quantityChange: sku.stockCompany,
        afterStockCompany: sku.stockCompany,
        afterTotalStock: sku.totalStock,
      }),
    })
    results.skus++
  }

  for (const gift of INITIAL_GIFTS) {
    const ref = doc(db, 'gifts', gift.id)
    const existing = await getDoc(ref)
    if (existing.exists()) {
      results.skipped.push(`증정품: ${gift.name}`)
      continue
    }
    await createGift(gift)

    const logRef = doc(db, 'stockLogs', `initial-gift-${gift.id}`)
    await setDoc(logRef, {
      id: logRef.id,
      createdAt: serverTimestamp(),
      itemType: 'gift',
      skuId: gift.id,
      displayName: gift.name,
      productGroupName: '증정품',
      optionName: gift.name,
      changeType: 'initial',
      locationFrom: null,
      locationTo: null,
      quantityChange: gift.initialStock,
      beforeStockCompany: 0,
      afterStockCompany: 0,
      beforeStockPopup: 0,
      afterStockPopup: 0,
      beforeStockDisplay: 0,
      afterStockDisplay: gift.initialStock,
      beforeTotalStock: 0,
      afterTotalStock: gift.initialStock,
      reason: '초기 데이터 등록',
      userId: 'system',
      userName: '시스템',
    })
    results.gifts++
  }

  results.pricesUpdated = await syncSkuPrices()
  results.giftsStockUpdated = await syncGiftStocks()
  results.giftsConditionsUpdated = await syncGiftConditions()
  results.catalogSkusDeactivated = await syncRemovedCatalogSkus()

  return results
}

export { INITIAL_GIFTS, buildInitialSkus }
