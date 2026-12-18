export interface MentionSegment {
  type: 'text' | 'mention'
  value: string
  username?: string
}

export interface ActiveMentionQuery {
  query: string
  startIndex: number
  endIndex: number
}

/**
 * Matches @username tokens where username may contain letters, digits, dots, underscores, or hyphens,
 * while excluding trailing dots (e.g. "@john.doe." -> username "john.doe", trailing "." stays text).
 */
export const MENTION_REGEX = /(^|[^a-zA-Z0-9._-])@([a-zA-Z0-9._-]*[a-zA-Z0-9_-])/g

export function parseMentions(text: string): MentionSegment[] {
  if (!text) return []

  const segments: MentionSegment[] = []
  let lastIndex = 0
  const regex = new RegExp(MENTION_REGEX.source, 'g')
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    const prefix = match[1] ?? ''
    const username = match[2]
    const mentionStart = match.index + prefix.length
    const mentionEnd = mentionStart + 1 + username.length

    if (mentionStart > lastIndex) {
      segments.push({
        type: 'text',
        value: text.slice(lastIndex, mentionStart)
      })
    }

    segments.push({
      type: 'mention',
      value: `@${username}`,
      username
    })

    lastIndex = mentionEnd
  }

  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      value: text.slice(lastIndex)
    })
  }

  return segments
}

export function extractMentionUsernames(text: string): string[] {
  const seen = new Set<string>()
  for (const seg of parseMentions(text)) {
    if (seg.type === 'mention' && seg.username) {
      seen.add(seg.username)
    }
  }
  return Array.from(seen)
}

export function getActiveMentionQuery(
  text: string,
  caretPosition: number
): ActiveMentionQuery | null {
  const beforeCaret = text.slice(0, caretPosition)
  const match = beforeCaret.match(/(?:^|[^a-zA-Z0-9._-])@([a-zA-Z0-9._-]*)$/)
  if (!match) return null

  const query = match[1] ?? ''
  const atIndex = beforeCaret.lastIndexOf('@')
  if (atIndex === -1) return null

  return {
    query,
    startIndex: atIndex,
    endIndex: caretPosition
  }
}
