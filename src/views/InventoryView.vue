<template>
  <div class="inventory-page">
    <h2 class="mb-4 text-xl font-bold text-slate-900 md:mb-6 md:text-2xl">재고 관리</h2>

    <div class="mb-4 grid grid-cols-2 gap-2 md:mb-6 md:gap-3 lg:grid-cols-5">
      <div class="card p-3">
        <p class="text-xs text-gray-500">전체 재고</p>
        <p class="text-lg font-bold md:text-xl">{{ totals.total }}</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">사무실</p>
        <p class="text-lg font-bold md:text-xl">{{ totals.company }}</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">창고</p>
        <p class="text-lg font-bold md:text-xl">{{ totals.popup }}</p>
      </div>
      <div class="card p-3">
        <p class="text-xs text-gray-500">매대</p>
        <p class="text-lg font-bold md:text-xl">{{ totals.display }}</p>
      </div>
      <div class="card col-span-2 p-3 lg:col-span-1">
        <p class="text-xs text-gray-500">전체 판매</p>
        <p class="text-lg font-bold md:text-xl">{{ totals.sold }}</p>
      </div>
    </div>

    <div class="mb-4 grid grid-cols-2 gap-2 md:mb-6 md:grid-cols-4 md:gap-3">
      <div v-for="g in groupTotals" :key="g.name" class="card p-3">
        <p class="text-xs text-gray-500">{{ g.name }}</p>
        <p class="text-base font-bold md:text-lg">{{ g.total }}</p>
      </div>
    </div>

    <div
      v-if="!groupedInventory.length"
      class="card mb-6 border-amber-200 bg-amber-50 p-6 text-center"
    >
      <p class="text-lg font-semibold text-amber-900">등록된 SKU가 없습니다</p>
      <p class="mt-2 text-sm text-amber-800">
        대시보드에서 <strong>초기 데이터 등록</strong>을 먼저 실행해주세요.
      </p>
      <RouterLink to="/dashboard" class="btn btn-primary mt-4 inline-flex">대시보드로 이동</RouterLink>
    </div>

    <section
      v-for="group in groupedInventory"
      :key="group.productGroupName"
      class="card mb-6 overflow-hidden p-0"
    >
      <div class="border-b border-gray-200 bg-gray-50 px-4 py-3">
        <h3 class="font-semibold text-slate-900">{{ group.productGroupName }}</h3>
      </div>

      <div v-for="scent in group.scents" :key="scent.scentName" class="border-b border-gray-100 p-3 last:border-b-0 md:p-4">
        <h4 class="mb-2 text-sm font-semibold text-slate-700 md:mb-3">{{ scent.scentName }}</h4>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <SkuStockCard
            v-for="sku in scent.skus"
            :key="sku.id"
            :sku="sku"
            show-sold
            highlight-display
          >
            <template #badge>
              <span :class="statusBadge(sku).class">{{ statusBadge(sku).label }}</span>
            </template>
            <template #actions>
              <button type="button" class="btn btn-primary text-xs" @click="openAdjust(sku)">조정</button>
            </template>
          </SkuStockCard>
        </div>

        <div
          v-if="scent.skus.length > 1"
          class="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs font-semibold text-slate-700 sm:flex sm:flex-wrap sm:gap-x-4 sm:text-sm"
        >
          <span class="col-span-2 sm:col-auto">{{ group.productGroupName }} / {{ scent.scentName }} 합계</span>
          <span>매대 {{ scentSum(scent, 'stockDisplay') }}</span>
          <span>창고 {{ scentSum(scent, 'stockPopup') }}</span>
          <span>사무실 {{ scentSum(scent, 'stockCompany') }}</span>
          <span>총합 {{ scentSum(scent, 'totalStock') }}</span>
        </div>
      </div>

      <div
        v-if="countGroupSkus(group) > 1"
        class="grid grid-cols-2 gap-2 bg-slate-100 px-3 py-3 text-xs font-bold text-slate-800 sm:flex sm:flex-wrap sm:gap-x-4 sm:px-4 sm:text-sm"
      >
        <span class="col-span-2 sm:col-auto">{{ group.productGroupName }} 전체 합계</span>
        <span>매대 {{ groupSum(group, 'stockDisplay') }}</span>
        <span>창고 {{ groupSum(group, 'stockPopup') }}</span>
        <span>사무실 {{ groupSum(group, 'stockCompany') }}</span>
        <span>총합 {{ groupSum(group, 'totalStock') }}</span>
      </div>
    </section>

    <section class="card mb-4 md:mb-6">
      <h3 class="mb-3 text-base font-semibold md:mb-4 md:text-lg">증정품 재고</h3>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <SkuStockCard
          v-for="g in gifts"
          :key="g.id"
          :sku="g"
          :title="g.name"
          :subtitle="g.conditionText"
          highlight-display
        >
          <template #badge>
            <span :class="giftStatusBadge(g).class">{{ giftStatusBadge(g).label }}</span>
          </template>
          <template #actions>
            <button type="button" class="btn btn-primary text-xs" @click="openGiftAdjust(g)">조정</button>
          </template>
        </SkuStockCard>
      </div>
    </section>

    <section class="card">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-3 md:mb-4">
        <h3 class="text-base font-semibold md:text-lg">재고 변동 이력</h3>
        <input v-model="logDate" type="date" class="input w-full max-w-[11rem] sm:w-auto" />
      </div>
      <div class="table-wrap border-0">
        <table class="data-table">
          <thead>
            <tr>
              <th>일시</th>
              <th>SKU</th>
              <th>유형</th>
              <th>변동</th>
              <th>처리자</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in stockLogs" :key="log.id">
              <td class="whitespace-nowrap">{{ formatDateTime(log.createdAt) }}</td>
              <td>{{ log.skuCode || log.skuId }} {{ log.designName }}</td>
              <td>{{ log.changeType }}</td>
              <td>{{ log.beforeTotalStock ?? '-' }} → {{ log.afterTotalStock ?? '-' }}</td>
              <td>{{ log.userName }}</td>
            </tr>
            <tr v-if="!stockLogs.length">
              <td colspan="5" class="py-6 text-center text-gray-500">이력이 없습니다.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 재고 조정 -->
    <Teleport to="body">
      <div
        v-if="adjustModal.show"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        @click.self="adjustModal.show = false"
      >
        <div class="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
          <h3 class="mb-1 text-lg font-semibold">재고 조정</h3>
          <p class="mb-4 text-sm text-gray-500">
            {{ adjustModal.item?.displayName || adjustModal.item?.name }}
          </p>
          <form class="space-y-4" @submit.prevent="handleAdjust">
            <div class="grid grid-cols-3 gap-2">
              <div v-for="col in adjustColumns" :key="col.field">
                <label class="label text-center">{{ col.label }}</label>
                <input
                  v-model.number="adjustForm[col.field]"
                  type="number"
                  min="0"
                  class="input text-center"
                  required
                />
              </div>
            </div>
            <p class="text-center text-sm text-gray-500">
              총합 <span class="font-bold text-slate-800">{{ adjustFormTotal }}</span>개
            </p>
            <div>
              <label class="label">조정 사유 (선택)</label>
              <input v-model="adjustForm.reason" class="input" placeholder="비워두면 '재고 조정'으로 저장" />
            </div>
            <p v-if="actionError" class="text-sm text-red-600">{{ actionError }}</p>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" class="btn btn-secondary" @click="adjustModal.show = false">취소</button>
              <button type="submit" class="btn btn-primary" :disabled="actionLoading">저장</button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { subscribeProductSkus } from '@/services/productSkus'
import { subscribeGifts } from '@/services/gifts'
import {
  subscribeStockLogs,
  setSkuStock,
  setGiftStockLocations,
} from '@/services/inventory'
import { groupSkusForInventory, sumSkuField } from '@/constants/productSkuCatalog'
import { calcTotalStock } from '@/constants/stockLocations'
import { formatDateTime, toDateInputValue } from '@/utils/date'
import SkuStockCard from '@/components/inventory/SkuStockCard.vue'

const auth = useAuthStore()

const skus = ref([])
const gifts = ref([])
const stockLogs = ref([])
const logDate = ref(toDateInputValue())

const adjustModal = ref({ show: false, type: 'sku', item: null })

const adjustForm = ref({
  stockDisplay: 0,
  stockPopup: 0,
  stockCompany: 0,
  reason: '',
})

const adjustColumns = [
  { field: 'stockDisplay', label: '매대' },
  { field: 'stockPopup', label: '창고' },
  { field: 'stockCompany', label: '사무실' },
]

const actionLoading = ref(false)
const actionError = ref('')

const adjustFormTotal = computed(() => {
  const f = adjustForm.value
  return (f.stockDisplay ?? 0) + (f.stockPopup ?? 0) + (f.stockCompany ?? 0)
})

let unsubSkus = null
let unsubGifts = null
let unsubLogs = null

const groupedInventory = computed(() => groupSkusForInventory(skus.value))

const totals = computed(() => {
  const list = skus.value
  return {
    total: list.reduce((s, sku) => s + calcTotalStock(sku), 0),
    company: list.reduce((s, sku) => s + (sku.stockCompany ?? 0), 0),
    popup: list.reduce((s, sku) => s + (sku.stockPopup ?? 0), 0),
    display: list.reduce((s, sku) => s + (sku.stockDisplay ?? 0), 0),
    sold: list.reduce((s, sku) => s + (sku.soldCount ?? 0), 0),
  }
})

const groupTotals = computed(() =>
  groupedInventory.value.map((g) => ({
    name: g.productGroupName,
    total: groupSum(g, 'totalStock'),
  })),
)

function countGroupSkus(group) {
  return group.scents.reduce((sum, scent) => sum + scent.skus.length, 0)
}

function scentSum(scent, field) {
  if (field === 'totalStock') {
    return scent.skus.reduce((s, sku) => s + calcTotalStock(sku), 0)
  }
  return sumSkuField(scent.skus, field)
}

function groupSum(group, field) {
  const allSkus = group.scents.flatMap((s) => s.skus)
  if (field === 'totalStock') {
    return allSkus.reduce((s, sku) => s + calcTotalStock(sku), 0)
  }
  return sumSkuField(allSkus, field)
}

function statusBadge(sku) {
  const display = sku.stockDisplay ?? 0
  if (display === 0) return { label: '품절', class: 'badge badge-red' }
  if (display <= 2) return { label: '부족', class: 'badge badge-red' }
  return { label: '정상', class: 'badge badge-green' }
}

function giftStatusBadge(gift) {
  const display = gift.stockDisplay ?? 0
  if (display === 0) return { label: '품절', class: 'badge badge-red' }
  if (display <= 5) return { label: '부족', class: 'badge badge-red' }
  return { label: '정상', class: 'badge badge-green' }
}

function fillAdjustForm(item) {
  adjustForm.value = {
    stockDisplay: item.stockDisplay ?? 0,
    stockPopup: item.stockPopup ?? 0,
    stockCompany: item.stockCompany ?? 0,
    reason: '',
  }
}

function openAdjust(sku) {
  adjustModal.value = { show: true, type: 'sku', item: sku }
  fillAdjustForm(sku)
  actionError.value = ''
}

function openGiftAdjust(gift) {
  adjustModal.value = { show: true, type: 'gift', item: gift }
  fillAdjustForm(gift)
  actionError.value = ''
}

async function handleAdjust() {
  actionLoading.value = true
  actionError.value = ''
  try {
    const item = adjustModal.value.item
    const payload = {
      stockDisplay: adjustForm.value.stockDisplay ?? 0,
      stockPopup: adjustForm.value.stockPopup ?? 0,
      stockCompany: adjustForm.value.stockCompany ?? 0,
      reason: adjustForm.value.reason,
      user: { uid: auth.userId, name: auth.userName },
    }
    if (adjustModal.value.type === 'gift') {
      await setGiftStockLocations({ giftId: item.id, ...payload })
    } else {
      await setSkuStock({ skuId: item.id, ...payload })
    }
    adjustModal.value.show = false
  } catch (e) {
    actionError.value = e.message
  } finally {
    actionLoading.value = false
  }
}

function subscribeLogs() {
  unsubLogs?.()
  unsubLogs = subscribeStockLogs((data) => { stockLogs.value = data }, { date: logDate.value })
}

onMounted(() => {
  unsubSkus = subscribeProductSkus((data) => { skus.value = data })
  unsubGifts = subscribeGifts((data) => { gifts.value = data })
  subscribeLogs()
})

onUnmounted(() => {
  unsubSkus?.()
  unsubGifts?.()
  unsubLogs?.()
})

watch(logDate, subscribeLogs)
</script>
