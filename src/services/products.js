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

const COLLECTION = 'products'

export function subscribeProducts(callback) {
  const q = query(collection(db, COLLECTION), orderBy('name'))
  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    callback(items)
  })
}

export async function getAllProducts() {
  const snap = await getDocs(query(collection(db, COLLECTION), orderBy('name')))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function createProduct(data) {
  const id = data.id || doc(collection(db, COLLECTION)).id
  await setDoc(doc(db, COLLECTION, id), {
    ...data,
    id,
    type: 'sale',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return id
}

export async function updateProduct(id, data) {
  await updateDoc(doc(db, COLLECTION, id), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}
