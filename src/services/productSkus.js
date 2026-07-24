import {
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  setDoc,
  updateDoc,
  serverTimestamp,
  getDocs,
} from 'firebase/firestore'
import { db } from '@/firebase/config'
import { calcTotalStock } from '@/constants/stockLocations'
import { filterValidSkus, getSkuImagePath, getCatalogGroupPrice } from '@/constants/productSkuCatalog'

const COLLECTION = 'productSkus'

function toSkuList(docs) {
  return filterValidSkus(docs.map((d) => normalizeSku({ id: d.id, ...d.data() })))
}

export function subscribeProductSkus(callback) {
  const q = query(collection(db, COLLECTION), orderBy('sortOrder'))
  return onSnapshot(q, (snap) => {
    callback(toSkuList(snap.docs))
  })
}

export async function getAllProductSkus() {
  const snap = await getDocs(query(collection(db, COLLECTION), orderBy('sortOrder')))
  return toSkuList(snap.docs)
}

export function normalizeSku(sku) {
  const totalStock = calcTotalStock(sku)
  const imagePath =
    sku.skuCode &&
    (String(sku.imagePath || '').includes('쿠팡_') || sku.skuCode === 'COTE001')
      ? getSkuImagePath(sku.skuCode)
      : sku.imagePath
  const catalogPrice = getCatalogGroupPrice(sku.productGroupName)
  return {
    ...sku,
    imagePath,
    totalStock,
    price: catalogPrice ?? sku.price,
  }
}

export async function createProductSku(data) {
  const id = data.id || doc(collection(db, COLLECTION)).id
  const stock = {
    stockCompany: data.stockCompany ?? 0,
    stockPopup: data.stockPopup ?? 0,
    stockDisplay: data.stockDisplay ?? 0,
  }
  await setDoc(doc(db, COLLECTION, id), {
    ...data,
    ...stock,
    id,
    totalStock: calcTotalStock(stock),
    soldCount: data.soldCount ?? 0,
    totalSalesAmount: data.totalSalesAmount ?? 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return id
}

export async function updateProductSku(id, data) {
  const payload = { ...data, updatedAt: serverTimestamp() }
  if (
    'stockCompany' in data ||
    'stockPopup' in data ||
    'stockDisplay' in data
  ) {
    const stockCompany = data.stockCompany ?? 0
    const stockPopup = data.stockPopup ?? 0
    const stockDisplay = data.stockDisplay ?? 0
    payload.totalStock = stockCompany + stockPopup + stockDisplay
  }
  await updateDoc(doc(db, COLLECTION, id), payload)
}
