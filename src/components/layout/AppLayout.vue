<template>
  <div class="min-h-screen bg-gray-50">
    <AppHeader />
    <AppSidebar />
    <main class="min-h-[calc(100vh-7rem)] p-4 lg:p-6">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { RouterView } from 'vue-router'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'
</script>
