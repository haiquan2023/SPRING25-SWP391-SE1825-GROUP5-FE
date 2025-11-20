import { useState, useRef, useEffect } from 'react'
import { QrCode, Scan, CheckCircle, AlertCircle, Loader2, Clock, User, Car, Video, VideoOff } from 'lucide-react'
import { BookingService } from '@/services/bookingService'
import toast from 'react-hot-toast'
import { Html5Qrcode } from 'html5-qrcode'
import './QRCheckIn.scss'

interface CheckedInBooking {
  bookingId: number
  customerName: string
  vehiclePlate: string
  serviceName: string
  checkedInAt: string
  status: string
}

export default function QRCheckIn() {
  const [manualId, setManualId] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState<{ id: number; message: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [checkedInList, setCheckedInList] = useState<CheckedInBooking[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const isProcessingRef = useRef(false) // Flag để tránh xử lý nhiều lần
  const lastScannedTextRef = useRef<string>('') // Lưu text đã scan gần nhất
  const lastScanTimeRef = useRef<number>(0) // Thời gian scan gần nhất
  const [expandedBookingId, setExpandedBookingId] = useState<number | null>(null)

  useEffect(() => {
    fetchCheckedInList()

    // Cleanup khi component unmount
    return () => {
      stopScanner()
    }
  }, [])

  const fetchCheckedInList = async () => {
    try {
      setLoadingList(true)
      const response = await BookingService.getCheckedInBookings()
      if (response.success) {
        setCheckedInList(response.data)
      }
    } catch {
    } finally {
      setLoadingList(false)
    }
  }

  const startScanner = async () => {
    try {
      // Nếu đang scan thì dừng trước
      if (html5QrCodeRef.current) {
        await stopScanner()
      }

      setIsScanning(true)

      // Đợi DOM render container
      await new Promise(resolve => setTimeout(resolve, 100))

      const qrRegionId = 'qr-reader'
      const qrElement = document.getElementById(qrRegionId)
      if (!qrElement) {
        throw new Error('Không tìm thấy vùng hiển thị QR')
      }

      const html5QrCode = new Html5Qrcode(qrRegionId)
      html5QrCodeRef.current = html5QrCode

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        videoConstraints: {
          facingMode: 'environment'
        }
      } as const

      await html5QrCode.start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          const now = Date.now()

          if (decodedText === lastScannedTextRef.current && (now - lastScanTimeRef.current) < 1000) {
            return
          }

          if (isProcessingRef.current) {
            return
          }

          lastScannedTextRef.current = decodedText
          lastScanTimeRef.current = now
          handleQRCodeScanned(decodedText)
        },
        () => {}
      )

      toast.success('Camera đã được bật')
    } catch (err: unknown) {
      setIsScanning(false)
      html5QrCodeRef.current = null

      toast.error('Không thể khởi động camera. Vui lòng kiểm tra quyền truy cập camera.')
    }
  }

  const stopScanner = async () => {
    try {
      if (html5QrCodeRef.current) {
        await html5QrCodeRef.current.stop().catch(() => {})
        await html5QrCodeRef.current.clear().catch(() => {})
        html5QrCodeRef.current = null
      }

      // Reset processing flags
      isProcessingRef.current = false
      lastScannedTextRef.current = ''
      lastScanTimeRef.current = 0
    } catch {
    } finally {
      setIsScanning(false)
    }
  }

  const handleToggleScanner = async () => {
    if (isScanning) {
      await stopScanner()
      toast.success('Camera đã được tắt')
    } else {
      await startScanner()
    }
  }

  const handleQRCodeScanned = async (decodedText: string) => {
    // Nếu đang xử lý, bỏ qua
    if (isProcessingRef.current) {
      return
    }

    // Set flag để tránh xử lý nhiều lần
    isProcessingRef.current = true

    try {
      // Trim text
      const trimmedText = decodedText.trim()
      let bookingId: number | null = null

      // Thử parse JSON trước (nếu QR code chứa JSON object)
      try {
        const jsonData = JSON.parse(trimmedText)
        if (jsonData && typeof jsonData === 'object' && jsonData.bookingId) {
          bookingId = parseInt(String(jsonData.bookingId))
        }
      } catch (e) {
        // Không phải JSON, tiếp tục parse số trực tiếp
      }

      // Nếu chưa có bookingId, thử parse số trực tiếp
      if (!bookingId || isNaN(bookingId)) {
        bookingId = parseInt(trimmedText)
      }

      if (!isNaN(bookingId) && bookingId > 0) {
        // Tạm dừng scanner để tránh scan nhiều lần
        await stopScanner()

        // Xử lý check-in
        await handleCheckIn(bookingId)

        // Reset flag sau khi xử lý xong
        isProcessingRef.current = false

        // Tự động bật lại scanner sau 2 giây
        setTimeout(async () => {
          if (!isScanning) {
            // Reset last scanned text để có thể scan lại cùng một QR code
            lastScannedTextRef.current = ''
            lastScanTimeRef.current = 0
            await startScanner()
          }
        }, 2000)
      } else {
        toast.error(`Mã QR không hợp lệ. QR code phải chứa số mã đặt lịch hoặc đối tượng JSON có trường bookingId. Nội dung đọc được: "${trimmedText.substring(0, 50)}${trimmedText.length > 50 ? '...' : ''}"`)
        // Reset flag sau khi xử lý lỗi
        isProcessingRef.current = false
      }
    } catch {
      isProcessingRef.current = false
    }
  }

  const handleCheckIn = async (bookingId: number) => {
    try {
      setLoading(true)
      setError(null)
      setSuccess(null)

      const response = await BookingService.checkInBooking(bookingId)

      if (response.success) {
        setSuccess({
          id: bookingId,
          message: response.message || 'Check-in thành công'
        })
        toast.success(`Check-in thành công cho booking #${bookingId}`)

        fetchCheckedInList()
        setTimeout(() => {
          setSuccess(null)
          setManualId('')
        }, 3000)
      } else {
        setError(response.message || 'Không thể check-in')
        toast.error(response.message || 'Không thể check-in')
      }
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
                       (err as { message?: string })?.message ||
                       'Lỗi khi check-in'
      setError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleManualCheckIn = () => {
    const id = parseInt(manualId.trim())
    if (!id || isNaN(id)) {
      setError('Vui lòng nhập mã đặt lịch hợp lệ')
      return
    }
    handleCheckIn(id)
  }

  return (
    <div className="qr-checkin-page">
      <div className="qr-checkin-header">
        <div className="qr-checkin-header-content">
          <QrCode size={24} />
          <div>
            <h1>Quét mã Check-in</h1>
            <p>Quét mã QR hoặc nhập mã đặt lịch để check-in khách hàng</p>
          </div>
        </div>
      </div>

      <div className="qr-checkin-content">
        <div className="qr-checkin-grid">
          <div className="qr-left-section">
            <div className="qr-camera-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3>Camera quét mã</h3>
                <button
                  onClick={handleToggleScanner}
                  className="qr-toggle-camera-btn"
                  type="button"
                >
                  {isScanning ? (
                    <>
                      <VideoOff size={18} />
                      Tắt camera
                    </>
                  ) : (
                    <>
                      <Video size={18} />
                      Bật camera
                    </>
                  )}
                </button>
              </div>
              <div className="qr-camera-wrapper">
                <div
                  id="qr-reader"
                  style={{
                    width: '100%',
                    height: '100%',
                    minHeight: '300px'
                  }}
                ></div>
                {!isScanning && (
                  <div className="qr-camera-placeholder">
                    <Scan size={48} />
                    <p>Nhấn "Bật camera" để bắt đầu quét mã QR</p>
                  </div>
                )}
                {isScanning && (
                  <div className="qr-scan-frame">
                    <div className="qr-corner qr-tl"></div>
                    <div className="qr-corner qr-tr"></div>
                    <div className="qr-corner qr-bl"></div>
                    <div className="qr-corner qr-br"></div>
                    <div className="qr-scan-line"></div>
                    <p className="qr-scan-text">Đưa mã QR vào khung</p>
                    <p className="qr-scan-hint">Giữ mã QR ổn định, đảm bảo đủ ánh sáng</p>
                  </div>
                )}
              </div>
            </div>

            <div className="qr-manual-card">
              <h3>Nhập thủ công</h3>

              {error && (
                <div className="qr-message qr-error">
                  <AlertCircle size={20} />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="qr-message qr-success">
                  <CheckCircle size={20} />
                  <div>
                    <p>{success.message}</p>
                    <small>Booking ID: #{success.id}</small>
                  </div>
                </div>
              )}

              <div className="qr-input-group">
                <label>Mã đặt lịch</label>
                <input
                  type="number"
                  placeholder="Nhập mã đặt lịch (VD: 123)"
                  value={manualId}
                  onChange={(e) => setManualId(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleManualCheckIn()}
                  disabled={loading}
                />
                <button
                  onClick={handleManualCheckIn}
                  disabled={loading || !manualId.trim()}
                  className="qr-submit-btn"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="qr-spin" />
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={18} />
                      Check-in
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="qr-checkedin-list">
            <h3>Đã check-in</h3>
            {loadingList ? (
              <div className="qr-list-loading">
                <Loader2 size={24} className="qr-spin" />
                <p>Đang tải...</p>
              </div>
            ) : checkedInList.length === 0 ? (
              <div className="qr-list-empty">
                <CheckCircle size={48} />
                <p>Chưa có booking nào check-in</p>
              </div>
            ) : (
              <div className="qr-list-items">
                {checkedInList.map((booking) => (
                  <div
                    key={booking.bookingId}
                    className="qr-booking-item"
                    onClick={() =>
                      setExpandedBookingId(prev => (prev === booking.bookingId ? null : booking.bookingId))
                    }
                  >
                    <div className="qr-booking-summary">
                      <div className="qr-booking-summary-main">
                        <div className="qr-booking-id">#{booking.bookingId}</div>
                        <div className="qr-booking-row">
                          <User size={14} />
                          <span>{booking.customerName}</span>
                        </div>
                        <div className="qr-booking-row">
                          <Car size={14} />
                          <span>{booking.vehiclePlate}</span>
                        </div>
                      </div>
                      <div>
                        <div className="qr-booking-status">{booking.status}</div>
                      </div>
                    </div>
                    <div
                      className={`qr-booking-details ${
                        expandedBookingId === booking.bookingId ? 'expanded' : 'collapsed'
                      }`}
                    >
                      <div className="qr-booking-row">
                        <Clock size={14} />
                        <span>{new Date(booking.checkedInAt).toLocaleString('vi-VN')}</span>
                      </div>
                      <div className="qr-booking-service">{booking.serviceName}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
