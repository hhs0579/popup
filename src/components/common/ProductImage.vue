<template>
  <div
    class="relative flex items-center justify-center overflow-hidden rounded-lg bg-gray-100"
    :class="sizeClass"
  >
    <img
      v-if="!hasError && imagePath"
      :src="imagePath"
      :alt="alt"
      class="max-h-full max-w-full"
      :class="fitClass"
      @error="hasError = true"
    />
    <div
      v-else
      class="flex h-full w-full flex-col items-center justify-center bg-gray-200 text-gray-500"
    >
      <svg class="mb-1 h-8 w-8 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span class="text-xs">이미지 없음</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  imagePath: { type: String, default: '' },
  alt: { type: String, default: '' },
  size: { type: String, default: 'md' },
  /** contain: 전체 보임(기본) | cover: 영역 채움(잘릴 수 있음) */
  fit: { type: String, default: 'contain' },
})

const hasError = ref(false)

const sizeClass = computed(() => {
  const map = {
    sm: 'h-12 w-12',
    md: 'h-24 w-24',
    lg: 'h-32 w-32',
    xl: 'h-36 w-36',
    full: 'aspect-square w-full',
  }
  return map[props.size] || map.md
})

const fitClass = computed(() => {
  if (props.fit === 'cover') {
    return 'h-full w-full object-cover object-center'
  }
  return 'object-contain object-center'
})

watch(
  () => props.imagePath,
  () => {
    hasError.value = false
  },
)
</script>
