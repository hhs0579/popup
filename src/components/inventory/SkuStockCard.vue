<template>
  <article class="sku-card">
    <ProductImage
      :image-path="sku.imagePath"
      :alt="imageAlt"
      size="xl"
      class="sku-card__image"
    />
    <div class="min-w-0 flex-1">
      <p class="text-sm font-semibold text-slate-800" :class="{ 'font-mono': !title }">
        {{ title || sku.skuCode }}
      </p>
      <p v-if="subtitle || sku.scentName" class="text-sm text-gray-600">
        {{ subtitle || `${sku.scentName} · ${sku.designName}` }}
      </p>
      <p v-if="showPrice" class="mt-1 text-base font-bold text-slate-900">
        {{ formatCurrency(sku.price) }}
      </p>

      <div class="sku-stock-grid">
        <div class="sku-stock-cell">
          <p class="sku-stock-cell__label">매대</p>
          <p :class="displayStockClass">{{ sku.stockDisplay ?? 0 }}</p>
        </div>
        <div class="sku-stock-cell">
          <p class="sku-stock-cell__label">창고</p>
          <p class="font-bold">{{ sku.stockPopup ?? 0 }}</p>
        </div>
        <div class="sku-stock-cell">
          <p class="sku-stock-cell__label">사무실</p>
          <p class="font-bold">{{ sku.stockCompany ?? 0 }}</p>
        </div>
        <div class="sku-stock-cell">
          <p class="sku-stock-cell__label">총합</p>
          <p class="font-bold">{{ sku.totalStock ?? 0 }}</p>
        </div>
      </div>

      <p v-if="showSold" class="mt-1 text-xs text-gray-500">판매 {{ sku.soldCount ?? 0 }}개</p>

      <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
        <slot name="badge" />
        <slot name="actions" />
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import ProductImage from '@/components/common/ProductImage.vue'
import { formatCurrency } from '@/utils/format'

const props = defineProps({
  sku: { type: Object, required: true },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  showPrice: { type: Boolean, default: false },
  showSold: { type: Boolean, default: false },
  highlightDisplay: { type: Boolean, default: false },
})

const imageAlt = computed(() => props.title || props.sku.designName || props.sku.name || '')

const displayStockClass = computed(() => {
  const display = props.sku.stockDisplay ?? 0
  if (props.highlightDisplay && display <= 2) {
    return 'font-bold text-red-600'
  }
  return 'font-bold'
})
</script>

<style scoped>
@reference "../../style.css";

.sku-card {
  @apply flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:flex-row sm:gap-4 sm:p-4;
}

.sku-card__image {
  @apply mx-auto shrink-0 sm:mx-0;
  height: 10rem;
  width: 10rem;
}

@media (min-width: 640px) {
  .sku-card__image {
    height: 11.5rem;
    width: 11.5rem;
  }
}

.sku-stock-grid {
  @apply mt-2 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4 sm:gap-1;
}

.sku-stock-cell {
  @apply rounded bg-gray-50 p-2 sm:p-1.5;
}

.sku-stock-cell__label {
  @apply text-gray-500;
}
</style>
