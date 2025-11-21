import React, { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  ShoppingCart,
  User,
  Download,
  Wrench,
  Package,
  Gift,
  Layers,
  Phone,
  Settings,
  Zap,
  Brain,
  Calendar,
  LogOut,
  ChevronDown,
  LayoutDashboard
} from 'lucide-react'
// NotificationBell removed per request
import NavigationDropdown, { type MenuItem } from './NavigationDropdown'
import logo from '@/assets/images/logo-black.webp'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logout, syncFromLocalStorage } from '@/store/authSlice'
import { AuthService } from '@/services'
import toast from 'react-hot-toast'

const NewAppHeader: React.FC = () => {
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [showUserDropdown, setShowUserDropdown] = useState(false)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((s) => s.auth.user)
  const cart = useAppSelector((s) => s.cart)

  // Sync localStorage on mount
  useEffect(() => {
    dispatch(syncFromLocalStorage())
  }, [dispatch])

  // Debug user state
  useEffect(() => {
  }, [user])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.user-dropdown-container')) {
        setShowUserDropdown(false)
      }
    }

      document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      // Try to call API logout first (may fail if token expired)
      try {
        await AuthService.logout()
      } catch (apiError) {
        // Continue with local logout even if API fails
      }

      // Always clear local state
      dispatch(logout())
      toast.success('Đăng xuất thành công!')
      navigate('/')
    } catch (error) {
      // Force clear local state even if everything fails
    dispatch(logout())
    toast.success('Đăng xuất thành công!')
    navigate('/')
  }
  }

  const renderAvatar = () => {
    const size = 28
    const borderRadius = '9999px'
    const style: React.CSSProperties = {
      width: size,
      height: size,
      borderRadius,
      objectFit: 'cover',
      background: '#e5e7eb',
      display: 'block'
    }
    const initials = (user?.fullName || user?.email || 'U')
      .split(' ')
      .map((p) => p.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('')

    if (user?.avatar) {
      return <img src={String(user.avatar)} alt={user.fullName || 'User'} style={style} />
    }
    return (
      <div style={{
        ...style,
        color: '#ffffff',
        background: '#f97316',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 700
      }}>
        {initials}
      </div>
    )
  }

  // Menu items
  const menuItems: MenuItem[] = [
    {
      id: 'services',
      label: 'Dịch vụ',
      href: '/services'
    },
    {
      id: 'products',
      label: 'Sản phẩm',
      href: '/products'
    },
    {
      id: 'promotions',
      label: 'Ưu đãi',
      href: '/promotions',
    },
    {
      id: 'contact',
      label: 'Liên hệ',
      href: '/contact',
      icon: <Phone size={16} />
    }
  ]

  // Hàm lấy dashboard URL dựa trên role
  const getDashboardUrl = (): string | null => {
    if (!user?.role) return null

    const role = user.role.toUpperCase()
    switch (role) {
      case 'STAFF':
        return '/staff'
      case 'TECHNICIAN':
        return '/technician'
      case 'MANAGER':
        return '/manager'
      case 'ADMIN':
        return '/admin'
      default:
        return null
    }
  }

  // Kiểm tra user có role cần hiển thị nút dashboard không
  const shouldShowDashboardButton = (): boolean => {
    if (!user?.role) return false
    const role = user.role.toUpperCase()
    return ['STAFF', 'TECHNICIAN', 'MANAGER', 'ADMIN'].includes(role)
  }

  // Right items (icons and buttons)
  const rightItems = (
    <>
      {/* Download App Section - removed as requested */}

      {/* Notification Bell removed */}

      {/* Shopping Cart - Only show when logged in */}
      {user && (
      <NavLink
        to="/cart"
        className="header-icon-btn"
        aria-label="Shopping cart"
      >
        <ShoppingCart size={20} />
        {cart.itemCount > 0 && (
          <span className="cart-badge">{cart.itemCount}</span>
        )}
      </NavLink>
      )}

      {/* Login/User Section */}
      {user ? (
          <div className="user-dropdown-container">
            <button
              className="header-icon-btn"
            onMouseEnter={() => setShowUserDropdown(true)}
            onMouseLeave={() => setShowUserDropdown(false)}
            aria-label="User menu"
          >
            {renderAvatar()}
            </button>

          <div
            className={`dropdown ${showUserDropdown ? 'active' : ''}`}
            onMouseEnter={() => setShowUserDropdown(true)}
            onMouseLeave={() => setShowUserDropdown(false)}
          >
            <div className="dropdown-simple-content">
              <div className="dropdown-item">
                <NavLink to="/profile" className="dropdown-link">
                  {renderAvatar()}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span className="dropdown-label" style={{ fontWeight: 700 }}>{user?.fullName || 'Người dùng'}</span>
                    <span style={{ fontSize: 12, color: '#64748b' }}>{user?.email || ''}</span>
                  </div>
                </NavLink>
              </div>
              {/* Dashboard Link - Only show for staff, technician, manager, admin */}
              {shouldShowDashboardButton() && getDashboardUrl() && (
                <div className="dropdown-item">
                  <NavLink to={getDashboardUrl()!} className="dropdown-link">
                    <LayoutDashboard size={16} />
                    <span className="dropdown-label">Quay lại Dashboard</span>
                  </NavLink>
                </div>
              )}
              <div className="dropdown-item">
                  <button
                  className="dropdown-link dropdown-link--logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                  <span className="dropdown-label">Đăng xuất</span>
                  </button>
                </div>
              </div>
          </div>
        </div>
      ) : (
          <NavLink
            to="/auth/login"
            className="login-btn"
          >
            Đăng nhập
          </NavLink>
      )}

    </>
  )

  return (
      <NavigationDropdown
        menuItems={menuItems}
        logo={{
          src: logo,
          alt: 'EV Service Center',
          href: '/',
          custom: (
            <div className="header-logo-combo">
              <div className="header-logo-icon">
                <Zap size={16} />
              </div>
              <span className="header-logo-text">EV Service Center</span>
            </div>
          )
        }}
        rightItems={rightItems}
        className="modern-header"
        transitionDuration={300}
        mobileBreakpoint={0}
        showMobileMenu={showMobileMenu}
        onMobileMenuToggle={setShowMobileMenu}
      headerHeight="56px"
        dropdownShadow="0 8px 30px rgba(0, 0, 0, 0.12)"
      hoverColor="#FFD875"
      activeColor="#FFD875"
    />
  )
}

export default NewAppHeader
