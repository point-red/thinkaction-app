<script setup lang="ts">
import { computed } from 'vue'
import { parseMentions } from '@/lib/mentions'

export interface MentionRef {
  _id?: string
  userId?: string
  username?: string
}

interface Props {
  text?: string
  mentions?: MentionRef[]
}

const props = withDefaults(defineProps<Props>(), {
  text: '',
  mentions: () => []
})

const segments = computed(() => parseMentions(props.text ?? ''))

const getMentionRoute = (username: string) => {
  const matched = props.mentions?.find(
    (m) => m.username?.toLowerCase() === username.toLowerCase()
  )
  const targetId = matched?.userId ?? matched?._id
  if (targetId) {
    return { path: `/user/${targetId}` }
  }
  return { path: '/find', query: { q: username } }
}
</script>

<template>
  <span class="whitespace-pre-wrap break-words" data-cy="mention-text">
    <template v-for="(seg, idx) in segments" :key="idx">
      <router-link
        v-if="seg.type === 'mention' && seg.username"
        :to="getMentionRoute(seg.username)"
        data-cy="mention-link"
        class="text-[#3D8AF7] font-medium hover:underline"
      >
        {{ seg.value }}
      </router-link>
      <template v-else>{{ seg.value }}</template>
    </template>
  </span>
</template>
