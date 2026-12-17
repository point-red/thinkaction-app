<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import dayjs from 'dayjs'
import { getFile } from '@/lib/connection'
import { useCommentStore } from '@/stores/comment'
import { extractMentionUsernames } from '@/lib/mentions'
import type { ThinkActionProgress } from '@/modules/types/think-action'
import MentionTextarea from '@/modules/main/components/mention-textarea.vue'

interface Props {
  open: boolean
  postId: string
  progressList: ThinkActionProgress[]
  initialIndex?: number
}

const props = withDefaults(defineProps<Props>(), {
  initialIndex: 0
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'commented', payload: { progressId: string; message: string }): void
}>()

const commentStore = useCommentStore()
const currentIndex = ref(props.initialIndex)
const commentText = ref('')
const isSubmitting = ref(false)
const feedbackMessage = ref('')

const activeProgress = computed(() => props.progressList[currentIndex.value] ?? null)

watch(
  () => [props.open, props.initialIndex],
  ([isOpen, idx]) => {
    if (isOpen) {
      currentIndex.value = typeof idx === 'number' ? idx : 0
      commentText.value = ''
      feedbackMessage.value = ''
    }
  }
)

const goPrev = () => {
  if (currentIndex.value > 0) {
    currentIndex.value -= 1
    feedbackMessage.value = ''
  }
}

const goNext = () => {
  if (currentIndex.value < props.progressList.length - 1) {
    currentIndex.value += 1
    feedbackMessage.value = ''
  }
}

const submitProgressComment = async () => {
  const message = commentText.value.trim()
  const progress = activeProgress.value
  if (!message || !progress?._id || isSubmitting.value) return

  isSubmitting.value = true
  feedbackMessage.value = ''
  try {
    const mentions = extractMentionUsernames(message)
    await commentStore.postComment(props.postId, message, {
      progressId: progress._id,
      ...(mentions.length > 0 ? { mentions } : {})
    })
    commentText.value = ''
    feedbackMessage.value = 'Comment sent!'
    emit('commented', { progressId: progress._id, message })
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div
    v-if="props.open && activeProgress"
    data-cy="progress-story-viewer"
    class="fixed inset-0 z-100 bg-black/90 flex flex-col items-center justify-between p-4"
    @click.self="emit('close')"
  >
    <!-- Top progress indicators & close -->
    <div class="w-full max-w-md flex flex-col gap-2">
      <div class="flex gap-1">
        <div
          v-for="(item, idx) in props.progressList"
          :key="item._id"
          class="h-1 flex-1 rounded-full transition-colors"
          :class="idx <= currentIndex ? 'bg-white' : 'bg-white/30'"
        ></div>
      </div>
      <div class="flex items-center justify-between text-white">
        <div class="text-xs opacity-80">
          Progress {{ currentIndex + 1 }} / {{ props.progressList.length }}
          <span v-if="activeProgress.createdDate">
            · {{ dayjs(activeProgress.createdDate).fromNow() }}
          </span>
        </div>
        <button
          type="button"
          data-cy="close-progress-viewer-btn"
          @click="emit('close')"
          class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-xl"
          aria-label="Close progress viewer"
        >
          &times;
        </button>
      </div>
    </div>

    <!-- Main story content -->
    <div class="relative w-full max-w-md flex-1 flex flex-col items-center justify-center my-4">
      <button
        v-if="currentIndex > 0"
        type="button"
        data-cy="progress-prev-btn"
        @click="goPrev"
        class="absolute left-2 z-10 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
        aria-label="Previous progress"
      >
        ‹
      </button>

      <div class="w-full bg-slate-900 rounded-xl overflow-hidden shadow-2xl">
        <swiper-container
          v-if="activeProgress.photo && activeProgress.photo.length > 0"
          navigation="true"
          class="w-full max-h-[55vh]"
        >
          <swiper-slide v-for="(photo, pIdx) in activeProgress.photo" :key="pIdx">
            <img
              :src="getFile(photo)"
              alt="Progress photo"
              class="w-full max-h-[55vh] object-contain bg-black"
            />
          </swiper-slide>
        </swiper-container>
        <div
          v-else
          class="w-full h-48 flex items-center justify-center bg-slate-800 text-slate-300 px-6 text-center"
        >
          <span>{{ activeProgress.caption || 'Progress update' }}</span>
        </div>

        <div v-if="activeProgress.caption" class="p-4 text-white text-sm" data-cy="progress-caption">
          {{ activeProgress.caption }}
        </div>
      </div>

      <button
        v-if="currentIndex < props.progressList.length - 1"
        type="button"
        data-cy="progress-next-btn"
        @click="goNext"
        class="absolute right-2 z-10 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
        aria-label="Next progress"
      >
        ›
      </button>
    </div>

    <!-- Bottom comment bar -->
    <div class="w-full max-w-md">
      <p
        v-if="feedbackMessage"
        data-cy="progress-comment-feedback"
        class="text-xs text-emerald-400 mb-1 text-center"
      >
        {{ feedbackMessage }}
      </p>
      <div class="flex items-end gap-2">
        <div class="flex-1">
          <MentionTextarea
            v-model="commentText"
            placeholder="Comment on this progress..."
            :rows="1"
          />
        </div>
        <button
          type="button"
          data-cy="progress-comment-submit-btn"
          :disabled="isSubmitting || !commentText.trim()"
          @click="submitProgressComment"
          class="btn btn-primary bg-[#3D8AF7] text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
        >
          KIRIM
        </button>
      </div>
    </div>
  </div>
</template>
