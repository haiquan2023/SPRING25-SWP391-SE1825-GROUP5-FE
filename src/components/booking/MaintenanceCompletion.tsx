import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import MaintenanceCompletionService, { ChecklistItem, AdditionalPart, PromotionApplied } from '@/services/maintenanceCompletionService'

interface MaintenanceCompletionProps {
  bookingId?: string
}

interface BookingDetails {
  id: string
  serviceName: string
  centerName: string
  centerAddress: string
  technicianName: string
  startTime: string
  endTime: string
  totalAmount: number
  status: string
}


const MaintenanceCompletion: React.FC<MaintenanceCompletionProps> = ({ bookingId: propBookingId }) => {
  const { bookingId: paramBookingId } = useParams<{ bookingId: string }>()
  const navigate = useNavigate()
  const bookingId = propBookingId || paramBookingId

  const [loading, setLoading] = useState(true)
  const [bookingDetails, setBookingDetails] = useState<BookingDetails | null>(null)
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [additionalParts, setAdditionalParts] = useState<AdditionalPart[]>([])
  const [promotions, setPromotions] = useState<PromotionApplied[]>([])
  const [rating, setRating] = useState(0)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (bookingId) {
      loadMaintenanceData()
    }
  }, [bookingId])

  const loadMaintenanceData = async () => {
    if (!bookingId) return
    
    try {
      setLoading(true)
      
      // Gọi API để lấy dữ liệu thật
      const data = await MaintenanceCompletionService.getMaintenanceCompletion(bookingId)
      
      setBookingDetails(data.bookingDetails)
      setChecklist(data.checklist)
      setAdditionalParts(data.additionalParts)
      setPromotions(data.promotions)

    } catch (error) {
      console.error('Error loading maintenance data:', error)
      toast.error('Không thể tải thông tin bảo dưỡng')
      
      // Fallback to mock data for development
      setBookingDetails({
        id: bookingId || '',
        serviceName: 'Bảo dưỡng định kỳ 10,000km',
        centerName: 'AutoEV Center Quận 7',
        centerAddress: '456 Đ. Nguyễn Thị Thập, Tân Phong, Quận 7',
        technicianName: 'Nguyễn Văn A',
        startTime: '2025-11-22T09:00:00',
        endTime: '2025-11-22T11:30:00',
        totalAmount: 850000,
        status: 'completed'
      })

      setChecklist([
        { id: '1', name: 'Kiểm tra hệ thống phanh', status: 'good', notes: 'Hoạt động tốt' },
        { id: '2', name: 'Kiểm tra lốp xe', status: 'attention', notes: 'Độ mòn 70%, nên thay trong 2 tháng tới' },
        { id: '3', name: 'Kiểm tra pin', status: 'good', notes: 'Dung lượng pin 95%' },
        { id: '4', name: 'Kiểm tra hệ thống điện', status: 'replace', notes: 'Cần thay cầu chì 15A' },
        { id: '5', name: 'Kiểm tra đèn chiếu sáng', status: 'good' }
      ])

      setAdditionalParts([
        { id: '1', name: 'Cầu chì 15A', quantity: 2, price: 25000, reason: 'Cầu chì cũ bị cháy' },
        { id: '2', name: 'Dầu phanh DOT4', quantity: 1, price: 120000, reason: 'Bổ sung dầu phanh' }
      ])

      setPromotions([
        { id: '1', name: 'Khuyến mãi khách hàng VIP', discountAmount: 50000, type: 'fixed' },
        { id: '2', name: 'Giảm giá 5% dịch vụ', discountAmount: 42500, type: 'percentage' }
      ])
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good':
        return <span className="status-icon good">✓</span>
      case 'attention':
        return <span className="status-icon attention">⚠</span>
      case 'replace':
        return <span className="status-icon replace">✗</span>
      default:
        return null
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'good': return 'Tốt'
      case 'attention': return 'Cần chú ý'
      case 'replace': return 'Cần thay thế'
      default: return ''
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount)
  }

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleRatingSubmit = async () => {
    if (!bookingId || rating === 0) {
      toast.error('Vui lòng chọn số sao đánh giá')
      return
    }

    try {
      await MaintenanceCompletionService.submitRating({
        bookingId,
        rating,
        feedback
      })
      toast.success('Cảm ơn bạn đã đánh giá!')
      setRating(0)
      setFeedback('')
    } catch (error) {
      console.error('Error submitting rating:', error)
      toast.error('Không thể gửi đánh giá. Vui lòng thử lại!')
    }
  }

  const downloadPDF = async () => {
    if (!bookingId) return

    try {
      const blob = await MaintenanceCompletionService.downloadMaintenanceReport(bookingId)
      
      // Tạo URL và download file
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `bao-cao-bao-duong-${bookingId}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      toast.success('Đã tải báo cáo PDF thành công!')
    } catch (error) {
      console.error('Error downloading PDF:', error)
      toast.error('Không thể tải báo cáo PDF. Vui lòng thử lại!')
    }
  }

  const bookNextService = () => {
    navigate('/booking')
  }

  if (loading) {
    return (
      <div className="maintenance-completion loading">
        <div className="loading-spinner">Đang tải...</div>
      </div>
    )
  }

  if (!bookingDetails) {
    return (
      <div className="maintenance-completion error">
        <h2>Không tìm thấy thông tin bảo dưỡng</h2>
        <button onClick={() => navigate('/')} className="btn-primary">
          Về trang chủ
        </button>
      </div>
    )
  }

  const additionalPartsTotal = additionalParts.reduce((sum, part) => sum + (part.price * part.quantity), 0)
  const promotionTotal = promotions.reduce((sum, promo) => sum + promo.discountAmount, 0)

  return (
    <div className="maintenance-completion">
      {/* Header */}
      <div className="completion-header">
        <div className="success-icon">🎉</div>
        <h1>Bảo dưỡng hoàn tất thành công!</h1>
        <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi</p>
      </div>

      {/* Booking Info */}
      <div className="completion-section">
        <h2>📋 Thông tin dịch vụ</h2>
        <div className="info-grid">
          <div className="info-item">
            <label>Dịch vụ:</label>
            <span>{bookingDetails.serviceName}</span>
          </div>
          <div className="info-item">
            <label>Trung tâm:</label>
            <span>{bookingDetails.centerName}</span>
          </div>
          <div className="info-item">
            <label>Địa chỉ:</label>
            <span>{bookingDetails.centerAddress}</span>
          </div>
          <div className="info-item">
            <label>Kỹ thuật viên:</label>
            <span>{bookingDetails.technicianName}</span>
          </div>
          <div className="info-item">
            <label>Thời gian:</label>
            <span>
              {formatDateTime(bookingDetails.startTime)} - {formatDateTime(bookingDetails.endTime)}
            </span>
          </div>
        </div>
      </div>

      {/* Checklist */}
      <div className="completion-section">
        <h2>✅ Kết quả kiểm tra</h2>
        <div className="checklist">
          {checklist.map(item => (
            <div key={item.id} className={`checklist-item ${item.status}`}>
              <div className="item-header">
                {getStatusIcon(item.status)}
                <span className="item-name">{item.name}</span>
                <span className={`item-status ${item.status}`}>
                  {getStatusText(item.status)}
                </span>
              </div>
              {item.notes && (
                <div className="item-notes">{item.notes}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Additional Parts */}
      {additionalParts.length > 0 && (
        <div className="completion-section">
          <h2>🔧 Phụ tùng phát sinh</h2>
          <div className="parts-list">
            {additionalParts.map(part => (
              <div key={part.id} className="part-item">
                <div className="part-info">
                  <span className="part-name">{part.name}</span>
                  <span className="part-quantity">x{part.quantity}</span>
                  <span className="part-price">{formatCurrency(part.price * part.quantity)}</span>
                </div>
                <div className="part-reason">{part.reason}</div>
              </div>
            ))}
            <div className="parts-total">
              <strong>Tổng phụ tùng: {formatCurrency(additionalPartsTotal)}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Promotions */}
      {promotions.length > 0 && (
        <div className="completion-section">
          <h2>🎁 Khuyến mãi áp dụng</h2>
          <div className="promotions-list">
            {promotions.map(promo => (
              <div key={promo.id} className="promotion-item">
                <span className="promo-name">{promo.name}</span>
                <span className="promo-discount">-{formatCurrency(promo.discountAmount)}</span>
              </div>
            ))}
            <div className="promotions-total">
              <strong>Tổng tiết kiệm: {formatCurrency(promotionTotal)}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Total Cost */}
      <div className="completion-section cost-summary">
        <h2>💰 Tổng kết chi phí</h2>
        <div className="cost-breakdown">
          <div className="cost-item">
            <span>Dịch vụ cơ bản:</span>
            <span>{formatCurrency(bookingDetails.totalAmount - additionalPartsTotal + promotionTotal)}</span>
          </div>
          {additionalPartsTotal > 0 && (
            <div className="cost-item">
              <span>Phụ tùng phát sinh:</span>
              <span>{formatCurrency(additionalPartsTotal)}</span>
            </div>
          )}
          {promotionTotal > 0 && (
            <div className="cost-item discount">
              <span>Khuyến mãi:</span>
              <span>-{formatCurrency(promotionTotal)}</span>
            </div>
          )}
          <div className="cost-total">
            <span>Tổng thanh toán:</span>
            <span>{formatCurrency(bookingDetails.totalAmount)}</span>
          </div>
        </div>
      </div>

      {/* Rating */}
      <div className="completion-section">
        <h2>⭐ Đánh giá dịch vụ</h2>
        <div className="rating-section">
          <div className="stars">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                className={`star ${rating >= star ? 'active' : ''}`}
                onClick={() => setRating(star)}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            placeholder="Chia sẻ trải nghiệm của bạn..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="feedback-input"
          />
          <button onClick={handleRatingSubmit} className="btn-secondary">
            Gửi đánh giá
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="completion-actions">
        <button onClick={downloadPDF} className="btn-secondary">
          📄 Tải báo cáo PDF
        </button>
        <button onClick={bookNextService} className="btn-primary">
          📅 Đặt lịch bảo dưỡng tiếp theo
        </button>
        <button onClick={() => navigate('/')} className="btn-secondary">
          🏠 Về trang chủ
        </button>
      </div>

      <style>{`
        .maintenance-completion {
          max-width: 800px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .completion-header {
          text-align: center;
          margin-bottom: 2rem;
          padding: 2rem;
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          border-radius: 12px;
        }

        .success-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }

        .completion-header h1 {
          margin: 0 0 0.5rem 0;
          font-size: 1.8rem;
          font-weight: 700;
        }

        .completion-header p {
          margin: 0;
          opacity: 0.9;
        }

        .completion-section {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
        }

        .completion-section h2 {
          margin: 0 0 1rem 0;
          font-size: 1.2rem;
          font-weight: 600;
          color: #374151;
        }

        .info-grid {
          display: grid;
          gap: 1rem;
        }

        .info-item {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid #f3f4f6;
        }

        .info-item label {
          font-weight: 500;
          color: #6b7280;
        }

        .checklist-item {
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 1rem;
          margin-bottom: 0.5rem;
        }

        .checklist-item.attention {
          border-color: #f59e0b;
          background: #fffbeb;
        }

        .checklist-item.replace {
          border-color: #ef4444;
          background: #fef2f2;
        }

        .item-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .status-icon {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: bold;
        }

        .status-icon.good {
          background: #10b981;
          color: white;
        }

        .status-icon.attention {
          background: #f59e0b;
          color: white;
        }

        .status-icon.replace {
          background: #ef4444;
          color: white;
        }

        .item-name {
          flex: 1;
          font-weight: 500;
        }

        .item-status {
          font-size: 0.8rem;
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
          font-weight: 500;
        }

        .item-status.good {
          background: #d1fae5;
          color: #065f46;
        }

        .item-status.attention {
          background: #fef3c7;
          color: #92400e;
        }

        .item-status.replace {
          background: #fee2e2;
          color: #991b1b;
        }

        .item-notes {
          margin-top: 0.5rem;
          font-size: 0.9rem;
          color: #6b7280;
          font-style: italic;
        }

        .part-item, .promotion-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 0;
          border-bottom: 1px solid #f3f4f6;
        }

        .part-info {
          display: flex;
          gap: 1rem;
          align-items: center;
        }

        .part-name {
          font-weight: 500;
        }

        .part-quantity {
          color: #6b7280;
        }

        .part-price, .promo-discount {
          font-weight: 600;
          color: #059669;
        }

        .part-reason {
          font-size: 0.9rem;
          color: #6b7280;
          margin-top: 0.25rem;
        }

        .parts-total, .promotions-total {
          text-align: right;
          padding-top: 1rem;
          border-top: 2px solid #e5e7eb;
          margin-top: 1rem;
        }

        .cost-summary {
          background: #f9fafb;
        }

        .cost-breakdown {
          space-y: 0.5rem;
        }

        .cost-item {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
        }

        .cost-item.discount {
          color: #059669;
        }

        .cost-total {
          display: flex;
          justify-content: space-between;
          padding: 1rem 0;
          border-top: 2px solid #e5e7eb;
          font-size: 1.1rem;
          font-weight: 700;
          color: #059669;
        }

        .rating-section {
          text-align: center;
        }

        .stars {
          display: flex;
          justify-content: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .star {
          background: none;
          border: none;
          font-size: 2rem;
          color: #d1d5db;
          cursor: pointer;
          transition: color 0.2s;
        }

        .star.active {
          color: #f59e0b;
        }

        .feedback-input {
          width: 100%;
          min-height: 80px;
          padding: 0.75rem;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          margin-bottom: 1rem;
          resize: vertical;
        }

        .completion-actions {
          display: flex;
          gap: 1rem;
          justify-content: center;
          flex-wrap: wrap;
          margin-top: 2rem;
        }

        .btn-primary, .btn-secondary {
          padding: 0.75rem 1.5rem;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          border: none;
        }

        .btn-primary {
          background: #059669;
          color: white;
        }

        .btn-primary:hover {
          background: #047857;
        }

        .btn-secondary {
          background: white;
          color: #374151;
          border: 1px solid #d1d5db;
        }

        .btn-secondary:hover {
          background: #f9fafb;
        }

        .loading, .error {
          text-align: center;
          padding: 4rem 2rem;
        }

        .loading-spinner {
          font-size: 1.2rem;
          color: #6b7280;
        }

        @media (max-width: 768px) {
          .maintenance-completion {
            padding: 1rem;
          }

          .completion-header {
            padding: 1.5rem;
          }

          .completion-section {
            padding: 1rem;
          }

          .info-item {
            flex-direction: column;
            gap: 0.25rem;
          }

          .part-info {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.25rem;
          }

          .completion-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  )
}

export default MaintenanceCompletion
