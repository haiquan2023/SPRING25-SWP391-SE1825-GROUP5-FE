import React, { useState } from 'react'
import { Gift } from 'lucide-react'

interface Promotion {
  promotionId: number
  code: string
  description: string
  discountType: string
  discountValue: number
  expiryDate: string
  isActive: boolean
}

interface PromotionSectionProps {
  promotions: Promotion[]
  selectedPromotionId: number | null
  onSelectPromotion: (promotionId: number | null) => void
}

export default function PromotionSection({
  promotions,
  selectedPromotionId,
  onSelectPromotion
}: PromotionSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const availablePromotions = promotions.filter(p => p.isActive)
  const hasPromotions = availablePromotions.length > 0

  return (
    <div style={{
      background: '#fff',
      borderRadius: '8px',
      padding: '20px'
    }}>
      {/* Header */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: hasPromotions ? 'pointer' : 'default',
          outline: 'none'
        }}
        disabled={!hasPromotions}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Gift size={18} color="#4A9782" />
          <h3 style={{
            fontSize: '14px',
            fontWeight: 500,
            margin: 0,
            color: 'var(--text-primary)'
          }}>
            Khuyến mãi {hasPromotions ? `(${availablePromotions.length})` : ''}
          </h3>
        </div>
        {hasPromotions && (
          <svg 
            width="16" 
            height="16" 
            viewBox="0 0 16 16" 
            fill="none"
            style={{
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s'
            }}
          >
            <path d="M4 6L8 10L12 6" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </button>

      {/* Empty State */}
      {!hasPromotions && (
        <p style={{
          fontSize: '12px',
          color: 'var(--text-secondary)',
          margin: '8px 0 0 0'
        }}>
          Khách hàng không có khuyến mãi khả dụng
        </p>
      )}

      {/* Promotion List */}
      {isExpanded && hasPromotions && (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {availablePromotions.map((promotion) => {
            const isSelected = selectedPromotionId === promotion.promotionId
            return (
              <div
                key={promotion.promotionId}
                onClick={() => onSelectPromotion(isSelected ? null : promotion.promotionId)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '12px',
                  border: `1px solid ${isSelected ? '#4A9782' : 'var(--border-primary)'}`,
                  borderRadius: '6px',
                  background: isSelected ? '#e6f2f0' : '#fff',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  style={{
                    width: '18px',
                    height: '18px',
                    marginTop: '2px',
                    cursor: 'pointer'
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    marginBottom: '4px'
                  }}>
                    {promotion.code}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    marginBottom: '4px'
                  }}>
                    {promotion.description}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    color: '#ef4444'
                  }}>
                    Hết hạn: {new Date(promotion.expiryDate).toLocaleDateString('vi-VN')}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
