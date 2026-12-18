<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { useCommentStore } from '@/stores/comment'

interface IProps {
  id: string
  postUserId: string
  postId: string
  userId: string
}

const props = withDefaults(defineProps<IProps>(), {})
const emit = defineEmits(['delete'])
const commentStore = useCommentStore()

const userStore = useUserStore()
const currentUser = computed(() => userStore.currentUser)
const isCommentOwner = computed(() => Boolean(props.userId && props.userId === currentUser.value?._id))

const deleteModal = ref(false)
const isDeleting = ref(false)

const deleteComment = async () => {
  if (isDeleting.value) return
  isDeleting.value = true
  try {
    await commentStore.deleteComment(props.postId, props.id)
    deleteModal.value = false
    emit('delete')
  } finally {
    isDeleting.value = false
  }
}

const openDeleteModal = () => {
  deleteModal.value = true
}
</script>
<template>
  <div v-if="isCommentOwner" class="ml-auto">
    <div
      v-if="deleteModal"
      data-cy="delete-comment-modal"
      class="z-100 fixed w-screen h-screen top-0 left-0 bg-black/20 flex items-center justify-center"
    >
      <div class="bg-white px-6 py-4 flex flex-col gap-4 font-medium rounded-lg shadow-lg">
        <h3 class="text-lg">Are you sure to delete this comment?</h3>
        <div class="flex flex-row gap-2">
          <button
            type="button"
            data-cy="confirm-delete-comment-btn"
            :disabled="isDeleting"
            @click="deleteComment"
            class="px-3 py-2 rounded-lg text-white bg-red-500 hover:bg-red-600 flex-grow disabled:opacity-50"
          >
            Delete
          </button>
          <button
            type="button"
            data-cy="cancel-delete-comment-btn"
            @click="deleteModal = false"
            class="px-3 py-2 rounded-lg bg-white border border-slate-200 flex-grow"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
    <button
      type="button"
      data-cy="delete-comment-btn"
      title="Delete comment"
      aria-label="Delete comment"
      @click="openDeleteModal"
      class="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
    >
      <i class="block w-[18px] h-[18px] i-fas-trash"></i>
    </button>
  </div>
</template>
