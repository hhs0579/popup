<template>
  <nav class="sticky top-14 z-20 border-b border-gray-200 bg-white">
    <div class="flex gap-1 overflow-x-auto px-4 py-2 lg:px-6">
      <RouterLink
        v-for="item in menuItems"
        :key="item.to"
        :to="item.to"
        class="shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        :class="isActive(item.to)
          ? 'bg-slate-900 text-white'
          : 'text-slate-700 hover:bg-gray-100'"
      >
        {{ item.label }}
      </RouterLink>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()

const allMenuItems = [
  { to: '/dashboard', label: '대시보드', roles: ['admin', 'seller'] },
  { to: '/sales', label: '판매 입력', roles: ['admin', 'seller'] },
  { to: '/sales-history', label: '판매 내역', roles: ['admin', 'seller'] },
  { to: '/products', label: '상품 관리', roles: ['admin'] },
  { to: '/inventory', label: '재고 관리', roles: ['admin', 'seller'] },
  { to: '/closing', label: '마감', roles: ['admin'] },
]

const menuItems = computed(() => {
  const role = auth.isAdmin ? 'admin' : 'seller'
  return allMenuItems.filter((item) => item.roles.includes(role))
})

function isActive(path) {
  return route.path === path
}
</script>
