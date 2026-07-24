import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'

const EMAIL = process.argv[2] || 'admin@gmail.com'
const PASSWORD = process.argv[3] || 'admin123'
const NAME = process.argv[4] || EMAIL.split('@')[0]
const ROLE = process.argv[5] || 'admin'

function loadEnv() {
  const content = readFileSync('.env', 'utf8')
  const env = {}
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim()
  }
  return env
}

const env = loadEnv()

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
})

const auth = getAuth(app)
const db = getFirestore(app)

async function main() {
  let user

  try {
    const credential = await createUserWithEmailAndPassword(auth, EMAIL, PASSWORD)
    user = credential.user
    console.log('Authentication 계정 생성 완료')
  } catch (e) {
    if (e.code === 'auth/email-already-in-use') {
      const credential = await signInWithEmailAndPassword(auth, EMAIL, PASSWORD)
      user = credential.user
      console.log('기존 Authentication 계정 사용')
    } else {
      throw e
    }
  }

  const userRef = doc(db, 'users', user.uid)
  const existing = await getDoc(userRef)

  if (existing.exists()) {
    const data = existing.data()
    if (data.role === ROLE) {
      console.log('Firestore users 문서가 이미 있습니다.')
      console.log('UID:', user.uid)
      console.log('이메일:', EMAIL)
      return
    }
    await setDoc(
      userRef,
      { role: ROLE, updatedAt: serverTimestamp() },
      { merge: true },
    )
    console.log(`기존 사용자 권한을 ${ROLE}으로 갱신했습니다.`)
    console.log('UID:', user.uid)
    console.log('이메일:', EMAIL)
    return
  }

  await setDoc(userRef, {
    uid: user.uid,
    email: EMAIL,
    name: NAME,
    role: ROLE,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  console.log('Firestore users 문서 생성 완료')
  console.log('UID:', user.uid)
  console.log('이메일:', EMAIL)
  console.log('비밀번호:', PASSWORD)
  console.log('권한:', ROLE)
}

main().catch((e) => {
  console.error('실패:', e.code || e.message)
  process.exit(1)
})
