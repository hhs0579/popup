<template>
  <header class="sticky top-0 z-30 border-b border-gray-200 bg-white">
    <div class="flex h-14 items-center justify-between px-4 lg:px-6">
      <div class="flex items-center gap-3">
        <h1 class="text-lg font-bold text-slate-900">팝업스토어 판매관리</h1>
      </div>
      <div class="flex items-center gap-3">
        <span class="hidden text-sm text-gray-600 sm:inline">
          {{ auth.userName }}
          <span class="badge ml-1" :class="auth.isAdmin ? 'badge-green' : 'badge-gray'">
            {{ auth.isAdmin ? '관리자' : '판매자' }}
          </span>
        </span>
        <button class="btn btn-secondary text-sm" @click="handleLogout">로그아웃</button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

async function handleLogout() {
  await auth.logout()
  router.push('/login')
}
</script>
