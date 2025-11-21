import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logout, updateUser } from '@/store/authSlice'
import { 
  Menu,
  LogOut,
  Settings,
  BarChart3,
  Users,
  FileText,
  Target,
  Calendar,
  ShoppingCart,
  Wrench,
  MapPin
} from 'lucide-react'
import {
  DashboardOverview,
  StaffManagement,
  InventoryManagement,
  ReportsManagement
} from '../../components/manager'
import NotificationBell from '@/components/common/NotificationBell'
import WorkQueue from '@/components/technician/WorkQueue'
import BookingManagement from '@/components/admin/BookingManagement'
import OrdersManagement from '@/components/admin/OrdersManagement'
import { CenterService } from '@/services/centerService'
import './manager.scss'

export default function ManagerDashboard() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const user = useAppSelector(state => state.auth.user)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activePage, setActivePage] = useState('reports')
  const [centerName, setCenterName] = useState<string>('')

  useEffect(() => {
    const loadCenterName = async () => {
      if (user?.centerName) {
        setCenterName(user.centerName)
        return
      }

      if (user?.centerId) {
        try {
          const center = await CenterService.getCenterById(user.centerId)
          setCenterName(center.centerName)
          if (center.centerName && !user.centerName) {
            dispatch(updateUser({ centerName: center.centerName }))
          }
        } catch (error) {
          console.error('Failed to load center name:', error)
          setCenterName('Chi nhánh')
        }
      } else {
        setCenterName('Chi nhánh')
      }
    }

    loadCenterName()
  }, [user?.centerId, user?.centerName, dispatch])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/auth/login')
  }

  const renderPageContent = () => {
    switch (activePage) {
      case 'reports':
        return <ReportsManagement />
      case 'staff':
        return <StaffManagement />
      case 'bookings':
        return <BookingManagement managerCenterId={user?.centerId} />
      case 'orders':
        return <OrdersManagement managerCenterId={user?.centerId} />
      case 'workqueue':
        return <WorkQueue mode="staff" />
      case 'inventory':
        return <InventoryManagement />
      // settings tab removed
      default:
        return <DashboardOverview onNavigate={setActivePage} />
    }
  }

  return (
    <div className="manager-dashboard" style={{ display: 'flex', minHeight: '100vh', fontFamily: '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif' }}>
      {/* Manager Header */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: sidebarCollapsed ? '80px' : '280px',
        right: 0,
        height: '64px',
        background: '#fff',
        borderBottom: '1px solid var(--border-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        zIndex: 1003,
        transition: 'left 0.3s ease'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          background: '#FFF8E5',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: '300',
          color: '#D4A017',
          flexShrink: 1,
          minWidth: 0,
          overflow: 'hidden'
        }}>
          <MapPin size={16} style={{ flexShrink: 0 }} />
          <span style={{ 
            overflow: 'hidden', 
            textOverflow: 'ellipsis', 
            whiteSpace: 'nowrap' 
          }}>{centerName || 'Chi nhánh'}</span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
          <div className="manager-user-menu" onClick={handleLogout}>
            <div className="manager-header-avatar">
              M
            </div>
            <span style={{ 
              fontSize: '14px', 
              fontWeight: '300', 
              color: 'var(--text-primary)'
            }}>
              Người dùng Quản lý
            </span>
            <LogOut size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div 
        style={{
          width: sidebarCollapsed ? '80px' : '280px',
          background: '#fff',
          borderRight: '1px solid var(--border-primary)',
          transition: 'width 0.3s ease',
          position: 'fixed',
          height: '100vh',
          zIndex: 1004,
          top: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Scrollable Content */}
        <div style={{ 
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: sidebarCollapsed ? '16px 8px' : '24px'
        }}>
          {/* Logo */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            marginBottom: '32px',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start'
          }}>
            <img 
              src="/src/assets/images/10.webp" 
              alt="Logo" 
              style={{ 
                width: '40px', 
                height: '40px', 
                objectFit: 'contain',
                marginRight: sidebarCollapsed ? '0' : '12px'
              }}
            />
            {!sidebarCollapsed && (
              <div>
                <h1 style={{ 
                  fontSize: '20px', 
                  fontWeight: '700', 
                  color: 'var(--text-primary)',
                  margin: '0'
                }}>
                  AutoEV
                </h1>
                <p style={{ 
                  fontSize: '12px', 
                  color: 'var(--text-secondary)',
                  margin: '0'
                }}>
                  EV Service Center
                </p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav>
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ 
                fontSize: '12px', 
                fontWeight: '300', 
                color: 'var(--text-tertiary)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                margin: '0 0 12px 0',
                display: sidebarCollapsed ? 'none' : 'block'
              }}>
                Tổng quan
              </h3>
              <div 
                onClick={() => setActivePage('reports')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                  padding: sidebarCollapsed ? '12px 8px' : '12px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  color: activePage === 'reports' ? '#FFD875' : 'var(--text-secondary)',
                  background: activePage === 'reports' ? '#FFF8E5' : 'transparent',
                  fontWeight: '300',
                  marginBottom: '4px',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  if (activePage !== 'reports') {
                    e.currentTarget.style.background = '#FFF8E5'
                    e.currentTarget.style.color = '#FFD875'
                  }
                }}
                onMouseLeave={(e) => {
                  if (activePage !== 'reports') {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = 'var(--text-secondary)'
                  }
                }}
              >
                <BarChart3 size={20} style={{ marginRight: sidebarCollapsed ? '0' : '12px' }} />
                {!sidebarCollapsed && 'Báo cáo'}
              </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ 
                fontSize: '12px', 
                fontWeight: '300', 
                color: 'var(--text-tertiary)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                margin: '0 0 12px 0',
                display: sidebarCollapsed ? 'none' : 'block'
              }}>
                Quản lý
              </h3>
              {[ 
                { icon: Users, label: 'Nhân viên', page: 'staff' },
                { icon: Calendar, label: 'Đặt lịch', page: 'bookings' },
                { icon: ShoppingCart, label: 'Đơn hàng', page: 'orders' },
                { icon: Wrench, label: 'Hàng đợi công việc', page: 'workqueue' },
                { icon: Target, label: 'Kho', page: 'inventory' }
              ].map((item, index) => (
                <div 
                  key={index}
                  onClick={() => setActivePage(item.page)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                    padding: sidebarCollapsed ? '12px 4px' : '12px 16px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    color: activePage === item.page ? '#FFD875' : 'var(--text-secondary)',
                    background: activePage === item.page ? '#FFF8E5' : 'transparent',
                    transition: 'all 0.2s ease',
                    marginBottom: '4px'
                  }}
                  onMouseEnter={(e) => {
                    if (activePage !== item.page) {
                      e.currentTarget.style.background = '#FFF8E5'
                      e.currentTarget.style.color = '#FFD875'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activePage !== item.page) {
                      e.currentTarget.style.background = 'transparent'
                      e.currentTarget.style.color = 'var(--text-secondary)'
                    }
                  }}
                >
                  <item.icon size={20} style={{ marginRight: sidebarCollapsed ? '0' : '12px' }} />
                  {!sidebarCollapsed && item.label}
                </div>
              ))}
            </div>
          </nav>
        </div>

        {/* Sidebar Toggle - Fixed at bottom */}
        <div style={{ 
          padding: sidebarCollapsed ? '16px 12px' : '16px 24px',
          borderTop: '1px solid #e5e7eb',
          background: '#fff',
          flexShrink: 0
        }}>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              width: '100%',
              padding: sidebarCollapsed ? '10px' : '12px 16px',
              background: '#FFD875',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: sidebarCollapsed ? '0' : '8px',
              fontSize: '14px',
              fontWeight: '300',
              transition: 'all 0.2s ease',
              minWidth: 0
            }}
          >
            <Menu size={16} style={{ flexShrink: 0 }} />
            {!sidebarCollapsed && <span>Thu gọn</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div 
        style={{
          marginLeft: sidebarCollapsed ? '80px' : '280px',
          padding: '32px',
          paddingTop: '96px', // Add space for header
          background: '#fff',
          minHeight: '100vh',
          transition: 'margin-left 0.3s ease',
          width: sidebarCollapsed ? 'calc(100% - 80px)' : 'calc(100% - 280px)',
          maxWidth: 'none'
        }}
      >
        {renderPageContent()}
      </div>
    </div>
  )
}