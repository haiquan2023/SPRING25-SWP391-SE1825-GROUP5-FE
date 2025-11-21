import React from 'react'

interface CustomerInfoFormProps {
  customerInfo: {
    fullName: string
    phone: string
    email: string
  }
  isAutoFilled: boolean
  readOnly?: boolean
}

export default function CustomerInfoForm({
  customerInfo,
  isAutoFilled,
  readOnly = false
}: CustomerInfoFormProps) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: '8px',
      padding: '20px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '16px'
      }}>
        <div style={{
          width: '24px',
          height: '24px',
          borderRadius: '50%',
          background: '#666',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '12px',
          fontWeight: 500
        }}>1</div>
        <h3 style={{
          fontSize: '14px',
          fontWeight: 500,
          margin: 0,
          color: 'var(--text-primary)'
        }}>Thông tin khách hàng</h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Họ tên <span style={{color: '#ef4444'}}>*</span>
          </label>
          <input
            type="text"
            value={customerInfo.fullName}
            readOnly={readOnly}
            placeholder="Nhập họ và tên"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: isAutoFilled ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: readOnly ? 'var(--bg-secondary)' : '#fff',
              cursor: readOnly ? 'not-allowed' : 'text',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
        </div>

        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Số điện thoại <span style={{color: '#ef4444'}}>*</span>
          </label>
          <input
            type="text"
            value={customerInfo.phone}
            readOnly={readOnly}
            placeholder="Tối thiểu 10 chữ số"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: isAutoFilled ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: readOnly ? 'var(--bg-secondary)' : '#fff',
              cursor: readOnly ? 'not-allowed' : 'text',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
        </div>

        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Email <span style={{color: '#ef4444'}}>*</span>
          </label>
          <input
            type="email"
            value={customerInfo.email}
            readOnly={readOnly}
            placeholder="vidu@gmail.com"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: isAutoFilled ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: readOnly ? 'var(--bg-secondary)' : '#fff',
              cursor: readOnly ? 'not-allowed' : 'text',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
        </div>
      </div>
    </div>
  )
}
