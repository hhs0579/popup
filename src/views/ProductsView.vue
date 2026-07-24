<template>
  <div class="products-page">
    <h2 class="mb-4 text-xl font-bold text-slate-900 md:mb-6 md:text-2xl">상품 관리</h2>

    <section
      v-for="group in groupedSkus"
      :key="group.productGroupName"
      class="mb-6 md:mb-8"
    >
      <h3 class="mb-3 text-base font-semibold md:mb-4 md:text-lg">{{ group.productGroupName }}</h3>
      <div v-for="scent in group.scents" :key="scent.scentName" class="mb-5 md:mb-6">
        <h4 class="mb-2 text-sm font-medium text-gray-600 md:mb-3">{{ scent.scentName }}</h4>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <SkuStockCard
            v-for="sku in scent.skus"
            :key="sku.id"
            :sku="sku"
            show-price
          >
            <template #badge>
              <span :class="sku.isActive !== false ? 'badge badge-green' : 'badge badge-gray'">
                {{ sku.isActive !== false ? '활성' : '비활성' }}
              </span>
            </template>
            <template #actions>
              <button class="btn btn-secondary text-xs" @click="openSkuEdit(sku)">수정</button>
            </template>
          </SkuStockCard>
        </div>
      </div>
    </section>

    <section>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-base font-semibold md:text-lg">증정품</h3>
        <button class="btn btn-primary text-sm" @click="openGiftCreate">+ 증정품 추가</button>
      </div>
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
            <span :class="g.isActive !== false ? 'badge badge-green' : 'badge badge-gray'">
              {{ g.isActive !== false ? '활성' : '비활성' }}
            </span>
          </template>
          <template #actions>
            <button class="btn btn-secondary text-xs" @click="openGiftEdit(g)">수정</button>
          </template>
        </SkuStockCard>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="editModal.show"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        @click.self="editModal.show = false"
      >
        <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
          <h3 class="mb-4 text-lg font-semibold">
            {{ editModal.type === 'sku' ? 'SKU 수정' : editModal.mode === 'create' ? '증정품 추가' : '증정품 수정' }}
          </h3>

          <form class="space-y-4" @submit.prevent="handleSave">
            <template v-if="editModal.type === 'sku'">
              <div>
                <label class="label">표시명</label>
                <input v-model="editForm.displayName" class="input" required />
              </div>
              <div>
                <label class="label">이미지</label>
                <ImageUpload
                  v-model="editForm.imagePath"
                  folder="products"
                  :alt="editForm.displayName"
                />
              </div>
              <div>
                <label class="label">판매가</label>
                <input v-model.number="editForm.price" type="number" min="0" class="input" required />
              </div>
            </template>

            <template v-else>
              <div v-if="editModal.mode === 'create'">
                <label class="label">ID (선택)</label>
                <input v-model="editForm.customId" class="input" placeholder="비우면 자동 생성" />
              </div>
              <div>
                <label class="label">이름</label>
                <input v-model="editForm.name" class="input" required />
              </div>
              <div>
                <label class="label">이미지</label>
                <ImageUpload
                  v-model="editForm.imagePath"
                  folder="gifts"
                  :alt="editForm.name"
                />
              </div>
              <div>
                <label class="label">증정 조건</label>
                <input v-model="editForm.conditionText" class="input" required />
              </div>
              <div>
                <label class="label">비고</label>
                <input v-model="editForm.note" class="input" />
              </div>
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label class="label">사무실</label>
                  <input v-model.number="editForm.stockCompany" type="number" min="0" class="input" required />
                </div>
                <div>
                  <label class="label">창고</label>
                  <input v-model.number="editForm.stockPopup" type="number" min="0" class="input" required />
                </div>
                <div>
                  <label class="label">매대</label>
                  <input v-model.number="editForm.stockDisplay" type="number" min="0" class="input" required />
                </div>
                <div>
                  <label class="label">총합</label>
                  <input :value="giftStockTotal" type="number" class="input bg-gray-50" disabled />
                </div>
              </div>
            </template>

            <div>
              <label class="flex items-center gap-2">
                <input v-model="editForm.isActive" type="checkbox" class="h-4 w-4" />
                <span class="text-sm">활성</span>
              </label>
            </div>

            <p v-if="saveError" class="text-sm text-red-600">{{ saveError }}</p>

            <div class="flex justify-end gap-2">
              <button type="button" class="btn btn-secondary" @click="editModal.show = false">취소</button>
              <button type="submit" class="btn btn-primary" :disabled="saving">
                {{ saving ? '저장 중...' : '저장' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { subscribeProductSkus, updateProductSku } from '@/services/productSkus'
import { subscribeGifts, createGift, updateGift } from '@/services/gifts'
import { groupSkusForInventory } from '@/constants/productSkuCatalog'
import ImageUpload from '@/components/common/ImageUpload.vue'
import SkuStockCard from '@/components/inventory/SkuStockCard.vue'

const skus = ref([])
const gifts = ref([])
const editModal = ref({ show: false, type: 'sku', mode: 'edit', id: '' })
const editForm = ref({})
const saving = ref(false)
const saveError = ref('')

let unsubSkus = null
let unsubGifts = null

const groupedSkus = computed(() => groupSkusForInventory(skus.value))

const giftStockTotal = computed(() => {
  const f = editForm.value
  return (f.stockCompany ?? 0) + (f.stockPopup ?? 0) + (f.stockDisplay ?? 0)
})

function openSkuEdit(sku) {
  editModal.value = { show: true, type: 'sku', mode: 'edit', id: sku.id }
  editForm.value = { ...sku }
  saveError.value = ''
}

function openGiftCreate() {
  editModal.value = { show: true, type: 'gift', mode: 'create', id: '' }
  editForm.value = {
    customId: '',
    name: '',
    imagePath: '/images/gifts/',
    conditionText: '',
    note: '',
    stockCompany: 0,
    stockPopup: 0,
    stockDisplay: 0,
    isActive: true,
  }
  saveError.value = ''
}

function openGiftEdit(gift) {
  editModal.value = { show: true, type: 'gift', mode: 'edit', id: gift.id }
  editForm.value = { ...gift }
  saveError.value = ''
}

async function handleSave() {
  saving.value = true
  saveError.value = ''
  try {
    if (editModal.value.type === 'sku') {
      if (!editForm.value.imagePath?.trim()) {
        throw new Error('이미지를 선택해주세요.')
      }
      await updateProductSku(editModal.value.id, {
        displayName: editForm.value.displayName,
        imagePath: editForm.value.imagePath,
        price: editForm.value.price,
        isActive: editForm.value.isActive,
      })
    } else if (editModal.value.mode === 'create') {
      const stockCompany = editForm.value.stockCompany ?? 0
      const stockPopup = editForm.value.stockPopup ?? 0
      const stockDisplay = editForm.value.stockDisplay ?? 0
      const totalStock = stockCompany + stockPopup + stockDisplay
      await createGift({
        ...(editForm.value.customId?.trim() ? { id: editForm.value.customId.trim() } : {}),
        name: editForm.value.name,
        imagePath: editForm.value.imagePath,
        conditionText: editForm.value.conditionText,
        note: editForm.value.note || '',
        stockCompany,
        stockPopup,
        stockDisplay,
        initialStock: totalStock,
        currentStock: totalStock,
        isActive: editForm.value.isActive,
        givenCount: 0,
      })
    } else {
      await updateGift(editModal.value.id, {
        name: editForm.value.name,
        imagePath: editForm.value.imagePath,
        conditionText: editForm.value.conditionText,
        note: editForm.value.note || '',
        stockCompany: editForm.value.stockCompany ?? 0,
        stockPopup: editForm.value.stockPopup ?? 0,
        stockDisplay: editForm.value.stockDisplay ?? 0,
        isActive: editForm.value.isActive,
      })
    }
    editModal.value.show = false
  } catch (e) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  unsubSkus = subscribeProductSkus((data) => { skus.value = data })
  unsubGifts = subscribeGifts((data) => { gifts.value = data })
})

onUnmounted(() => {
  unsubSkus?.()
  unsubGifts?.()
})
</script>
