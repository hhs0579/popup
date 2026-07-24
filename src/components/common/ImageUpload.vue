<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-start gap-4">
      <ProductImage :image-path="previewPath" :alt="alt" size="md" />
      <div class="min-w-0 flex-1 space-y-2">
        <label class="btn btn-secondary inline-flex cursor-pointer">
          <input
            type="file"
            accept="image/*"
            class="hidden"
            :disabled="uploading"
            @change="onFileSelect"
          />
          {{ uploading ? '업로드 중...' : '이미지 선택 (로컬)' }}
        </label>
        <p class="text-xs text-gray-500">JPG, PNG 등 이미지 파일을 선택하세요.</p>
        <input
          v-if="showPathInput"
          :value="modelValue"
          class="input text-sm"
          placeholder="또는 경로/URL 직접 입력"
          @input="$emit('update:modelValue', $event.target.value)"
        />
      </div>
    </div>
    <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { uploadProductImage } from '@/services/storage'
import ProductImage from './ProductImage.vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  folder: { type: String, default: 'products' },
  alt: { type: String, default: '' },
  showPathInput: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue'])

const uploading = ref(false)
const error = ref('')
const localPreview = ref('')

const previewPath = computed(() => localPreview.value || props.modelValue)

async function onFileSelect(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return

  uploading.value = true
  error.value = ''
  localPreview.value = URL.createObjectURL(file)

  try {
    const { url } = await uploadProductImage(file, props.folder)
    emit('update:modelValue', url)
  } catch (err) {
    error.value = err.message || '업로드에 실패했습니다.'
    localPreview.value = ''
  } finally {
    uploading.value = false
  }
}
</script>
