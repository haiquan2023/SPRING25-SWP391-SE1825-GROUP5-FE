import { useEffect, useState } from 'react'
import * as signalR from '@microsoft/signalr'
import signalRService from '@/services/signalRService'
import './ConnectionStatus.scss'

const ConnectionStatus = () => {
  const [isConnected, setIsConnected] = useState(true)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [showBanner, setShowBanner] = useState(false)

  useEffect(() => {
    // Listen to connection status changes
    signalRService.setOnConnectionStatusChanged((connected: boolean) => {
      setIsConnected(connected)
      setIsReconnecting(false)
      
      // Show banner when disconnected
      if (!connected) {
        setShowBanner(true)
      } else {
        // Hide banner after 2 seconds when reconnected
        setTimeout(() => setShowBanner(false), 2000)
      }
    })

    // Check connection state periodically
    const checkInterval = setInterval(() => {
      const state = signalRService.getConnectionState()
      
      if (state === signalR.HubConnectionState.Reconnecting) {
        setIsReconnecting(true)
        setShowBanner(true)
      } else if (state === signalR.HubConnectionState.Disconnected) {
        setIsConnected(false)
        setShowBanner(true)
      } else if (state === signalR.HubConnectionState.Connected) {
        setIsConnected(true)
        setIsReconnecting(false)
      }
    }, 1000)

    // Initial check
    const initialState = signalRService.getConnectionState()
    setIsConnected(initialState === signalR.HubConnectionState.Connected)

    return () => {
      clearInterval(checkInterval)
    }
  }, [])

  // Don't show banner if connected
  if (!showBanner) {
    return null
  }

  return (
    <div className={`connection-status ${isReconnecting ? 'reconnecting' : isConnected ? 'connected' : 'disconnected'}`}>
      <div className="connection-status__content">
        {isReconnecting && (
          <>
            <span className="connection-status__icon">🔄</span>
            <span className="connection-status__text">Đang kết nối lại...</span>
          </>
        )}
        {!isReconnecting && !isConnected && (
          <>
            <span className="connection-status__icon">⚠️</span>
            <span className="connection-status__text">
              Mất kết nối - Tin nhắn có thể không gửi được
            </span>
          </>
        )}
        {!isReconnecting && isConnected && (
          <>
            <span className="connection-status__icon">✅</span>
            <span className="connection-status__text">Đã kết nối lại</span>
          </>
        )}
      </div>
    </div>
  )
}

export default ConnectionStatus
