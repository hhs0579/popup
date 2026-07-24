<template>
  <div class="sales-page pb-44 md:pb-40">
    <h2 class="mb-4 text-xl font-bold text-slate-900 md:mb-6 md:text-2xl">판매 입력</h2>

    <div class="mb-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
      <div
        v-for="product in saleProducts"
        :key="product.groupKey"
        class="product-card"
        :class="{ 'product-card--selected': getQty(product.groupKey) > 0 }"
      >
        <div v-if="getQty(product.groupKey) > 0" class="absolute right-2 top-2 z-10">
          <span class="badge badge-green text-[10px] md:text-xs">{{ getQty(product.groupKey) }}개</span>
        </div>

        <ProductImage
          :image-path="product.imagePath"
          :alt="product.productGroupName"
          size="full"
          class="product-card__image"
        />

        <h3 class="product-card__name">{{ product.productGroupName }}</h3>
        <p class="product-card__price">{{ formatCurrency(product.price) }}</p>

        <div class="product-card__controls">
          <button
            type="button"
            class="qty-btn qty-btn--minus"
            :disabled="getQty(product.groupKey) === 0"
            @click="changeQty(product.groupKey, -1)"
          >
            −
          </button>
          <span class="qty-btn__value">{{ getQty(product.groupKey) }}</span>
          <button
            type="button"
            class="qty-btn qty-btn--plus"
            @click="changeQty(product.groupKey, 1)"
          >
            +
          </button>
        </div>
      </div>
    </div>

    <section v-if="giftSections.hasGifts" class="card mb-4 p-3 md:p-4">
      <h3 class="mb-3 text-base font-semibold md:text-lg">증정품 선택</h3>
      <div class="space-y-2 md:space-y-3">
        <div
          v-for="gift in giftSections.purchaseGifts"
          :key="gift.id"
          class="gift-row"
          :class="{ 'gift-row--disabled': !gift.eligible }"
        >
          <div class="gift-row__info">
            <ProductImage :image-path="gift.imagePath" :alt="gift.name" size="sm" class="shrink-0" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold text-slate-900">{{ gift.name }}</p>
              <p class="text-xs leading-snug text-gray-500">{{ gift.info }}</p>
              <p class="text-xs text-gray-400">매대 재고 {{ giftDisplayStock(gift) }}</p>
            </div>
          </div>
          <div class="gift-row__actions">
            <template v-if="gift.eligible">
              <button
                type="button"
                class="qty-btn qty-btn--sm qty-btn--minus"
                :disabled="getGiftQty(gift.id) === 0"
                @click="changeGiftQty(gift.id, -1)"
              >
                −
              </button>
              <span class="qty-btn__value qty-btn__value--sm">{{ getGiftQty(gift.id) }}</span>
              <button
                type="button"
                class="qty-btn qty-btn--sm qty-btn--plus"
                :disabled="getGiftQty(gift.id) >= giftMaxQty(gift)"
                @click="changeGiftQty(gift.id, 1)"
              >
                +
              </button>
            </template>
            <span v-else-if="gift.outOfStock" class="badge badge-red">품절</span>
            <span v-else class="badge badge-gray whitespace-nowrap">조건 미충족</span>
          </div>
        </div>

        <div v-if="giftSections.missionGifts.length" class="gift-divider">
          <span class="gift-divider__line" />
          <span class="gift-divider__label">미션 증정</span>
          <span class="gift-divider__line" />
        </div>

        <div
          v-for="gift in giftSections.missionGifts"
          :key="gift.id"
          class="gift-row"
          :class="{ 'gift-row--disabled': !gift.eligible }"
        >
          <div class="gift-row__info">
            <ProductImage :image-path="gift.imagePath" :alt="gift.name" size="sm" class="shrink-0" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold text-slate-900">{{ gift.name }}</p>
              <p class="text-xs leading-snug text-gray-500">{{ gift.info }}</p>
              <p class="text-xs text-gray-400">매대 재고 {{ giftDisplayStock(gift) }}</p>
            </div>
          </div>
          <div class="gift-row__actions">
            <template v-if="gift.eligible">
              <button
                type="button"
                class="qty-btn qty-btn--sm qty-btn--minus"
                :disabled="getGiftQty(gift.id) === 0"
                @click="changeGiftQty(gift.id, -1)"
              >
                −
              </button>
              <span class="qty-btn__value qty-btn__value--sm">{{ getGiftQty(gift.id) }}</span>
              <button
                type="button"
                class="qty-btn qty-btn--sm qty-btn--plus"
                :disabled="getGiftQty(gift.id) >= giftMaxQty(gift)"
                @click="changeGiftQty(gift.id, 1)"
              >
                +
              </button>
            </template>
            <span v-else-if="gift.outOfStock" class="badge badge-red">품절</span>
            <span v-else class="badge badge-gray whitespace-nowrap">조건 미충족</span>
          </div>
        </div>
      </div>
    </section>

    <div class="sales-footer">
      <div class="sales-footer__inner">
        <div class="sales-footer__summary">
          <p class="text-xs text-gray-500 md:text-sm">총 {{ totalQuantity }}개</p>
          <p class="sales-footer__total">{{ formatCurrency(totalAmount) }}</p>
        </div>
        <input v-model="memo" class="input sales-footer__memo" placeholder="메모 (선택)" />
        <button
          type="button"
          class="btn btn-success sales-footer__submit"
          :disabled="submitting || !canSubmit"
          @click="handleSubmit"
        >
          {{ submitting ? '등록 중...' : '판매 등록' }}
        </button>
        <p v-if="error" class="mt-2 text-center text-sm text-red-600">{{ error }}</p>
        <p v-if="success" class="mt-2 text-center text-sm text-green-600">{{ success }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { subscribeProductSkus } from '@/services/productSkus'
import { subscribeGifts } from '@/services/gifts'
import { subscribeSales, registerSale } from '@/services/sales'
import { buildSaleProductGroups } from '@/constants/productSkuCatalog'
import { getGiftsForSalesView, countPouchGivenToday, getGiftSelectableMax } from '@/utils/giftRules'
import { formatCurrency } from '@/utils/format'
import { isToday, toDateInputValue } from '@/utils/date'
import ProductImage from '@/components/common/ProductImage.vue'

const auth = useAuthStore()

const skus = ref([])
const gifts = ref([])
const todaySales = ref([])
const quantities = ref({})
const giftQuantities = ref({})
const memo = ref('')
const submitting = ref(false)
const error = ref('')
const success = ref('')

let unsubSkus = null
let unsubGifts = null
let unsubSales = null

const saleProducts = computed(() => buildSaleProductGroups(skus.value))

const totalQuantity = computed(() =>
  Object.values(quantities.value).reduce((sum, q) => sum + q, 0),
)

const totalAmount = computed(() =>
  saleProducts.value.reduce((sum, p) => {
    const qty = quantities.value[p.groupKey] || 0
    return sum + qty * p.price
  }, 0),
)

const totalGiftQuantity = computed(() =>
  Object.values(giftQuantities.value).reduce((sum, q) => sum + q, 0),
)

const canSubmit = computed(() => totalQuantity.value > 0 || totalGiftQuantity.value > 0)

const pouchGivenToday = computed(() => countPouchGivenToday(todaySales.value))

const giftSections = computed(() =>
  getGiftsForSalesView(gifts.value, totalAmount.value, pouchGivenToday.value),
)

const allSelectableGifts = computed(() => [
  ...giftSections.value.purchaseGifts,
  ...giftSections.value.missionGifts,
])

function getQty(groupKey) {
  return quantities.value[groupKey] || 0
}

function getGiftQty(giftId) {
  return giftQuantities.value[giftId] || 0
}

function changeQty(groupKey, delta) {
  const current = getQty(groupKey)
  const next = Math.max(0, current + delta)
  quantities.value = { ...quantities.value, [groupKey]: next }
  error.value = ''
  success.value = ''
}

function giftDisplayStock(gift) {
  return gift.stockDisplay ?? gift.currentStock ?? 0
}

function giftMaxQty(gift) {
  return getGiftSelectableMax(gift, pouchGivenToday.value)
}

function changeGiftQty(giftId, delta) {
  const gift = gifts.value.find((g) => g.id === giftId)
  if (!gift) return
  const current = getGiftQty(giftId)
  const next = Math.max(0, Math.min(current + delta, giftMaxQty(gift)))
  giftQuantities.value = { ...giftQuantities.value, [giftId]: next }
}

function resetForm() {
  quantities.value = {}
  giftQuantities.value = {}
  memo.value = ''
}

async function handleSubmit() {
  if (!canSubmit.value) return

  const items = saleProducts.value
    .filter((p) => getQty(p.groupKey) > 0)
    .map((p) => ({
      groupKey: p.groupKey,
      productGroupName: p.productGroupName,
      displayName: p.productGroupName,
      price: p.price,
      quantity: getQty(p.groupKey),
      amount: getQty(p.groupKey) * p.price,
    }))

  const selectedGifts = allSelectableGifts.value
    .filter((g) => getGiftQty(g.id) > 0)
    .map((g) => ({
      giftId: g.id,
      giftName: g.name,
      quantity: getGiftQty(g.id),
    }))

  submitting.value = true
  error.value = ''
  success.value = ''

  try {
    await registerSale({
      items,
      gifts: selectedGifts,
      memo: memo.value,
      seller: { uid: auth.userId, name: auth.userName },
    })
    success.value = '판매가 등록되었습니다.'
    resetForm()
  } catch (e) {
    error.value = e.message
  } finally {
    submitting.value = false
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

<style scoped>
@reference "../style.css";

.sales-page { max-width: 100%; }

.product-card {
  @apply relative flex flex-col rounded-xl border-2 border-gray-200 bg-white p-2.5 shadow-sm touch-manipulation md:p-3;
}
.product-card--selected { @apply border-slate-900 bg-slate-50; }
.product-card__image { @apply mb-2 aspect-square w-full rounded-lg; }
.product-card__name { @apply line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-tight text-slate-900 md:text-base; }
.product-card__price { @apply mt-0.5 text-lg font-bold text-slate-800 md:text-xl; }
.product-card__controls { @apply mt-auto flex items-center justify-between gap-1 pt-3; }

.qty-btn {
  @apply flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-3xl font-bold transition-colors active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 md:h-12 md:w-12 md:text-2xl;
}
.qty-btn--minus { @apply border-2 border-gray-300 bg-white text-slate-700; }
.qty-btn--plus { @apply bg-slate-900 text-white; }
.qty-btn--sm { @apply h-11 w-11 text-2xl md:h-10 md:w-10 md:text-xl; }
.qty-btn__value { @apply min-w-[2rem] text-center text-2xl font-bold text-slate-900 md:text-xl; }
.qty-btn__value--sm { @apply min-w-[1.5rem] text-xl md:text-lg; }

.gift-divider {
  @apply flex items-center gap-3 py-1;
}
.gift-divider__line {
  @apply h-px flex-1 bg-gray-200;
}
.gift-divider__label {
  @apply shrink-0 text-xs font-semibold text-gray-500;
}

.gift-row { @apply flex items-center justify-between gap-2 rounded-xl border border-gray-200 p-2.5 touch-manipulation md:gap-3 md:p-3; }
.gift-row--disabled { @apply bg-gray-50 opacity-60; }
.gift-row__info { @apply flex min-w-0 flex-1 items-center gap-2.5; }
.gift-row__actions { @apply flex shrink-0 items-center gap-1.5; }

.sales-footer {
  @apply fixed bottom-0 left-0 right-0 z-20 border-t-2 border-gray-200 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.08)];
  padding-bottom: env(safe-area-inset-bottom, 0);
}
.sales-footer__inner { @apply mx-auto max-w-5xl p-3 md:p-4; }
.sales-footer__summary { @apply mb-2 text-center md:mb-3; }
.sales-footer__total { @apply text-4xl font-bold tracking-tight text-slate-900 md:text-3xl; }
.sales-footer__memo { @apply mb-2 w-full text-base md:mb-3; }
.sales-footer__submit { @apply min-h-14 w-full text-lg font-bold md:min-h-12 md:text-base; }
</style>
