import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/firebase/config'

export const useAuthStore = defineStore('auth', () => {
  const firebaseUser = ref(null)
  const userProfile = ref(null)
  const loading = ref(true)
  const error = ref('')

  const isLoggedIn = computed(() => !!firebaseUser.value)
  const isAdmin = computed(() => userProfile.value?.role === 'admin')
  const isSeller = computed(() => userProfile.value?.role === 'seller')
  const userName = computed(
    () => userProfile.value?.name || firebaseUser.value?.email || '',
  )
  const userId = computed(() => firebaseUser.value?.uid || '')

  let unsubscribe = null

  async function fetchUserProfile(uid) {
    const snap = await getDoc(doc(db, 'users', uid))
    if (!snap.exists()) {
      throw new Error('사용자 정보가 등록되지 않았습니다. 관리자에게 문의하세요.')
    }
    return { uid, ...snap.data() }
  }

  function init() {
    if (unsubscribe) return
    unsubscribe = onAuthStateChanged(auth, async (user) => {
      loading.value = true
      error.value = ''
      try {
        if (user) {
          firebaseUser.value = user
          userProfile.value = await fetchUserProfile(user.uid)
        } else {
          firebaseUser.value = null
          userProfile.value = null
        }
      } catch (e) {
        firebaseUser.value = null
        userProfile.value = null
        error.value = e.message
        await signOut(auth)
      } finally {
        loading.value = false
      }
    })
  }

  async function login(email, password) {
    error.value = ''
    loading.value = true
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password)
      userProfile.value = await fetchUserProfile(credential.user.uid)
      firebaseUser.value = credential.user
      return true
    } catch (e) {
      error.value = getAuthErrorMessage(e)
      return false
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    await signOut(auth)
    firebaseUser.value = null
    userProfile.value = null
  }

  return {
    firebaseUser,
    userProfile,
    loading,
    error,
    isLoggedIn,
    isAdmin,
    isSeller,
    userName,
    userId,
    init,
    login,
    logout,
  }
})

function getAuthErrorMessage(error) {
  const code = error?.code || ''
  const map = {
    'auth/invalid-email': '이메일 형식이 올바르지 않습니다.',
    'auth/user-disabled': '비활성화된 계정입니다.',
    'auth/user-not-found': '등록되지 않은 이메일입니다.',
    'auth/wrong-password': '비밀번호가 올바르지 않습니다.',
    'auth/invalid-credential': '이메일 또는 비밀번호가 올바르지 않습니다.',
    'auth/too-many-requests': '로그인 시도가 너무 많습니다. 잠시 후 다시 시도하세요.',
  }
  return map[code] || error.message || '로그인에 실패했습니다.'
}
