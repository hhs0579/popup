<template>
  <div class="sales-history-page">
    <h2 class="mb-4 text-xl font-bold text-slate-900 md:mb-6 md:text-2xl">판매 내역</h2>

    <div class="card mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:mb-6 md:gap-4">
      <div>
        <label class="label">날짜</label>
        <input v-model="filterDate" type="date" class="input" />
      </div>
      <div>
        <label class="label">판매자</label>
        <select v-model="filterSeller" class="input">
          <option value="">전체</option>
          <option v-for="s in sellerOptions" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>
    </div>

    <!-- 데스크톱 테이블 -->
    <div class="hidden md:block">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>판매 일시</th>
              <th>판매자</th>
              <th>판매 상품</th>
              <th>수량</th>
              <th>판매 금액</th>
              <th>지급 증정품</th>
              <th>메모</th>
              <th>상태</th>
              <th v-if="canCancelSale">관리</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="sale in filteredSales"
              :key="sale.id"
              :class="{ 'bg-gray-50 text-gray-500': sale.isCanceled }"
            >
              <td class="whitespace-nowrap">{{ formatDateTime(sale.soldAt) }}</td>
              <td>{{ sale.sellerName }}</td>
              <td>
                <span v-for="(item, i) in sale.items" :key="i">
                  {{ formatItem(item) }} / {{ item.quantity }}개<br />
                </span>
              </td>
              <td>{{ sale.totalQuantity }}</td>
              <td>{{ formatCurrency(sale.totalAmount) }}</td>
              <td>
                <template v-if="sale.gifts?.length">
                  <span v-for="(g, i) in sale.gifts" :key="i">
                    {{ g.giftName }} x{{ g.quantity }}<br />
                  </span>
                </template>
                <span v-else>-</span>
              </td>
              <td>{{ sale.memo || '-' }}</td>
              <td>
                <span v-if="sale.isCanceled" class="badge badge-gray">취소됨</span>
                <span v-else class="badge badge-green">정상</span>
              </td>
              <td v-if="canCancelSale">
                <button
                  v-if="!sale.isCanceled"
                  class="btn btn-danger text-xs"
                  @click="openCancelModal(sale)"
                >
                  취소
                </button>
              </td>
            </tr>
            <tr v-if="!filteredSales.length">
              <td :colspan="canCancelSale ? 9 : 8" class="py-8 text-center text-gray-500">
                판매 내역이 없습니다.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 모바일 카드 -->
    <div class="space-y-3 md:hidden">
      <article
        v-for="sale in filteredSales"
        :key="sale.id"
        class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
        :class="{ 'bg-gray-50 text-gray-500': sale.isCanceled }"
      >
        <div class="mb-3 flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-900">{{ formatDateTime(sale.soldAt) }}</p>
            <p class="text-xs text-gray-500">{{ sale.sellerName }}</p>
          </div>
          <span v-if="sale.isCanceled" class="badge badge-gray shrink-0">취소됨</span>
          <span v-else class="badge badge-green shrink-0">정상</span>
        </div>

        <div class="space-y-2 text-sm">
          <div>
            <p class="text-xs font-medium text-gray-500">판매 상품</p>
            <ul class="mt-0.5 space-y-0.5">
              <li v-for="(item, i) in sale.items" :key="i">
                {{ formatItem(item) }} · {{ item.quantity }}개
              </li>
            </ul>
          </div>

          <div class="flex flex-wrap gap-x-4 gap-y-1">
            <p>
              <span class="text-xs text-gray-500">수량</span>
              <span class="ml-1 font-semibold">{{ sale.totalQuantity }}개</span>
            </p>
            <p>
              <span class="text-xs text-gray-500">금액</span>
              <span class="ml-1 font-semibold">{{ formatCurrency(sale.totalAmount) }}</span>
            </p>
          </div>

          <div v-if="sale.gifts?.length">
            <p class="text-xs font-medium text-gray-500">증정품</p>
            <p class="mt-0.5">
              <span v-for="(g, i) in sale.gifts" :key="i">
                {{ g.giftName }} x{{ g.quantity }}<span v-if="i < sale.gifts.length - 1">, </span>
              </span>
            </p>
          </div>

          <p v-if="sale.memo" class="text-xs text-gray-500">
            메모: {{ sale.memo }}
          </p>
        </div>

        <button
          v-if="canCancelSale && !sale.isCanceled"
          type="button"
          class="btn btn-danger mt-3 w-full text-sm"
          @click="openCancelModal(sale)"
        >
          판매 취소
        </button>
      </article>

      <p v-if="!filteredSales.length" class="py-12 text-center text-sm text-gray-500">
        판매 내역이 없습니다.
      </p>
    </div>

    <ConfirmModal
      :show="cancelModal.show"
      title="판매 취소"
      message="이 판매를 취소하시겠습니까? 재고가 복구됩니다."
      confirm-text="취소 처리"
      danger
      show-input
      input-placeholder="취소 사유를 입력하세요"
      @confirm="handleCancel"
      @cancel="cancelModal.show = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { subscribeSales, cancelSale } from '@/services/sales'
import { formatCurrency } from '@/utils/format'
import { formatSaleItemLabel } from '@/constants/productSkuCatalog'
import { formatDateTime, toDateInputValue } from '@/utils/date'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const auth = useAuthStore()

const sales = ref([])
const filterDate = ref(toDateInputValue())
const filterSeller = ref('')
const cancelModal = ref({ show: false, sale: null })

const canCancelSale = computed(() => auth.isAdmin || auth.isSeller)

let unsubSales = null

const sellerOptions = computed(() => {
  const names = new Set(sales.value.map((s) => s.sellerName))
  return [...names].sort()
})

const filteredSales = computed(() => {
  let result = sales.value
  if (filterSeller.value) {
    result = result.filter((s) => s.sellerName === filterSeller.value)
  }
  return result
})

function formatItem(item) {
  if (item.skuCode) return formatSaleItemLabel(item)
  return item.displayName || item.productName || item.productGroupName || '-'
}

function openCancelModal(sale) {
  cancelModal.value = { show: true, sale }
}

async function handleCancel(reason) {
  if (!reason?.trim()) return
  try {
    await cancelSale(cancelModal.value.sale.id, reason, {
      uid: auth.userId,
      name: auth.userName,
    })
    cancelModal.value.show = false
  } catch (e) {
    alert(e.message)
  }
}

onMounted(() => {
  unsubSales = subscribeSales((data) => {
    sales.value = data
  }, { date: filterDate.value })
})

onUnmounted(() => {
  unsubSales?.()
})

watch(filterDate, (newDate) => {
  unsubSales?.()
  unsubSales = subscribeSales((data) => {
    sales.value = data
  }, { date: newDate })
})
</script>
