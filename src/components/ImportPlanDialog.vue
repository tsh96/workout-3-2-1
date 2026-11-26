<script setup lang="ts">
import { Dumbbell, Timer } from 'lucide-vue-next'
import { computed } from 'vue'
import ModalDialog from './ui/ModalDialog.vue'
import { countSets } from '../lib/storage'
import { estimatePlanSeconds, formatActivityTarget, formatClock } from '../lib/format'
import type { WorkoutPlan } from '../lib/types'

const props = defineProps<{
  open: boolean
  /** The plan the link carried, or null when the link couldn't be read. */
  plan: WorkoutPlan | null
  /** True when the same plan is already in this device's list. */
  alreadySaved: boolean
}>()

const emit = defineEmits<{ close: []; add: []; openExisting: [] }>()

const summary = computed(() => {
  const plan = props.plan
  if (!plan) return ''
  return [
    `${plan.routine.length} 个动作`,
    `${countSets(plan.routine)} 组`,
    `预计 ${formatClock(estimatePlanSeconds(plan))}`,
  ].join(' · ')
})
</script>

<template>
  <ModalDialog :open="open" :title="plan ? '添加分享的计划' : '链接打不开'" @close="emit('close')">
    <template v-if="plan">
      <p class="text-[11px] font-extrabold tracking-[0.16em] text-muted">收到一个计划</p>
      <h2 class="mt-1 break-words text-[22px] font-black leading-tight tracking-tight">
        {{ plan.name }}
      </h2>
      <p class="tnum mt-1.5 text-[13px] font-bold text-work">{{ summary }}</p>

      <ol class="-mx-1 mt-3.5 flex max-h-[40vh] flex-col gap-1.5 overflow-y-auto px-1">
        <li
          v-for="(activity, index) in plan.routine"
          :key="activity.id"
          class="flex h-12 shrink-0 items-center gap-2.5 rounded-[14px] bg-ground px-3"
        >
          <span class="tnum w-5 text-[12px] font-extrabold text-faint">{{
            String(index + 1).padStart(2, '0')
          }}</span>
          <Dumbbell
            v-if="activity.mode === 'reps'"
            :size="15"
            :stroke-width="2.1"
            class="shrink-0 text-work"
          />
          <Timer v-else :size="15" :stroke-width="2.1" class="shrink-0 text-rest" />
          <span class="min-w-0 flex-grow truncate text-[14px] font-bold">{{ activity.name }}</span>
          <span class="tnum shrink-0 text-[13px] font-extrabold">{{
            formatActivityTarget(activity)
          }}</span>
        </li>
      </ol>

      <p v-if="alreadySaved" class="mt-3.5 text-[13px] font-semibold leading-relaxed text-muted">
        你的计划里已经有一模一样的「{{ plan.name }}」，不用再添加一次。
      </p>

      <div class="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          class="h-[52px] rounded-[18px] bg-raised text-[15px] font-extrabold transition active:scale-[0.98]"
          @click="emit('close')"
        >
          {{ alreadySaved ? '关闭' : '不用了' }}
        </button>
        <button
          type="button"
          class="h-[52px] rounded-[18px] bg-work-fill text-[15px] font-black text-work-on transition active:scale-[0.98]"
          @click="alreadySaved ? emit('openExisting') : emit('add')"
        >
          {{ alreadySaved ? '打开计划' : '添加到我的计划' }}
        </button>
      </div>
    </template>

    <template v-else>
      <h2 class="text-[18px] font-black">链接打不开</h2>
      <p class="mt-2.5 text-[14px] font-semibold leading-relaxed text-muted">
        这个分享链接不完整或已损坏，可能是复制时少了一截。请让对方重新分享一次。
      </p>
      <button
        type="button"
        class="mt-5 h-[52px] w-full rounded-[18px] bg-raised text-[15px] font-extrabold transition active:scale-[0.98]"
        @click="emit('close')"
      >
        知道了
      </button>
    </template>
  </ModalDialog>
</template>
