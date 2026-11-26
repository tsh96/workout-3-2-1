<script setup lang="ts">
import { Check, Copy, Share2, X } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ModalDialog from './ui/ModalDialog.vue'
import { countSets } from '../lib/storage'
import { buildShareUrl } from '../lib/share'
import type { WorkoutPlan } from '../lib/types'

const props = defineProps<{ open: boolean; plan: WorkoutPlan }>()
const emit = defineEmits<{ close: [] }>()

const planName = computed(() => props.plan.name || '未命名计划')
const shareUrl = computed(() => buildShareUrl(props.plan))
const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

const linkInput = ref<HTMLInputElement | null>(null)
const copyState = ref<'idle' | 'copied' | 'manual'>('idle')
let copyResetTimer = 0

watch(
  () => props.open,
  () => {
    clearTimeout(copyResetTimer)
    copyState.value = 'idle'
  },
)

function selectLink() {
  linkInput.value?.focus()
  linkInput.value?.select()
}

/** The legacy path still works over plain http (a phone on the dev server's LAN address). */
function copyBySelection() {
  selectLink()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  }
}

async function copyLink() {
  let copied = false
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    copied = true
  } catch {
    copied = copyBySelection()
  }

  // When neither way is allowed, leave the link selected so a long-press copies it.
  copyState.value = copied ? 'copied' : 'manual'
  if (!copied) selectLink()

  clearTimeout(copyResetTimer)
  copyResetTimer = window.setTimeout(() => (copyState.value = 'idle'), 2400)
}

async function shareLink() {
  try {
    await navigator.share({
      title: planName.value,
      text: `一起练「${planName.value}」：${props.plan.routine.length} 个动作，${countSets(props.plan.routine)} 组`,
      url: shareUrl.value,
    })
    emit('close')
  } catch {
    // Dismissing the share sheet rejects too; the dialog stays so copying is still an option.
  }
}

onBeforeUnmount(() => clearTimeout(copyResetTimer))
</script>

<template>
  <ModalDialog :open="open" title="分享计划" @close="emit('close')">
    <div class="flex items-start justify-between gap-3">
      <h2 class="pt-2 text-[18px] font-black">分享计划</h2>
      <button
        type="button"
        aria-label="关闭"
        class="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-raised transition active:scale-95"
        @click="emit('close')"
      >
        <X :size="18" :stroke-width="2.4" />
      </button>
    </div>
    <p class="mt-1.5 text-[14px] font-semibold leading-relaxed text-muted">
      对方打开这个链接，就能把「{{ planName }}」添加到自己的计划里。链接里只有动作安排，不含训练记录。
    </p>

    <label for="shareLink" class="sr-only">分享链接</label>
    <input
      id="shareLink"
      ref="linkInput"
      :value="shareUrl"
      type="text"
      readonly
      spellcheck="false"
      class="mt-4 h-12 w-full rounded-2xl border border-line bg-ground px-4 text-[13px] font-semibold text-muted outline-none focus:border-work"
      @focus="selectLink"
    />
    <p v-if="copyState === 'manual'" class="mt-2 px-1 text-[12px] font-bold text-prep">
      没能自动复制，链接已选中，请手动复制
    </p>
    <p class="sr-only" aria-live="polite">{{ copyState === 'copied' ? '链接已复制' : '' }}</p>

    <div class="mt-4 grid gap-2.5" :class="canNativeShare ? 'grid-cols-2' : 'grid-cols-1'">
      <button
        type="button"
        class="flex h-[52px] items-center justify-center gap-2 rounded-[18px] text-[15px] transition active:scale-[0.98]"
        :class="
          canNativeShare
            ? 'bg-raised font-extrabold'
            : 'bg-work-fill font-black text-work-on'
        "
        @click="copyLink"
      >
        <Check v-if="copyState === 'copied'" :size="17" :stroke-width="2.6" />
        <Copy v-else :size="17" :stroke-width="2.2" />
        {{ copyState === 'copied' ? '已复制' : '复制链接' }}
      </button>
      <button
        v-if="canNativeShare"
        type="button"
        class="flex h-[52px] items-center justify-center gap-2 rounded-[18px] bg-work-fill text-[15px] font-black text-work-on transition active:scale-[0.98]"
        @click="shareLink"
      >
        <Share2 :size="17" :stroke-width="2.4" />
        分享…
      </button>
    </div>
  </ModalDialog>
</template>
