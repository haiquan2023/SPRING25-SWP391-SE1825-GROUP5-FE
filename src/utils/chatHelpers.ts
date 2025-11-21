import signalRService from '@/services/signalRService'
import toast from 'react-hot-toast'

/**
 * Send message with retry logic
 * @param conversationId Conversation ID
 * @param content Message content
 * @param maxRetries Maximum number of retries (default: 3)
 * @returns Promise that resolves when message is sent successfully
 */
export const sendMessageWithRetry = async (
  conversationId: string,
  content: string,
  maxRetries = 3
): Promise<void> => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      await signalRService.sendMessage(conversationId, content)
      
      // Success!
      if (attempt > 0) {
        console.log(`✅ Message sent successfully after ${attempt + 1} attempts`)
      }
      return
    } catch (error) {
      console.error(`❌ Send message attempt ${attempt + 1}/${maxRetries} failed:`, error)
      
      // If this was the last attempt, handle failure
      if (attempt === maxRetries - 1) {
        toast.error('Không thể gửi tin nhắn. Vui lòng kiểm tra kết nối mạng.')
        
        // Store message in localStorage for later retry
        const pendingMessages = JSON.parse(localStorage.getItem('pendingMessages') || '[]')
        pendingMessages.push({
          conversationId,
          content,
          timestamp: new Date().toISOString(),
          attempts: maxRetries
        })
        localStorage.setItem('pendingMessages', JSON.stringify(pendingMessages))
        
        throw error
      }
      
      // Wait before retrying (exponential backoff: 1s, 2s, 3s)
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
      
      // If SignalR disconnected, try to reconnect before retrying
      if (!signalRService.getIsConnected()) {
        try {
          console.log('🔄 Reconnecting SignalR before retry...')
          await signalRService.connect()
          await signalRService.joinConversation(conversationId)
        } catch (reconnectError) {
          console.error('Failed to reconnect:', reconnectError)
        }
      }
    }
  }
}

/**
 * Retry sending pending messages from localStorage
 */
export const retryPendingMessages = async (): Promise<void> => {
  const pendingMessages = JSON.parse(localStorage.getItem('pendingMessages') || '[]')
  
  if (pendingMessages.length === 0) {
    return
  }
  
  console.log(`📤 Retrying ${pendingMessages.length} pending messages...`)
  
  const failedMessages: any[] = []
  
  for (const msg of pendingMessages) {
    try {
      await sendMessageWithRetry(msg.conversationId, msg.content, 2) // Only 2 retries for pending
      console.log(`✅ Pending message sent successfully`)
    } catch (error) {
      console.error('Failed to send pending message:', error)
      failedMessages.push(msg)
    }
  }
  
  // Update localStorage with only failed messages
  if (failedMessages.length > 0) {
    localStorage.setItem('pendingMessages', JSON.stringify(failedMessages))
    toast.error(`Không thể gửi ${failedMessages.length} tin nhắn. Sẽ thử lại sau.`)
  } else {
    localStorage.removeItem('pendingMessages')
    toast.success('Đã gửi tất cả tin nhắn đang chờ')
  }
}

/**
 * Get count of pending messages
 */
export const getPendingMessageCount = (): number => {
  const pendingMessages = JSON.parse(localStorage.getItem('pendingMessages') || '[]')
  return pendingMessages.length
}

/**
 * Clear all pending messages
 */
export const clearPendingMessages = (): void => {
  localStorage.removeItem('pendingMessages')
}
