import React from 'react'
import { X } from 'lucide-react'

interface CustomerModalProps {
  isOpen: boolean
  onClose: () => void
  newAccountInfo: {
    fullName: string
    phone: string
    email: string
  }
  setNewAccountInfo: React.Dispatch<React.SetStateAction<{
    fullName: string
    phone: string
    email: string
  }>>
  onSubmit: () => void
  isCreating: boolean
}

export default function CustomerModal({
  isOpen,
  onClose,
  newAccountInfo,
  setNewAccountInfo,
  onSubmit,
  isCreating
}: CustomerModalProps) {
  if (!isOpen) return null

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999
      }} 
      onClick={onClose}
    >
      <div 
        style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '24px',
          maxWidth: '500px',
          width: '90%'
        }} 
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{
            fontSize: '14px',
            fontWeight: 300,
            margin: 0,
            color: 'var(--text-primary)'
          }}>Tạo khách hàng mới</h3>
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={20} style={{ color: 'var(--text-secondary)' }} />
          </button>
        </div>

        <div style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: 300,
              color: 'var(--text-secondary)',
              marginBottom: '6px'
            }}>Họ tên <span style={{color: '#ef4444'}}>*</span></label>
            <input
              type="text"
              value={newAccountInfo.fullName}
              onChange={(e) => setNewAccountInfo(prev => ({ ...prev, fullName: e.target.value }))}
              placeholder="Nhập họ tên"
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 300,
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: 300,
              color: 'var(--text-secondary)',
              marginBottom: '6px'
            }}>Số điện thoại <span style={{color: '#ef4444'}}>*</span></label>
            <input
              type="text"
              value={newAccountInfo.phone}
              onChange={(e) => setNewAccountInfo(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="0xxxxxxxxx"
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 300,
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: 300,
              color: 'var(--text-secondary)',
              marginBottom: '6px'
            }}>Email <span style={{color: '#ef4444'}}>*</span></label>
            <input
              type="email"
              value={newAccountInfo.email}
              onChange={(e) => setNewAccountInfo(prev => ({ ...prev, email: e.target.value }))}
              placeholder="email@example.com"
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 300,
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button
              onClick={onClose}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: 300,
                cursor: 'pointer'
              }}
            >
              Hủy
            </button>
            <button
              onClick={onSubmit}
              disabled={isCreating}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                background: '#FFD875',
                color: '#000',
                fontSize: '13px',
                fontWeight: 300,
                cursor: isCreating ? 'wait' : 'pointer',
                opacity: isCreating ? 0.6 : 1
              }}
            >
              {isCreating ? 'Đang tạo...' : 'Tạo khách hàng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
