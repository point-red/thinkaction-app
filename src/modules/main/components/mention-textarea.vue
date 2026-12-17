<script setup lang="ts">
import { ref, nextTick } from 'vue'
import client from '@/lib/connection'
import { getActiveMentionQuery } from '@/lib/mentions'
import { getFile } from '@/lib/connection'

export interface MentionUser {
  _id: string
  username: string
  fullname?: string
  photo?: string
}

interface Props {
  modelValue: string
  placeholder?: string
  rows?: number
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  placeholder: 'Leave a comment',
  rows: 2
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'select-mention', user: MentionUser): void
}>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const suggestions = ref<MentionUser[]>([])
const showDropdown = ref(false)
const activeIndex = ref(0)
const activeRange = ref<{ startIndex: number; endIndex: number } | null>(null)

let debounceTimer: ReturnType<typeof setTimeout> | null = null

const searchUsers = async (query: string) => {
  try {
    const response = await client().get('/users/search', {
      params: { username: query }
    })
    const list = response.data?.data ?? []
    suggestions.value = Array.isArray(list) ? list : []
    showDropdown.value = suggestions.value.length > 0
    activeIndex.value = 0
  } catch {
    suggestions.value = []
    showDropdown.value = false
  }
}

const handleInput = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  const value = target.value
  emit('update:modelValue', value)

  const caret = target.selectionStart ?? value.length
  const active = getActiveMentionQuery(value, caret)

  if (debounceTimer) clearTimeout(debounceTimer)

  if (active && active.query.length >= 1) {
    activeRange.value = { startIndex: active.startIndex, endIndex: active.endIndex }
    debounceTimer = setTimeout(() => {
      searchUsers(active.query)
    }, 150)
  } else {
    activeRange.value = null
    showDropdown.value = false
    suggestions.value = []
  }
}

const selectSuggestion = async (user: MentionUser) => {
  if (!activeRange.value) return

  const { startIndex, endIndex } = activeRange.value
  const current = props.modelValue ?? ''
  const insertion = `@${user.username} `
  const updated = current.slice(0, startIndex) + insertion + current.slice(endIndex)

  emit('update:modelValue', updated)
  emit('select-mention', user)

  showDropdown.value = false
  suggestions.value = []
  activeRange.value = null

  await nextTick()
  if (textareaRef.value) {
    const nextCaret = startIndex + insertion.length
    textareaRef.value.focus()
    textareaRef.value.setSelectionRange(nextCaret, nextCaret)
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (!showDropdown.value || suggestions.value.length === 0) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % suggestions.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    activeIndex.value =
      (activeIndex.value - 1 + suggestions.value.length) % suggestions.value.length
  } else if (event.key === 'Enter' || event.key === 'Tab') {
    event.preventDefault()
    selectSuggestion(suggestions.value[activeIndex.value])
  } else if (event.key === 'Escape') {
    showDropdown.value = false
  }
}
</script>

<template>
  <div class="relative w-full">
    <textarea
      ref="textareaRef"
      :value="props.modelValue"
      :placeholder="props.placeholder"
      :rows="props.rows"
      data-cy="mention-textarea"
      class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#3D8AF7] resize-none bg-white"
      @input="handleInput"
      @keydown="handleKeydown"
    ></textarea>

    <div
      v-if="showDropdown && suggestions.length > 0"
      data-cy="mention-dropdown"
      class="absolute left-0 right-0 bottom-full mb-1 z-50 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto"
    >
      <button
        v-for="(user, idx) in suggestions"
        :key="user._id"
        type="button"
        data-cy="mention-option"
        class="w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100"
        :class="idx === activeIndex ? 'bg-slate-100' : ''"
        @mousedown.prevent="selectSuggestion(user)"
      >
        <img
          :src="user.photo ? getFile(user.photo) : '/profile.png'"
          alt="avatar"
          class="w-7 h-7 rounded-full object-cover bg-slate-200"
        />
        <div class="min-w-0">
          <p class="font-medium text-slate-800 truncate">@{{ user.username }}</p>
          <p v-if="user.fullname" class="text-xs text-slate-500 truncate">{{ user.fullname }}</p>
        </div>
      </button>
    </div>
  </div>
</template>
