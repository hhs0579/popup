<template>
  <div>
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h2 class="text-2xl font-bold text-slate-900">대시보드</h2>
      <div v-if="auth.isAdmin" class="flex gap-2">
        <button class="btn btn-secondary text-sm" :disabled="syncingPrices" @click="handleSyncPrices">
          {{ syncingPrices ? '동기화 중...' : '판매가 동기화' }}
        </button>
        <button class="btn btn-secondary text-sm" :disabled="seeding" @click="handleSeed">
          {{ seeding ? '등록 중...' : '초기 데이터 등록' }}
        </button>
      </div>
    </div>

    <p v-if="seedMessage" class="mb-4 rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">
      {{ seedMessage }}
    </p>

    <div class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      <div class="card p-3">
        <p class="text-xs text-gray-500">오늘 판매 금액</p>
        <p class="text-lg font-bold md:text-xl">{{ formatCurrency(todayStats.amount) }}</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">오늘 판매 수량</p>
        <p class="text-lg font-bold md:text-xl">{{ formatNumber(todayStats.quantity) }}개</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">전체 재고</p>
        <p class="text-lg font-bold md:text-xl">{{ formatNumber(stockTotals.total) }}</p>
      </div>
      <div v-if="auth.isAdmin" class="card p-3">
        <p class="text-xs text-gray-500">사무실</p>
        <p class="text-lg font-bold md:text-xl">{{ formatNumber(stockTotals.company) }}</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">창고</p>
        <p class="text-lg font-bold md:text-xl">{{ formatNumber(stockTotals.popup) }}</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">매대</p>
        <p class="text-lg font-bold md:text-xl">{{ formatNumber(stockTotals.display) }}</p>
      </div>
    </div>

    <section class="card mb-6">
      <h3 class="mb-4 text-lg font-semibold">상품군별 판매 / 재고</h3>
      <div class="table-wrap border-0">
        <table class="data-table min-w-0">
          <thead>
            <tr>
              <th>상품군</th>
              <th v-if="auth.isAdmin">오늘 판매</th>
              <th>매대재고</th>
              <th>창고재고</th>
              <th v-if="auth.isAdmin">사무실재고</th>
              <th>총 재고</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in groupStats" :key="g.name">
              <td class="font-medium">{{ g.name }}</td>
              <td v-if="auth.isAdmin">{{ g.todaySold }}</td>
              <td>{{ g.displayStock }}</td>
              <td>{{ g.popupStock }}</td>
              <td v-if="auth.isAdmin">{{ g.companyStock }}</td>
              <td>{{ g.totalStock }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="auth.isAdmin" class="card mb-6">
      <h3 class="mb-4 text-lg font-semibold">증정품 지급 / 재고</h3>
      <div class="table-wrap border-0">
        <table class="data-table min-w-0">
          <thead>
            <tr>
              <th>증정품명</th>
              <th>오늘 지급</th>
              <th>잔여 재고</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in activeGifts" :key="g.id">
              <td class="font-medium">{{ g.name }}</td>
              <td>{{ getTodayGiftGiven(g.id) }}</td>
              <td>{{ g.currentStock }}</td>
              <td>
                <span v-if="g.currentStock === 0" class="badge badge-red">품절</span>
                <span v-else-if="g.currentStock <= 5" class="badge badge-red">부족</span>
                <span v-else class="badge badge-green">여유</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="soldOutSkus.length || lowDisplaySkus.length" class="card border-red-200 bg-red-50">
      <h3 class="mb-3 text-lg font-semibold text-red-700">재고 알림</h3>
      <div v-if="soldOutSkus.length" class="mb-3">
        <p class="mb-1 text-sm font-medium text-red-700">품절 SKU (매대 0)</p>
        <ul class="space-y-1 text-sm text-red-600">
          <li v-for="sku in soldOutSkus.slice(0, 10)" :key="sku.id">
            {{ sku.skuCode }} / {{ sku.scentName }} / {{ sku.designName }}
          </li>
          <li v-if="soldOutSkus.length > 10" class="text-xs">외 {{ soldOutSkus.length - 10 }}건</li>
        </ul>
      </div>
      <div v-if="lowDisplaySkus.length">
        <p class="mb-1 text-sm font-medium text-red-700">매대 재고 부족 (1~2개)</p>
        <ul class="space-y-1 text-sm text-red-600">
          <li v-for="sku in lowDisplaySkus.slice(0, 10)" :key="sku.id">
            {{ sku.skuCode }} / {{ sku.scentName }} / {{ sku.designName }} — 매대 {{ sku.stockDisplay }}개
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { subscribeProductSkus } from '@/services/productSkus'
import { subscribeGifts } from '@/services/gifts'
import { subscribeSales } from '@/services/sales'
import { seedInitialData, syncSkuPrices } from '@/services/seed'
import { PRODUCT_GROUP_META } from '@/constants/productSkuCatalog'
import { calcTotalStock } from '@/constants/stockLocations'
import { formatCurrency, formatNumber } from '@/utils/format'
import { isToday, toDateInputValue } from '@/utils/date'

const auth = useAuthStore()

const skus = ref([])
const gifts = ref([])
const todaySales = ref([])
const seeding = ref(false)
const syncingPrices = ref(false)
const seedMessage = ref('')

let unsubSkus = null
let unsubGifts = null
let unsubSales = null

const activeSkus = computed(() => skus.value)
const activeGifts = computed(() => gifts.value.filter((g) => g.isActive !== false))

const todayStats = computed(() => {
  const active = todaySales.value.filter((s) => !s.isCanceled)
  return {
    amount: active.reduce((sum, s) => sum + s.totalAmount, 0),
    quantity: active.reduce((sum, s) => sum + s.totalQuantity, 0),
  }
})

const stockTotals = computed(() => ({
  total: activeSkus.value.reduce((s, sku) => s + calcTotalStock(sku), 0),
  company: activeSkus.value.reduce((s, sku) => s + (sku.stockCompany ?? 0), 0),
  popup: activeSkus.value.reduce((s, sku) => s + (sku.stockPopup ?? 0), 0),
  display: activeSkus.value.reduce((s, sku) => s + (sku.stockDisplay ?? 0), 0),
}))

const groupStats = computed(() => {
  const dayItems = todaySales.value
    .filter((s) => !s.isCanceled)
    .flatMap((s) => s.items || [])

  return PRODUCT_GROUP_META.map((meta) => {
    const groupSkus = activeSkus.value.filter((s) => s.productGroupName === meta.productGroupName)
    return {
      name: meta.productGroupName,
      todaySold: dayItems
        .filter(
          (i) =>
            i.groupKey === meta.groupKey || i.productGroupName === meta.productGroupName,
        )
        .reduce((sum, i) => sum + i.quantity, 0),
      displayStock: groupSkus.reduce((s, sku) => s + (sku.stockDisplay ?? 0), 0),
      popupStock: groupSkus.reduce((s, sku) => s + (sku.stockPopup ?? 0), 0),
      companyStock: groupSkus.reduce((s, sku) => s + (sku.stockCompany ?? 0), 0),
      totalStock: groupSkus.reduce((s, sku) => s + calcTotalStock(sku), 0),
    }
  })
})

const soldOutSkus = computed(() =>
  activeSkus.value.filter((s) => (s.stockDisplay ?? 0) === 0),
)

const lowDisplaySkus = computed(() =>
  activeSkus.value.filter((s) => {
    const d = s.stockDisplay ?? 0
    return d > 0 && d <= 2
  }),
)

function getTodayGiftGiven(giftId) {
  return todaySales.value
    .filter((s) => !s.isCanceled)
    .flatMap((s) => s.gifts || [])
    .filter((g) => g.giftId === giftId)
    .reduce((sum, g) => sum + g.quantity, 0)
}

async function handleSyncPrices() {
  if (!confirm('카탈로그 판매가를 Firestore SKU에 반영합니다.')) return
  syncingPrices.value = true
  seedMessage.value = ''
  try {
    const updated = await syncSkuPrices()
    seedMessage.value = `판매가 ${updated}건 동기화 완료.`
  } catch (e) {
    seedMessage.value = `오류: ${e.message}`
  } finally {
    syncingPrices.value = false
  }
}

async function handleSeed() {
  if (!confirm('판매 SKU 41종과 증정품 5종을 초기 등록합니다. 이미 있는 항목은 건너뜁니다.')) return
  seeding.value = true
  seedMessage.value = ''
  try {
    const result = await seedInitialData()
    seedMessage.value = `SKU ${result.skus}건, 증정품 ${result.gifts}건 등록, 판매가 ${result.pricesUpdated}건·증정조건 ${result.giftsConditionsUpdated}건 갱신 완료.${
      result.skipped.length ? ` (건너뜀: ${result.skipped.join(', ')})` : ''
    }`
  } catch (e) {
    seedMessage.value = `오류: ${e.message}`
  } finally {
    seeding.value = false
  }
}

onMounted(() => {
  const today = toDateInputValue()
  unsubSkus = subscribeProductSkus((data) => { skus.value = data })
  unsubGifts = subscribeGifts((data) => { gifts.value = data })
  unsubSales = subscribeSales((data) => {
    todaySales.value = data.filter((s) => isToday(s.soldAt))
  }, { date: today })
})

onUnmounted(() => {
  unsubSkus?.()
  unsubGifts?.()
  unsubSales?.()
})
</script>
