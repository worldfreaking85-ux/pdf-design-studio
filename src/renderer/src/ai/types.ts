import type { CategoryGroup } from './newsReport'

/** agent = acts on the page · plan = proposes, you approve · ask = answers only. */
export type AgentMode = 'agent' | 'plan' | 'ask'

export type PermissionStatus = 'pending' | 'allowed' | 'denied'

/** A file attached to a chat message. */
export interface Attachment {
  id: string
  name: string
  kind: 'image' | 'text'
  /** Image asset id (kind = image). */
  assetId?: string
  /** File contents (kind = text). */
  text?: string
}

export type ChatMessage =
  | { id: string; role: 'me'; text: string; attachments?: Attachment[] }
  | { id: string; role: 'ai'; kind: 'text'; text: string }
  /** `applied` = Agent mode already put it on the page. */
  | { id: string; role: 'ai'; kind: 'code'; intro: string; code: string; applied?: boolean }
  | { id: string; role: 'ai'; kind: 'typing' }
  /** Category breakdown after "News completed". */
  | { id: string; role: 'ai'; kind: 'report'; total: number; groups: CategoryGroup[] }
  /** Allow / Deny question; the answer is kept so the buttons show the decision. */
  | { id: string; role: 'ai'; kind: 'permission'; text: string; status: PermissionStatus }
  /** Offer to turn attached files (+ typed text) into a news story. */
  | {
      id: string
      role: 'ai'
      kind: 'attachments'
      newsText: string
      attachments: Attachment[]
      /** News number once added. */
      addedAs: number | null
    }
