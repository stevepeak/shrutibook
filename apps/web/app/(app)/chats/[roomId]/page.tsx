import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ChatRoomView } from '@/components/chat/chat-room-view'
import { getChatRoom } from '@/lib/chat'
import { getDb } from '@/lib/db'
import { getRequestSession } from '@/lib/request-session'

export const metadata: Metadata = { title: 'Chat' }

export default async function ChatRoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>
}) {
  const { roomId } = await params
  const db = getDb()
  const session = await getRequestSession()
  if (!session) redirect(`/login?redirectTo=/chats/${roomId}`)

  const room = await getChatRoom({ db, roomId })
  if (!room) notFound()

  return (
    <ChatRoomView roomId={room.id} name={room.name} selfId={session.user.id} />
  )
}
