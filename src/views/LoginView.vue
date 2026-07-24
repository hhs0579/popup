<template>
  <div class="flex min-h-screen items-center justify-center bg-gray-100 px-4">
    <div class="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <div class="mb-8 text-center">
        <h1 class="text-2xl font-bold text-slate-900">팝업스토어 판매관리</h1>
        <p class="mt-2 text-sm text-gray-500">이메일과 비밀번호로 로그인하세요</p>
      </div>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <div>
          <label class="label" for="email">이메일</label>
          <input
            id="email"
            v-model="email"
            type="email"
            class="input"
            placeholder="admin@example.com"
            required
            autocomplete="email"
          />
        </div>
        <div>
          <label class="label" for="password">비밀번호</label>
          <input
            id="password"
            v-model="password"
            type="password"
            class="input"
            placeholder="비밀번호"
            required
            autocomplete="current-password"
          />
        </div>

        <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {{ error }}
        </p>

        <button
          type="submit"
          class="btn btn-primary btn-lg w-full"
          :disabled="loading"
        >
          {{ loading ? '로그인 중...' : '로그인' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  loading.value = true
  error.value = ''
  const success = await auth.login(email.value, password.value)
  loading.value = false

  if (success) {
    const redirect = route.query.redirect || '/dashboard'
    router.push(redirect)
  } else {
    error.value = auth.error || '로그인에 실패했습니다.'
  }
}
</script>
