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
import {
  calcTotalStock,
  getStockSnapshot,
  buildSkuStockUpdate,
} from '@/constants/stockLocations'

const COLLECTION = 'gifts'

export function resolveGiftStock(gift) {
  const hasLocation =
    gift.stockCompany != null || gift.stockPopup != null || gift.stockDisplay != null
  const stockCompany = gift.stockCompany ?? 0
  const stockPopup = gift.stockPopup ?? 0
  let stockDisplay = gift.stockDisplay ?? 0
  if (!hasLocation) {
    stockDisplay = gift.currentStock ?? 0
  }
  return { stockCompany, stockPopup, stockDisplay }
}

export function normalizeGift(gift) {
  const { stockCompany, stockPopup, stockDisplay } = resolveGiftStock(gift)
  const totalStock = calcTotalStock({ stockCompany, stockPopup, stockDisplay })
  return {
    ...gift,
    stockCompany,
    stockPopup,
    stockDisplay,
    totalStock,
    currentStock: totalStock,
  }
}

export function buildGiftStockPayload(gift, updates) {
  const stockUpdate = buildSkuStockUpdate(gift, updates)
  return {
    ...stockUpdate,
    currentStock: stockUpdate.totalStock,
  }
}

function toGiftList(docs) {
  return docs.map((d) => normalizeGift({ id: d.id, ...d.data() }))
}

export function subscribeGifts(callback) {
  const q = query(collection(db, COLLECTION), orderBy('name'))
  return onSnapshot(q, (snap) => {
    callback(toGiftList(snap.docs))
  })
}

export async function getAllGifts() {
  const snap = await getDocs(query(collection(db, COLLECTION), orderBy('name')))
  return toGiftList(snap.docs)
}

export async function createGift(data) {
  const id = data.id || doc(collection(db, COLLECTION)).id
  const stock = resolveGiftStock(data)
  const totalStock = calcTotalStock(stock)
  await setDoc(doc(db, COLLECTION, id), {
    ...data,
    ...stock,
    id,
    totalStock,
    currentStock: totalStock,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return id
}

export async function updateGift(id, data) {
  const payload = { ...data, updatedAt: serverTimestamp() }
  if (
    'stockCompany' in data ||
    'stockPopup' in data ||
    'stockDisplay' in data
  ) {
    const stock = {
      stockCompany: data.stockCompany ?? 0,
      stockPopup: data.stockPopup ?? 0,
      stockDisplay: data.stockDisplay ?? 0,
    }
    payload.totalStock = calcTotalStock(stock)
    payload.currentStock = payload.totalStock
  }
  await updateDoc(doc(db, COLLECTION, id), payload)
}

export function getGiftStockSnapshot(gift) {
  return getStockSnapshot(normalizeGift(gift))
}
