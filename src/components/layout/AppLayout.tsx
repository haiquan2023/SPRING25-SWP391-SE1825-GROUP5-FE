import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { getCurrentUser } from '@/store/authSlice'
import AppHeader from './AppHeader'
import MinimizedContactWidget from '@/components/chat/MinimizedContactWidget'
import { ChatWidgetButton, ChatWidget } from '@/components/chat'
import { Footer } from '@/components/common'

import './AppLayout.scss'

export default function AppLayout() {
  const user = useAppSelector((s) => s.auth.user)
  const token = useAppSelector((s) => s.auth.token)
  const dispatch = useAppDispatch()
  const location = useLocation()
  const hasEmailBanner = user && !user.emailVerified
  const lastFetchUserIdRef = useRef<number | null>(null)

  // Hide chat widget and button on contact page
  const isContactPage = location.pathname === '/contact'

  useEffect(() => {
    const fetchCustomerIdIfNeeded = async () => {
      if (!token || !user) {
        lastFetchUserIdRef.current = null
        return
      }

      const currentUserId = (user.userId ?? user.id ?? null) as number | null

      if (user.customerId) {
        lastFetchUserIdRef.current = currentUserId
        return
      }

      if (lastFetchUserIdRef.current === currentUserId) {
        return
      }

      lastFetchUserIdRef.current = currentUserId

      try {
        await dispatch(getCurrentUser()).unwrap()
      } catch {
        // Silently fail
      }
    }

    fetchCustomerIdIfNeeded()
  }, [dispatch, token, user])

  return (
    <div className="app-layout">
      <AppHeader />
      <main className={`main-content ${hasEmailBanner ? 'has-email-banner' : ''}`}>
        <Outlet />
      </main>
      <Footer />
      {!isContactPage && <ChatWidgetButton />}
      {!isContactPage && <ChatWidget />}
      <MinimizedContactWidget />
    </div>
  )
}

