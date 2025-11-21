import React from 'react'
import { Search, Plus } from 'lucide-react'

interface SearchCustomerInputProps {
  searchQuery: string
  setSearchQuery: (value: string) => void
  searchResults: any[]
  onSelectCustomer: (customer: any) => void
  onOpenCreateModal: () => void
}

export default function SearchCustomerInput({
  searchQuery,
  setSearchQuery,
  searchResults,
  onSelectCustomer,
  onOpenCreateModal
}: SearchCustomerInputProps) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ display: 'flex', gap: '12px', position: 'relative' }}>
        {/* Search Input */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={16} style={{
            position: 'absolute',
            left: '0',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-tertiary)',
            zIndex: 1
          }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nhập tên, số điện thoại hoặc email để tìm khách hàng"
            style={{
              width: '100%',
              padding: '10px 0 10px 28px',
              border: 'none',
              borderBottom: '1px solid var(--border-primary)',
              background: 'transparent',
              fontSize: '13px',
              fontWeight: 300,
              color: 'var(--text-primary)',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />

          {/* Dropdown Results */}
          {searchResults.length > 0 && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              marginTop: '4px',
              background: '#fff',
              borderRadius: '8px',
              border: '1px solid rgba(255, 216, 117, 0.3)',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              maxHeight: '300px',
              overflowY: 'auto',
              zIndex: 1000
            }}>
              {searchResults.map((customer) => (
                <div
                  key={customer.customerId}
                  onClick={() => onSelectCustomer(customer)}
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border-primary)',
                    transition: 'background 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 216, 117, 0.1)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 300,
                    color: 'var(--text-primary)',
                    marginBottom: '4px'
                  }}>
                    {customer.userFullName}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    fontWeight: 300,
                    color: 'var(--text-secondary)'
                  }}>
                    {customer.userPhoneNumber} • {customer.userEmail}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create New Customer Button */}
        <button
          onClick={onOpenCreateModal}
          style={{
            padding: '12px 24px',
            border: 'none',
            borderRadius: '8px',
            background: '#FFD875',
            color: '#000',
            fontSize: '13px',
            fontWeight: 300,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#FFE599'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#FFD875'
          }}
        >
          <Plus size={16} />
          Tạo khách mới
        </button>
      </div>
    </div>
  )
}
