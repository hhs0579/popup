<template>
  <div>
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h2 class="text-2xl font-bold text-slate-900">마감</h2>
      <div class="flex flex-wrap gap-2">
        <input v-model="selectedDate" type="date" class="input w-auto" />
        <button class="btn btn-secondary" @click="loadData">조회</button>
        <button class="btn btn-primary" :disabled="saving" @click="handleSaveClosing">
          {{ saving ? '저장 중...' : '마감 저장' }}
        </button>
      </div>
    </div>

    <p v-if="message" class="mb-4 rounded-lg px-4 py-2 text-sm" :class="messageType === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'">
      {{ message }}
    </p>

    <div v-if="closingData" class="space-y-6">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="card">
          <p class="text-sm text-gray-500">총 판매 금액</p>
          <p class="text-2xl font-bold">{{ formatCurrency(closingData.revenueSummary.totalRevenue) }}</p>
        </div>
        <div class="card">
          <p class="text-sm text-gray-500">상품 원가</p>
          <p class="text-2xl font-bold text-slate-700">{{ formatCurrency(closingData.revenueSummary.productCost) }}</p>
        </div>
        <div class="card">
          <p class="text-sm text-gray-500">증정품 원가</p>
          <p class="text-2xl font-bold text-slate-700">{{ formatCurrency(closingData.revenueSummary.giftCost) }}</p>
        </div>
        <div class="card border-green-200 bg-green-50">
          <p class="text-sm text-green-700">매출이익</p>
          <p class="text-2xl font-bold text-green-800">{{ formatCurrency(closingData.revenueSummary.grossProfit) }}</p>
          <p class="mt-1 text-xs text-green-600">
            원가합계 {{ formatCurrency(closingData.revenueSummary.totalCost) }}
          </p>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="card">
          <p class="text-sm text-gray-500">총 판매 수량</p>
          <p class="text-2xl font-bold">{{ closingData.totalSalesQuantity }}개</p>
        </div>
      </div>

      <div class="card">
        <label class="label">마감 메모</label>
        <textarea v-model="memo" class="input min-h-[80px]" placeholder="마감 메모를 입력하세요" />
      </div>

      <section class="card">
        <h3 class="mb-4 text-lg font-semibold">판매 요약 (매출 / 원가)</h3>
        <div class="table-wrap border-0">
          <table class="data-table min-w-0">
            <thead>
              <tr>
                <th>상품군</th>
                <th>판매가</th>
                <th>원가</th>
                <th>판매 수량</th>
                <th>판매 금액</th>
                <th>원가 합계</th>
                <th>매출</th>
                <th>매대</th>
                <th>창고</th>
                <th>총 재고</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in closingData.groupSalesSummary" :key="p.groupKey">
                <td>{{ p.productGroupName }}</td>
                <td>{{ formatCurrency(p.price) }}</td>
                <td>{{ formatCurrency(p.cost) }}</td>
                <td>{{ p.soldQuantity }}</td>
                <td>{{ formatCurrency(p.totalAmount) }}</td>
                <td>{{ formatCurrency(p.totalCost) }}</td>
                <td class="font-medium">{{ formatCurrency(p.totalAmount - p.totalCost) }}</td>
                <td>{{ p.stockDisplay }}</td>
                <td>{{ p.stockPopup }}</td>
                <td>{{ p.totalStock }}</td>
              </tr>
              <tr class="bg-slate-50 font-semibold">
                <td colspan="3">합계</td>
                <td>{{ closingData.totalSalesQuantity }}</td>
                <td>{{ formatCurrency(closingData.revenueSummary.productRevenue) }}</td>
                <td>{{ formatCurrency(closingData.revenueSummary.productCost) }}</td>
                <td>{{ formatCurrency(closingData.revenueSummary.productRevenue - closingData.revenueSummary.productCost) }}</td>
                <td colspan="3" />
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h3 class="mb-4 text-lg font-semibold">SKU별 재고 현황</h3>
        <div class="table-wrap border-0">
          <table class="data-table min-w-0">
            <thead>
              <tr>
                <th>상품군</th>
                <th>SKU</th>
                <th>향</th>
                <th>디자인</th>
                <th>사무실</th>
                <th>창고</th>
                <th>매대</th>
                <th>총 재고</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in closingData.skuSummary" :key="p.skuId">
                <td>{{ p.productGroupName }}</td>
                <td>{{ p.skuCode }}</td>
                <td>{{ p.scentName }}</td>
                <td>{{ p.designName }}</td>
                <td>{{ p.stockCompany }}</td>
                <td>{{ p.stockPopup }}</td>
                <td>{{ p.stockDisplay }}</td>
                <td>{{ p.totalStock }}</td>
                <td>{{ p.status }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h3 class="mb-4 text-lg font-semibold">증정품 요약 (원가)</h3>
        <div class="table-wrap border-0">
          <table class="data-table min-w-0">
            <thead>
              <tr>
                <th>증정품명</th>
                <th>원가</th>
                <th>지급 수량</th>
                <th>원가 합계</th>
                <th>잔여 수량</th>
                <th>증정 조건</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in closingData.giftSummary" :key="g.id">
                <td>{{ g.name }}</td>
                <td>{{ g.cost ? formatCurrency(g.cost) : '-' }}</td>
                <td>{{ g.givenQuantity }}</td>
                <td>{{ g.totalCost ? formatCurrency(g.totalCost) : '-' }}</td>
                <td>{{ g.currentStock }}</td>
                <td>{{ g.conditionText }}</td>
              </tr>
              <tr class="bg-slate-50 font-semibold">
                <td>합계</td>
                <td />
                <td>{{ giftGivenTotal }}</td>
                <td>{{ formatCurrency(closingData.revenueSummary.giftCost) }}</td>
                <td colspan="2" />
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h3 class="mb-4 text-lg font-semibold">판매 상세 내역</h3>
        <div class="table-wrap border-0">
          <table class="data-table">
            <thead>
              <tr>
                <th>판매 일시</th>
                <th>판매자</th>
                <th>상품</th>
                <th>수량</th>
                <th>금액</th>
                <th>증정품</th>
                <th>메모</th>
                <th>취소</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="s in closingData.sales"
                :key="s.id"
                :class="{ 'bg-gray-50 text-gray-500': s.isCanceled }"
              >
                <td>{{ formatDateTime(s.soldAt) }}</td>
                <td>{{ s.sellerName }}</td>
                <td>
                  <span v-for="(i, idx) in s.items" :key="idx">
                    {{ formatSaleItem(i) }} x{{ i.quantity }}<br />
                  </span>
                </td>
                <td>{{ s.totalQuantity }}</td>
                <td>{{ formatCurrency(s.totalAmount) }}</td>
                <td>
                  <span v-for="(g, idx) in s.gifts" :key="idx">{{ g.giftName }} x{{ g.quantity }}<br /></span>
                  <span v-if="!s.gifts?.length">-</span>
                </td>
                <td>{{ s.memo || '-' }}</td>
                <td>{{ s.isCanceled ? '취소' : '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h3 class="mb-4 text-lg font-semibold">재고 변동 내역</h3>
        <div class="table-wrap border-0">
          <table class="data-table">
            <thead>
              <tr>
                <th>일시</th>
                <th>구분</th>
                <th>상품명</th>
                <th>변동</th>
                <th>이전</th>
                <th>이후</th>
                <th>사유</th>
                <th>처리자</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="log in closingData.stockLogs" :key="log.id">
                <td>{{ formatDateTime(log.createdAt) }}</td>
                <td>{{ log.changeType }}</td>
                <td>{{ log.displayName || log.itemName }}</td>
                <td>{{ log.quantityChange }}</td>
                <td>{{ log.beforeTotalStock ?? log.beforeStock }}</td>
                <td>{{ log.afterTotalStock ?? log.afterStock }}</td>
                <td>{{ log.reason }}</td>
                <td>{{ log.userName }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h3 class="mb-4 text-lg font-semibold">잔여 재고 현황</h3>
        <div class="grid gap-4 md:grid-cols-2">
          <div>
            <h4 class="mb-2 font-medium">판매 SKU</h4>
            <ul class="space-y-1 text-sm">
              <li v-for="p in closingData.skus" :key="p.id">
                {{ p.displayName }}: 사무실 {{ p.stockCompany }} / 창고 {{ p.stockPopup }} / 매대 {{ p.stockDisplay }}
              </li>
            </ul>
          </div>
          <div>
            <h4 class="mb-2 font-medium">증정품</h4>
            <ul class="space-y-1 text-sm">
              <li v-for="g in closingData.gifts" :key="g.id">
                {{ g.name }}: {{ g.currentStock }}개
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>

    <LoadingSpinner v-else-if="loading" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { buildClosingData, saveClosingReport } from '@/services/closing'
import { formatCurrency } from '@/utils/format'
import { formatSaleItemLabel } from '@/constants/productSkuCatalog'
import { formatDateTime, toDateInputValue } from '@/utils/date'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

const auth = useAuthStore()

const selectedDate = ref(toDateInputValue())
const closingData = ref(null)
const memo = ref('')
const loading = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref('success')

const giftGivenTotal = computed(() =>
  closingData.value?.giftSummary?.reduce((sum, g) => sum + g.givenQuantity, 0) ?? 0,
)

async function loadData() {
  loading.value = true
  message.value = ''
  try {
    closingData.value = await buildClosingData(selectedDate.value)
  } catch (e) {
    message.value = e.message
    messageType.value = 'error'
  } finally {
    loading.value = false
  }
}

function formatSaleItem(item) {
  return formatSaleItemLabel(item)
}

async function handleSaveClosing() {
  if (!closingData.value) return
  saving.value = true
  message.value = ''
  try {
    await saveClosingReport({
      date: selectedDate.value,
      memo: memo.value,
      closedBy: { uid: auth.userId, name: auth.userName },
    })
    message.value = '마감 데이터가 저장되었습니다.'
    messageType.value = 'success'
  } catch (e) {
    message.value = e.message
    messageType.value = 'error'
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>
