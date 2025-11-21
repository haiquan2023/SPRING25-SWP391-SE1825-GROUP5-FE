import React, { useEffect, useRef, useState, useCallback } from 'react'
import type { ChatMessage, ChatUser, ChatConversation } from '@/types/chat'
import { ChatService } from '@/services/chatService'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'
import toast from 'react-hot-toast'
import './MessageList.scss'

interface MessageListProps {
  conversationId: string
  messages: ChatMessage[]
  currentUser: ChatUser | null
  conversation?: ChatConversation | null
  typingUserIds?: string[]
  onReply?: (messageId: string) => void
  onEdit?: (messageId: string, content: string) => void
  onDelete?: (messageId: string) => void
  onLoadMore?: (messages: ChatMessage[]) => void
  className?: string
}

const MessageList: React.FC<MessageListProps> = ({
  conversationId,
  messages,
  currentUser,
  conversation,
  typingUserIds = [],
  onReply,
  onEdit,
  onDelete,
  onLoadMore,
  className = ''
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const loadMoreTriggerRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [isInitialLoad, setIsInitialLoad] = useState(true)
  const previousScrollHeight = useRef<number>(0)

  // Auto scroll to bottom on initial load and new messages
  useEffect(() => {
    if (isInitialLoad && messages.length > 0) {
      scrollToBottom()
      setIsInitialLoad(false)
    }
  }, [messages.length, isInitialLoad])

  // Scroll to bottom when new message arrives (not from pagination)
  useEffect(() => {
    const container = messagesContainerRef.current
    if (!container) return

    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100
    if (isNearBottom || typingUserIds.length > 0) {
      scrollToBottom()
    }
  }, [messages, typingUserIds])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Load more messages
  const loadMoreMessages = useCallback(async () => {
    if (isLoading || !hasMore || !conversationId) return

    setIsLoading(true)
    try {
      const nextPage = page + 1
      const response = await ChatService.getConversationMessages(
        parseInt(conversationId),
        nextPage,
        50
      )

      if (response.success && response.data) {
        const newMessages = Array.isArray(response.data)
          ? response.data
          : response.data.messages || []

        if (newMessages.length === 0) {
          setHasMore(false)
          toast('Đã tải hết tin nhắn', { icon: '📭' })
        } else {
          // Transform messages to match ChatMessage format
          const formattedMessages = newMessages.map((msg: any) => ({
            id: String(msg.messageId || msg.id || ''),
            conversationId: conversationId,
            senderId: String(msg.senderUserId || msg.senderId || ''),
            senderName: msg.senderName || 'User',
            content: msg.content || '',
            timestamp: msg.createdAt || msg.timestamp || new Date().toISOString(),
            type: msg.type || 'text',
            isRead: msg.isRead || false,
            messageStatus: msg.messageStatus || 'sent',
            attachments: msg.attachments || [],
            replyToMessageId: msg.replyToMessageId ? String(msg.replyToMessageId) : undefined
          }))

          // Call parent handler to add messages to Redux
          if (onLoadMore) {
            onLoadMore(formattedMessages)
          }

          setPage(nextPage)

          if (newMessages.length < 50) {
            setHasMore(false)
          }
        }
      }
    } catch (error) {
      console.error('Failed to load more messages:', error)
      toast.error('Không thể tải thêm tin nhắn')
    } finally {
      setIsLoading(false)
    }
  }, [conversationId, page, hasMore, isLoading, onLoadMore])

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const trigger = loadMoreTriggerRef.current
    const container = messagesContainerRef.current
    if (!trigger || !container) return

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry.isIntersecting && hasMore && !isLoading) {
          // Save scroll position before loading
          previousScrollHeight.current = container.scrollHeight
          loadMoreMessages()
        }
      },
      {
        root: container,
        threshold: 0.1
      }
    )

    observer.observe(trigger)
    return () => observer.disconnect()
  }, [hasMore, isLoading, loadMoreMessages])

  // Maintain scroll position after loading more messages
  useEffect(() => {
    const container = messagesContainerRef.current
    if (!container || previousScrollHeight.current === 0) return

    const newScrollHeight = container.scrollHeight
    const scrollDiff = newScrollHeight - previousScrollHeight.current

    if (scrollDiff > 0) {
      container.scrollTop = scrollDiff
      previousScrollHeight.current = 0
    }
  }, [messages.length])

  if (messages.length === 0) {
    return (
      <div className={`message-list message-list--empty ${className}`}>
        <div className="message-list__empty">
          <div className="message-list__empty-icon">💬</div>
          <p className="message-list__empty-text">Chưa có tin nhắn nào</p>
          <p className="message-list__empty-subtext">Hãy bắt đầu cuộc trò chuyện!</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`message-list ${className}`} ref={messagesContainerRef}>
      {/* Load more trigger */}
      <div ref={loadMoreTriggerRef} className="message-list__load-trigger">
        {isLoading && (
          <div className="message-list__loading">
            <div className="message-list__spinner" />
            <span>Đang tải tin nhắn...</span>
          </div>
        )}
        {!hasMore && messages.length > 50 && (
          <div className="message-list__no-more">
            <span>📭 Đã tải hết tin nhắn</span>
          </div>
        )}
      </div>

      {messages.map((message, index) => {
        const prevMessage = index > 0 ? messages[index - 1] : null
        // Compare as strings to ensure correct comparison
        const currentUserIdStr = currentUser?.id ? String(currentUser.id) : ''
        const messageSenderIdStr = String(message.senderId)
        const isOwn = currentUserIdStr === messageSenderIdStr

        // Determine if we should show sender info
        const showSenderInfo = !prevMessage ||
          prevMessage.senderId !== message.senderId ||
          (new Date(message.timestamp).getTime() - new Date(prevMessage.timestamp).getTime()) > 5 * 60 * 1000 // 5 minutes

        // Determine if we should show timestamp
        const showTimestamp = !prevMessage ||
          (new Date(message.timestamp).getTime() - new Date(prevMessage.timestamp).getTime()) > 5 * 60 * 1000 ||
          index === messages.length - 1

        return (
          <MessageBubble
            key={message.id}
            message={message}
            isOwn={isOwn}
            showSenderInfo={showSenderInfo}
            showTimestamp={showTimestamp}
            onReply={onReply}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )
      })}
      {conversation && typingUserIds.length > 0 && (
        <TypingIndicator conversation={conversation} typingUserIds={typingUserIds} />
      )}
      <div ref={messagesEndRef} />
    </div>
  )
}

export default MessageList
