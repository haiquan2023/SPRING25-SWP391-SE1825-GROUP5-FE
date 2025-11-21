import React, { useState, useEffect, useRef } from 'react'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { 
  setConversations, 
  setActiveConversation, 
  addMessage, 
  addTypingUser, 
  removeTypingUser,
  markMessagesAsRead 
} from '@/store/chatSlice'
import { ChatService } from '@/services/chatService'
import signalRService from '@/services/signalRService'
import { normalizeImageUrl } from '@/utils/imageUrl'
import type { ChatMessage, ChatConversation } from '@/types/chat'
import { 
  MessageCircle, 
  Send, 
  Paperclip, 
  Users, 
  Search,
  MoreVertical,
  Phone,
  Video,
  Info
} from 'lucide-react'
import toast from 'react-hot-toast'
import './StaffChat.scss'

const StaffChat: React.FC = () => {
  const dispatch = useAppDispatch()
  const { conversations, activeConversationId, messages, typingUsers } = useAppSelector((state) => state.chat)
  const authUser = useAppSelector((state) => state.auth.user)
  
  const [messageInput, setMessageInput] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Get active conversation
  const activeConversation = conversations.find(conv => conv.id === activeConversationId)
  const conversationMessages = activeConversationId ? messages[activeConversationId] || [] : []
  const conversationTypingUsers = activeConversationId ? typingUsers[activeConversationId] || [] : []

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv => 
    conv.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.lastMessage?.content.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Load conversations on mount
  useEffect(() => {
    loadConversations()
    setupSignalR()
  }, [])

  // Auto scroll to bottom when new messages
  useEffect(() => {
    scrollToBottom()
  }, [conversationMessages])

  // Mark messages as read when conversation changes
  useEffect(() => {
    if (activeConversationId && authUser) {
      markConversationAsRead()
    }
  }, [activeConversationId])

  const loadConversations = async () => {
    try {
      setIsLoading(true)
      const response = await ChatService.getConversations()
      dispatch(setConversations(response))
      
      // Auto-select first conversation if exists
      if (response.length > 0) {
        dispatch(setActiveConversation(response[0].id))
        await loadMessages(response[0].id)
      }
    } catch (error) {
      console.error('Failed to load conversations:', error)
      toast.error('Không thể tải danh sách cuộc trò chuyện')
    } finally {
      setIsLoading(false)
    }
  }

  const loadMessages = async (conversationId: string) => {
    try {
      const response = await ChatService.getConversationMessages(Number(conversationId), 1, 50)
      // Messages will be handled by the existing message loading logic
    } catch (error) {
      console.error('Failed to load messages:', error)
      toast.error('Không thể tải tin nhắn')
    }
  }

  const setupSignalR = () => {
    // Connect to SignalR for staff
    if (authUser?.id) {
      signalRService.connect()
    }

    // Handle incoming messages
    signalRService.setOnMessageReceived((messageData) => {
      const message: ChatMessage = {
        id: String(messageData.messageId),
        conversationId: String(messageData.conversationId),
        senderId: String(messageData.senderUserId),
        senderName: messageData.senderName,
        content: messageData.content,
        timestamp: messageData.createdAt,
        type: messageData.type || 'text',
        isRead: false,
        messageStatus: 'sent',
        attachments: messageData.attachments?.map(att => ({
          id: att.id,
          type: att.type,
          url: normalizeImageUrl(att.url),
          name: att.name,
          size: att.size
        })) || []
      }

      dispatch(addMessage({
        conversationId: message.conversationId,
        message,
        currentUserId: String(authUser?.id || '')
      }))
    })

    // Handle typing indicators
    signalRService.setOnTypingStarted((userId: string, conversationId: string) => {
      dispatch(addTypingUser({ conversationId, userId }))
    })

    signalRService.setOnTypingStopped((userId: string, conversationId: string) => {
      dispatch(removeTypingUser({ conversationId, userId }))
    })

    // Handle new conversations
    signalRService.setOnNewConversation(() => {
      loadConversations()
    })
  }

  const handleConversationSelect = async (conversation: ChatConversation) => {
    dispatch(setActiveConversation(conversation.id))
    await loadMessages(conversation.id)
    
    // Join conversation room
    await signalRService.joinConversation(conversation.id)
  }

  const markConversationAsRead = async () => {
    if (!activeConversationId || !authUser) return

    try {
      await ChatService.markAsRead(activeConversationId)
      
      // Mark unread messages as read in Redux
      const unreadMessages = conversationMessages.filter(msg => 
        !msg.isRead && msg.senderId !== String(authUser.id)
      )
      
      if (unreadMessages.length > 0) {
        const messageIds = unreadMessages.map(msg => msg.id)
        dispatch(markMessagesAsRead({ 
          conversationId: activeConversationId, 
          messageIds 
        }))
      }
    } catch (error) {
      console.error('Failed to mark as read:', error)
    }
  }

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !activeConversationId || !authUser || isSending) return

    const content = messageInput.trim()
    setMessageInput('')
    setIsSending(true)

    try {
      await ChatService.sendMessageToConversation(
        Number(activeConversationId),
        content
      )
      
      // Message will be received via SignalR
      toast.success('Đã gửi tin nhắn')
    } catch (error) {
      console.error('Failed to send message:', error)
      toast.error('Không thể gửi tin nhắn')
      setMessageInput(content) // Restore message
    } finally {
      setIsSending(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const getOnlineStatus = () => {
    // Mock online status - in real app, get from SignalR
    return Math.random() > 0.3 ? 'online' : 'offline'
  }

  if (isLoading) {
    return (
      <div className="staff-chat">
        <div className="staff-chat__loading">
          <div className="staff-chat__loading-spinner"></div>
          <span>Đang tải cuộc trò chuyện...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="staff-chat">
      {/* Header */}
      <div className="staff-chat__header">
        <div className="staff-chat__header-left">
          <div className="staff-chat__header-icon">
            <MessageCircle size={24} />
          </div>
          <div className="staff-chat__header-info">
            <h1 className="staff-chat__title">Chat với khách hàng</h1>
            <p className="staff-chat__subtitle">Hỗ trợ khách hàng trực tuyến</p>
          </div>
        </div>
        <div className="staff-chat__header-right">
          <div className="staff-chat__stats">
            <div className="staff-chat__stat">
              <span className="staff-chat__stat-number">{conversations.length}</span>
              <span className="staff-chat__stat-label">Cuộc trò chuyện</span>
            </div>
            <div className="staff-chat__stat">
              <span className="staff-chat__stat-number">
                {conversations.filter(c => c.unreadCount > 0).length}
              </span>
              <span className="staff-chat__stat-label">Chưa đọc</span>
            </div>
          </div>
          <div className="staff-chat__staff-info">
            <div className="staff-chat__staff-avatar">
              {authUser?.fullName?.charAt(0)?.toUpperCase() || 'S'}
            </div>
            <div className="staff-chat__staff-details">
              <span className="staff-chat__staff-name">
                {authUser?.fullName || 'Staff'}
              </span>
              <span className="staff-chat__staff-status">
                <span className="staff-chat__status-dot"></span>
                Đang hoạt động
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="staff-chat__content">
        {/* Sidebar */}
        <div className="staff-chat__sidebar">
          <div className="staff-chat__sidebar-header">
            <div className="staff-chat__search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Tìm kiếm cuộc trò chuyện..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="staff-chat__search-input"
              />
            </div>
          </div>

          <div className="staff-chat__conversations">
            {filteredConversations.length === 0 ? (
              <div className="staff-chat__empty">
                <MessageCircle size={48} />
                <p>Chưa có cuộc trò chuyện nào</p>
              </div>
            ) : (
              filteredConversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`staff-chat__conversation ${
                    activeConversationId === conversation.id ? 'active' : ''
                  }`}
                  onClick={() => handleConversationSelect(conversation)}
                >
                  <div className="staff-chat__conversation-avatar">
                    <div className="staff-chat__avatar-circle">
                      {getInitials(conversation.customerName || 'KH')}
                    </div>
                    <div className={`staff-chat__status-indicator ${getOnlineStatus()}`}></div>
                  </div>
                  <div className="staff-chat__conversation-content">
                    <div className="staff-chat__conversation-header">
                      <span className="staff-chat__conversation-name">
                        {conversation.customerName || 'Khách hàng'}
                      </span>
                      <span className="staff-chat__conversation-time">
                        {conversation.lastMessage && formatTime(conversation.lastMessage.timestamp)}
                      </span>
                    </div>
                    <div className="staff-chat__conversation-preview">
                      <span className="staff-chat__last-message">
                        {conversation.lastMessage?.content || 'Chưa có tin nhắn'}
                      </span>
                      {conversation.unreadCount > 0 && (
                        <span className="staff-chat__unread-badge">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="staff-chat__chat-area">
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="staff-chat__chat-header">
                <div className="staff-chat__chat-header-left">
                  <div className="staff-chat__chat-avatar">
                    <div className="staff-chat__avatar-circle">
                      {getInitials(activeConversation.customerName || 'KH')}
                    </div>
                    <div className={`staff-chat__status-indicator ${getOnlineStatus()}`}></div>
                  </div>
                  <div className="staff-chat__chat-info">
                    <h3 className="staff-chat__chat-name">
                      {activeConversation.customerName || 'Khách hàng'}
                    </h3>
                    <p className="staff-chat__chat-status">
                      {getOnlineStatus() === 'online' ? 'Đang hoạt động' : 'Offline'}
                    </p>
                  </div>
                </div>
                <div className="staff-chat__chat-header-right">
                  <button className="staff-chat__header-btn">
                    <Phone size={18} />
                  </button>
                  <button className="staff-chat__header-btn">
                    <Video size={18} />
                  </button>
                  <button className="staff-chat__header-btn">
                    <Info size={18} />
                  </button>
                  <button className="staff-chat__header-btn">
                    <MoreVertical size={18} />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="staff-chat__messages">
                {conversationMessages.length === 0 ? (
                  <div className="staff-chat__no-messages">
                    <MessageCircle size={64} />
                    <h3>Chưa có tin nhắn nào</h3>
                    <p>Hãy bắt đầu cuộc trò chuyện với khách hàng!</p>
                  </div>
                ) : (
                  conversationMessages.map((message, index) => {
                    const isOwn = message.senderId === String(authUser?.id)
                    const showDate = index === 0 || 
                      formatDate(message.timestamp) !== formatDate(conversationMessages[index - 1].timestamp)
                    
                    return (
                      <React.Fragment key={message.id}>
                        {showDate && (
                          <div className="staff-chat__date-divider">
                            <span>{formatDate(message.timestamp)}</span>
                          </div>
                        )}
                        <div className={`staff-chat__message ${isOwn ? 'own' : 'other'}`}>
                          {!isOwn && (
                            <div className="staff-chat__message-avatar">
                              {getInitials(message.senderName || 'KH')}
                            </div>
                          )}
                          <div className="staff-chat__message-content">
                            {!isOwn && (
                              <div className="staff-chat__message-sender">
                                {message.senderName}
                              </div>
                            )}
                            <div className="staff-chat__message-bubble">
                              {message.content}
                            </div>
                            <div className="staff-chat__message-time">
                              {formatTime(message.timestamp)}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    )
                  })
                )}

                {/* Typing Indicator */}
                {conversationTypingUsers.length > 0 && (
                  <div className="staff-chat__typing">
                    <div className="staff-chat__typing-avatar">
                      {getInitials('KH')}
                    </div>
                    <div className="staff-chat__typing-bubble">
                      <div className="staff-chat__typing-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="staff-chat__input-container">
                <button className="staff-chat__attach-btn">
                  <Paperclip size={20} />
                </button>
                <div className="staff-chat__input-wrapper">
                  <textarea
                    ref={inputRef}
                    className="staff-chat__input"
                    placeholder="Nhập tin nhắn..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    rows={1}
                  />
                </div>
                <button
                  className="staff-chat__send-btn"
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() || isSending}
                >
                  <Send size={20} />
                </button>
              </div>
            </>
          ) : (
            <div className="staff-chat__no-conversation">
              <MessageCircle size={80} />
              <h3>Chọn cuộc trò chuyện</h3>
              <p>Chọn một cuộc trò chuyện từ danh sách bên trái để bắt đầu chat với khách hàng</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default StaffChat
