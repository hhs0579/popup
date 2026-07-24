<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="$emit('cancel')"
    >
      <div class="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 class="text-lg font-semibold text-slate-900">{{ title }}</h3>
        <p class="mt-2 text-sm text-gray-600">{{ message }}</p>
        <div v-if="showInput" class="mt-4">
          <input
            v-model="inputValue"
            class="input"
            :placeholder="inputPlaceholder"
            @keyup.enter="confirm"
          />
        </div>
        <div class="mt-6 flex justify-end gap-2">
          <button class="btn btn-secondary" @click="$emit('cancel')">취소</button>
          <button
            class="btn"
            :class="danger ? 'btn-danger' : 'btn-primary'"
            :disabled="showInput && !inputValue.trim()"
            @click="confirm"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  show: Boolean,
  title: { type: String, default: '확인' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: '확인' },
  danger: Boolean,
  showInput: Boolean,
  inputPlaceholder: { type: String, default: '' },
})

const emit = defineEmits(['confirm', 'cancel'])

const inputValue = ref('')

watch(
  () => props.show,
  (val) => {
    if (val) inputValue.value = ''
  },
)

function confirm() {
  emit('confirm', inputValue.value)
}
</script>
