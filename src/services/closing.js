import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '@/firebase/config'
import { getSalesByDate } from './sales'
import { getAllProductSkus } from './productSkus'
import { getAllGifts } from './gifts'
import { getStockLogsByDate } from './inventory'
import { calcTotalStock } from '@/constants/stockLocations'
import { PRODUCT_GROUP_META, isGroupSaleItem } from '@/constants/productSkuCatalog'
import { getGiftCost, buildRevenueSummary } from '@/constants/costs'

function getItemSkuId(item) {
  return item.skuId || item.productId
}

function buildSkuSummary(skus, activeSales) {
  const dayItems = activeSales.flatMap((s) => s.items || [])

  return skus.map((sku) => {
    const soldQuantity = dayItems
      .filter((i) => getItemSkuId(i) === sku.id)
      .reduce((sum, i) => sum + i.quantity, 0)
    const totalAmount = dayItems
      .filter((i) => getItemSkuId(i) === sku.id)
      .reduce((sum, i) => sum + i.amount, 0)

    return {
      skuId: sku.id,
      skuCode: sku.skuCode || sku.id,
      productGroupName: sku.productGroupName,
      scentName: sku.scentName || '',
      designName: sku.designName || '',
      displayName: sku.displayName,
      price: sku.price,
      soldQuantity,
      totalAmount,
      stockCompany: sku.stockCompany ?? 0,
      stockPopup: sku.stockPopup ?? 0,
      stockDisplay: sku.stockDisplay ?? 0,
      totalStock: calcTotalStock(sku),
      soldCount: sku.soldCount ?? 0,
      status: (sku.stockDisplay ?? 0) === 0 ? '품절' : (sku.stockDisplay ?? 0) <= 2 ? '부족' : '정상',
    }
  })
}

export function buildGroupSalesSummary(skus, activeSales) {
  const dayItems = activeSales.flatMap((s) => s.items || [])

  return PRODUCT_GROUP_META.map((meta) => {
    const groupSkus = skus.filter((s) => s.productGroupName === meta.productGroupName)
    const items = dayItems.filter(
      (i) =>
        isGroupSaleItem(i) &&
        (i.groupKey === meta.groupKey || i.productGroupName === meta.productGroupName),
    )

    const soldQuantity = items.reduce((sum, i) => sum + i.quantity, 0)
    const totalAmount = items.reduce((sum, i) => sum + i.amount, 0)
    const cost = meta.cost ?? 0

    return {
      groupKey: meta.groupKey,
      productGroupName: meta.productGroupName,
      skuCode: '',
      scentName: '',
      designName: '',
      displayName: meta.productGroupName,
      price: meta.price,
      cost,
      soldQuantity,
      totalAmount,
      totalCost: soldQuantity * cost,
      stockCompany: groupSkus.reduce((s, sku) => s + (sku.stockCompany ?? 0), 0),
      stockPopup: groupSkus.reduce((s, sku) => s + (sku.stockPopup ?? 0), 0),
      stockDisplay: groupSkus.reduce((s, sku) => s + (sku.stockDisplay ?? 0), 0),
      totalStock: groupSkus.reduce((s, sku) => s + calcTotalStock(sku), 0),
    }
  })
}

function buildGiftSummary(gifts, activeSales) {
  return gifts.map((g) => {
    const dayGifts = activeSales.flatMap((s) => s.gifts || [])
    const givenQuantity = dayGifts
      .filter((i) => i.giftId === g.id)
      .reduce((sum, i) => sum + i.quantity, 0)
    const cost = getGiftCost(g.id)

    return {
      giftId: g.id,
      id: g.id,
      name: g.name,
      conditionText: g.conditionText,
      givenQuantity,
      cost,
      totalCost: givenQuantity * cost,
      currentStock: g.currentStock,
      note: g.note || '',
    }
  })
}

export async function saveClosingReport({ date, memo, closedBy }) {
  const sales = (await getSalesByDate(date)).filter((s) => !s.isCanceled)
  const skus = await getAllProductSkus()
  const gifts = await getAllGifts()
  const stockLogs = await getStockLogsByDate(date)

  const skuSummary = buildSkuSummary(skus, sales)
  const groupSalesSummary = buildGroupSalesSummary(skus, sales)

  const giftSummary = buildGiftSummary(gifts, sales)
  const revenueSummary = buildRevenueSummary(groupSalesSummary, giftSummary)

  const totalSalesAmount = sales.reduce((sum, s) => sum + s.totalAmount, 0)
  const totalSalesQuantity = sales.reduce((sum, s) => sum + s.totalQuantity, 0)

  const stockSummary = {
    skus: skuSummary.map((s) => ({
      id: s.skuId,
      skuCode: s.skuCode,
      displayName: s.displayName,
      stockCompany: s.stockCompany,
      stockPopup: s.stockPopup,
      stockDisplay: s.stockDisplay,
      totalStock: s.totalStock,
    })),
    gifts: gifts.map((g) => ({
      id: g.id,
      name: g.name,
      currentStock: g.currentStock,
    })),
  }

  const reportId = date.replace(/-/g, '')
  const reportRef = doc(db, 'closingReports', reportId)

  await setDoc(reportRef, {
    id: reportId,
    date,
    totalSalesAmount,
    totalSalesQuantity,
    skuSummary,
    groupSalesSummary,
    productSummary: groupSalesSummary,
    giftSummary,
    revenueSummary,
    stockSummary,
    memo: memo || '',
    closedBy: closedBy.name,
    closedById: closedBy.uid,
    closedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  })

  return reportId
}

export async function getClosingReport(date) {
  const reportId = date.replace(/-/g, '')
  const snap = await getDocs(
    query(collection(db, 'closingReports'), where('id', '==', reportId)),
  )
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() }
}

export async function buildClosingData(date) {
  const sales = await getSalesByDate(date)
  const activeSales = sales.filter((s) => !s.isCanceled)
  const skus = await getAllProductSkus()
  const gifts = await getAllGifts()
  const stockLogs = await getStockLogsByDate(date)

  const skuSummary = buildSkuSummary(skus, activeSales)
  const groupSalesSummary = buildGroupSalesSummary(skus, activeSales)

  const giftSummary = buildGiftSummary(gifts, activeSales)
  const revenueSummary = buildRevenueSummary(groupSalesSummary, giftSummary)

  return {
    sales,
    activeSales,
    skuSummary,
    groupSalesSummary,
    productSummary: groupSalesSummary,
    giftSummary,
    revenueSummary,
    stockLogs,
    skus,
    gifts,
    totalSalesAmount: activeSales.reduce((sum, s) => sum + s.totalAmount, 0),
    totalSalesQuantity: activeSales.reduce((sum, s) => sum + s.totalQuantity, 0),
  }
}
