import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { getCurrentUser } from '@/store/authSlice'
import { 
  DollarSign,
  ShoppingCart,
  CheckCircle,
  TrendingUp,
  Users,
  Package,
  AlertTriangle,
  Calendar
} from 'lucide-react'
import {
  LineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
import { ReportsService, PartsUsageReportResponse } from '@/services/reportsService'

export default function ReportsManagement() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Chế độ mặc định: 7 ngày gần nhất, cho phép tùy chỉnh
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month' | 'quarter' | 'year'>('day')
  const [revenueData, setRevenueData] = useState<any>(null)
  const [partsUsageData, setPartsUsageData] = useState<any>(null)
  const [bookingData, setBookingData] = useState<any>(null)
  const [technicianData, setTechnicianData] = useState<any>(null)
  const [inventoryData, setInventoryData] = useState<any>(null)
  const [lowStockItems, setLowStockItems] = useState<any[]>([])
  const [serviceRevenueItems, setServiceRevenueItems] = useState<any[]>([])
  const [technicianBookingStats, setTechnicianBookingStats] = useState<any[]>([])
  const [peakHourStats, setPeakHourStats] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'payments'>('overview')
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<string>('all')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState<number>(1)
  const pageSize = 10

  const user = useAppSelector((state) => state.auth.user)
  const dispatch = useAppDispatch()
  const profileFetchAttempted = useRef(false)
  const loadingRef = useRef(false) // Prevent duplicate calls
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [transactionTypeFilter, paymentMethodFilter])

  // Fetch profile nếu thiếu centerId (chỉ một lần)
  useEffect(() => {
    const fetchProfileIfNeeded = async () => {
      // Chỉ fetch một lần nếu user tồn tại nhưng thiếu centerId
      if (!profileFetchAttempted.current && user && !user.centerId) {
        profileFetchAttempted.current = true
        try {
          await dispatch(getCurrentUser()).unwrap()
        } catch (error) {
          console.error('Failed to fetch user profile:', error)
        }
      }
    }
    fetchProfileIfNeeded()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]) // Chỉ chạy khi user.id thay đổi (khi user được set lần đầu)

  // Khởi tạo mặc định: 7 ngày gần nhất và tự tải dữ liệu
  useEffect(() => {
    // Chỉ load data khi đã có centerId
    if (!user?.centerId) {
      return
    }
    
    const today = new Date()
    const sevenDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6)
    const d2 = today.toISOString().split('T')[0]
    const d1 = sevenDaysAgo.toISOString().split('T')[0]
    setFromDate(d1)
    setToDate(d2)
    setGranularity('day')
    // Tải sau khi state set (microtask)
    setTimeout(() => {
      loadReportsData(d1, d2, 'day')
    }, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.centerId])

  // Cleanup debounce timer khi unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  const loadReportsData = async (
    overrideFrom?: string,
    overrideTo?: string,
    overrideGranularity?: 'day' | 'week' | 'month' | 'quarter' | 'year'
  ) => {
    // Prevent duplicate calls
    if (loadingRef.current) {
      console.log('[ReportsManagement] Already loading, skip duplicate call')
      return
    }

    try {
      loadingRef.current = true
      setLoading(true)
      setError(null)
      
      const centerId = user?.centerId
      
      if (!centerId) {
        console.error('[ReportsManagement] No centerId found')
        setError('Không tìm thấy thông tin chi nhánh. Vui lòng đăng nhập lại.')
        setLoading(false)
        loadingRef.current = false
        return
      }
      
      const startDate = overrideFrom || fromDate
      const endDate = overrideTo || toDate
      const effectiveGran = overrideGranularity || (granularity || deriveGranularity(startDate, endDate))
      
      console.log('[ReportsManagement] Loading reports for centerId:', centerId, 'from:', startDate, 'to:', endDate)

      // Tối ưu: Gọi TẤT CẢ API song song (kể cả revenue) để giảm thời gian chờ
      // Tách thành 2 nhóm: Quan trọng (stats cards) và Ít quan trọng (charts chi tiết)
      
      // Nhóm 1: API quan trọng cho stats cards (load trước)
      const criticalAPIs = Promise.allSettled([
        ReportsService.getCenterRevenue(centerId, {
          from: startDate,
          to: endDate,
          granularity: effectiveGran
        }),
        ReportsService.getBookingStatusCounts(centerId, { from: startDate, to: endDate }),
        ReportsService.getRevenueByService(centerId, { from: startDate, to: endDate }),
        ReportsService.getPartsUsageReport(centerId, { startDate, endDate, reportType: 'DAILY' as any })
      ])

      // Nhóm 2: API cho charts chi tiết (load sau, không block UI)
      const detailAPIs = Promise.allSettled([
        ReportsService.getTechnicianPerformance(centerId, 'month'),
        ReportsService.getInventoryUsage(centerId, 'month'),
        ReportsService.getInventoryLowStock(centerId, { threshold: 5 }),
        ReportsService.getTechnicianBookingStats(centerId, { from: startDate, to: endDate }),
        ReportsService.getPeakHourStats(centerId, { from: startDate, to: endDate }),
        ReportsService.getCenterPayments(centerId, { from: startDate, to: endDate })
      ])

      // Xử lý nhóm 1 trước (quan trọng)
      const criticalResults = await criticalAPIs
      const [revenueR, bookingR, revServiceR, partsR] = criticalResults

      // Xử lý Revenue
      if (revenueR.status === 'fulfilled') {
        const res = revenueR.value
        console.log('[ReportsManagement] Revenue response:', res)
        const total = res.totalRevenue ?? (res.items?.reduce((s: number, it: any) => s + (it.revenue || 0), 0) || 0)
        const revenuePayload = {
          totalRevenue: total,
          revenueByPeriod: (res.items || []).map((it: any) => ({
            period: it.period,
            revenue: it.revenue,
            bookings: 0
          })),
          revenueByService: []
        }
        setRevenueData(revenuePayload)
        console.log('[ReportsManagement] Revenue payload set:', {
          totalRevenue: total,
          revenueByPeriodLength: revenuePayload.revenueByPeriod?.length || 0
        })
      } else {
        console.error('[ReportsManagement] Failed to fetch revenue:', revenueR.reason)
        setRevenueData({ totalRevenue: 0, revenueByPeriod: [], revenueByService: [] })
      }

      // Xử lý Parts Usage
      if (partsR.status === 'fulfilled') {
        const partsResponse = partsR.value as PartsUsageReportResponse | any
        // Xử lý cả 2 trường hợp: response có data wrapper hoặc trả về trực tiếp
        const partsData = (partsResponse?.data && typeof partsResponse.data === 'object' && !Array.isArray(partsResponse.data)) 
          ? partsResponse.data 
          : (partsResponse as any)
        console.log('[ReportsManagement] Parts usage data (full):', partsData)
        console.log('[ReportsManagement] Parts usage totalValue:', (partsData as any)?.totalValue)
        console.log('[ReportsManagement] Parts usage summary:', (partsData as any)?.summary)
        setPartsUsageData(partsData)
      } else if (partsR.status === 'rejected') {
        console.error('[ReportsManagement] Failed to fetch parts usage:', partsR.reason)
        // Set giá trị mặc định để UI vẫn hiển thị được
        setPartsUsageData({
          summary: { totalRevenue: 0 },
          totalValue: 0,
          hotParts: [],
          notHotParts: [],
          unusedParts: [],
          trends: {}
        })
      }
      if (bookingR.status === 'fulfilled') {
        const response = bookingR.value as any
        console.log('[ReportsManagement] Booking status response:', response)
        
        // Kiểm tra nhiều format response có thể có
        const total = response.total ?? response.data?.total ?? 0
        const items = response.items ?? response.data?.items ?? []
        
        console.log('[ReportsManagement] Booking status items:', items)
        console.log('[ReportsManagement] Booking status total:', total)
        
        // Lấy số lượng bookings theo từng status
        const getBookingCount = (status: string) => {
          const item = items.find((item: any) => {
            const itemStatus = item.status?.toUpperCase() ?? item.Status?.toUpperCase() ?? ''
            return itemStatus === status.toUpperCase()
          })
          const count = item?.count ?? item?.Count ?? 0
          console.log(`[ReportsManagement] Status ${status}:`, count)
          return Number(count) || 0
        }
        
        const paidCount = getBookingCount('PAID')
        const cancelledCount = getBookingCount('CANCELLED')
        const completedCount = getBookingCount('COMPLETED')
        const inProgressCount = getBookingCount('IN_PROGRESS')
        const inProgressCountAlt = getBookingCount('INPROGRESS') // Alternative format
        const pendingCount = getBookingCount('PENDING')
        
        // Tính tổng từ items nếu total không có
        const calculatedTotal = total > 0 ? total : items.reduce((sum: number, item: any) => {
          const count = item?.count ?? item?.Count ?? 0
          return sum + (Number(count) || 0)
        }, 0)
        
        // Kết hợp IN_PROGRESS và INPROGRESS nếu có
        const finalInProgressCount = inProgressCount + inProgressCountAlt
        
        console.log('[ReportsManagement] Final booking stats:', {
          totalAllBookings: calculatedTotal,
          paidBookings: paidCount,
          cancelledBookings: cancelledCount,
          completedBookings: completedCount,
          inProgressBookings: finalInProgressCount,
          pendingBookings: pendingCount
        })
        
        // Lưu tất cả thông tin booking để hiển thị
        setBookingData({ 
          totalBookings: paidCount, // Giữ lại cho stats card "Lịch hẹn"
          totalAllBookings: calculatedTotal, // Tổng tất cả các booking
          paidBookings: paidCount, // Booking đã thanh toán
          cancelledBookings: cancelledCount, // Booking đã hủy
          completedBookings: completedCount, // Booking đã hoàn thành
          inProgressBookings: finalInProgressCount, // Booking đang xử lý
          pendingBookings: pendingCount // Booking chờ xử lý
        })
      } else if (bookingR.status === 'rejected') {
        console.error('[ReportsManagement] Failed to fetch booking status:', bookingR.reason)
        setBookingData({ totalBookings: 0, totalAllBookings: 0, paidBookings: 0, cancelledBookings: 0, completedBookings: 0, inProgressBookings: 0, pendingBookings: 0 })
      }

      // Xử lý Service Revenue
      if (revServiceR.status === 'fulfilled') {
        const revServiceValue = revServiceR.value as any
        const raw = revServiceValue?.items || revServiceValue || []
        const arr: any[] = Array.isArray(raw) ? raw : []
        const normalized = arr.map((it: any) => {
          const name = it.serviceName || it.name || it.ServiceName || 'Không rõ'
          const revenue = Number(it.revenue ?? it.totalRevenue ?? 0) || 0
          const bookingCount = Number(
            it.usageCount ?? it.bookings ?? it.count ?? it.totalBookings ?? it.bookingCount ?? it.timesUsed ?? 0
          ) || 0
          return { serviceName: name, revenue, bookingCount }
        })
        console.log('[ReportsManagement] Service revenue items (normalized):', normalized)
        setServiceRevenueItems(normalized)
      } else if (revServiceR.status === 'rejected') {
        console.error('[ReportsManagement] Failed to fetch service revenue:', revServiceR.reason)
        setServiceRevenueItems([])
      }

      // Sau khi xử lý xong nhóm 1, cho phép UI render stats cards ngay
      // Tiếp tục load nhóm 2 (charts chi tiết) ở background
      setLoading(false) // Cho phép hiển thị stats cards ngay
      
      // Load nhóm 2 (charts chi tiết) ở background
      const detailResults = await detailAPIs
      const [techR, invR, lowStockR, techBookingStatsR, peakHourStatsR, paymentsR] = detailResults

      // Xử lý Technician Performance
      if (techR.status === 'fulfilled') {
        setTechnicianData(techR.value?.data || techR.value)
      }

      // Xử lý Inventory Usage
      if (invR.status === 'fulfilled') {
        setInventoryData(invR.value?.data || invR.value)
      } else if (invR.status === 'rejected') {
        console.error('[ReportsManagement] Failed to fetch inventory usage:', invR.reason)
        setInventoryData(null)
      }

      // Xử lý Low Stock
      if (lowStockR.status === 'fulfilled') {
        const lowStockValue = lowStockR.value as any
        const items = lowStockValue?.items || []
        setLowStockItems(Array.isArray(items) ? items : [])
      }

      // Xử lý Technician Booking Stats
      if (techBookingStatsR.status === 'fulfilled') {
        const response = techBookingStatsR.value as any
        console.log('[ReportsManagement] Raw technician booking stats response:', response)
        
        // Xử lý nhiều cấu trúc response khác nhau
        let items: any[] = []
        if (response?.technicians && Array.isArray(response.technicians)) {
          // API trả về { success: true, technicians: [...] }
          items = response.technicians
          console.log('[ReportsManagement] Found items in response.technicians')
        } else if (response?.items && Array.isArray(response.items)) {
          items = response.items
          console.log('[ReportsManagement] Found items in response.items')
        } else if (response?.data?.technicians && Array.isArray(response.data.technicians)) {
          items = response.data.technicians
          console.log('[ReportsManagement] Found items in response.data.technicians')
        } else if (response?.data?.items && Array.isArray(response.data.items)) {
          items = response.data.items
          console.log('[ReportsManagement] Found items in response.data.items')
        } else if (response?.data && Array.isArray(response.data)) {
          items = response.data
          console.log('[ReportsManagement] Found items in response.data')
        } else if (Array.isArray(response)) {
          items = response
          console.log('[ReportsManagement] Response is array directly')
        } else {
          console.warn('[ReportsManagement] Unknown response structure:', Object.keys(response || {}))
          // Thử tìm trong các field khác
          if (response && typeof response === 'object') {
            const allKeys = Object.keys(response)
            console.log('[ReportsManagement] Available keys in response:', allKeys)
            // Có thể response có structure khác, thử tìm array trong các field
            for (const key of allKeys) {
              if (Array.isArray(response[key])) {
                console.log(`[ReportsManagement] Found array in key: ${key}`, response[key])
                items = response[key]
                break
              }
            }
          }
        }
        console.log('[ReportsManagement] Final technician booking stats items:', items)
        setTechnicianBookingStats(items)
      } else if (techBookingStatsR.status === 'rejected') {
        const error = techBookingStatsR.reason
        console.error('[ReportsManagement] Error loading technician booking stats:', error)
        console.error('[ReportsManagement] Error details:', {
          message: error?.message,
          response: error?.response?.data,
          status: error?.response?.status,
          statusText: error?.response?.statusText
        })
        setTechnicianBookingStats([])
      }

      // Handle Peak Hour Stats
      if (peakHourStatsR.status === 'fulfilled') {
        const response = peakHourStatsR.value as any
        console.log('[ReportsManagement] Peak hour stats response (full):', JSON.stringify(response, null, 2))
        
        // Xử lý nhiều cấu trúc response khác nhau
        let items: any[] = []
        if (response?.hourlyStats && Array.isArray(response.hourlyStats)) {
          items = response.hourlyStats
          console.log('[ReportsManagement] Found items in response.hourlyStats')
        } else if (response?.items && Array.isArray(response.items)) {
          items = response.items
          console.log('[ReportsManagement] Found items in response.items')
        } else if (response?.data?.hourlyStats && Array.isArray(response.data.hourlyStats)) {
          items = response.data.hourlyStats
          console.log('[ReportsManagement] Found items in response.data.hourlyStats')
        } else if (response?.data?.items && Array.isArray(response.data.items)) {
          items = response.data.items
          console.log('[ReportsManagement] Found items in response.data.items')
        } else if (response?.data && Array.isArray(response.data)) {
          items = response.data
          console.log('[ReportsManagement] Found items in response.data')
        } else if (Array.isArray(response)) {
          items = response
          console.log('[ReportsManagement] Response is array directly')
        } else {
          console.warn('[ReportsManagement] Unknown peak hour stats response structure:', Object.keys(response || {}))
          // Thử tìm array trong bất kỳ field nào
          if (response && typeof response === 'object') {
            const allKeys = Object.keys(response)
            for (const key of allKeys) {
              if (Array.isArray(response[key])) {
                items = response[key]
                console.log(`[ReportsManagement] Found array in response.${key}`)
                break
              }
            }
          }
        }
        
        console.log('[ReportsManagement] Peak hour stats items (parsed):', items)
        console.log('[ReportsManagement] Peak hour stats items count:', items.length)
        setPeakHourStats(items)
      } else if (peakHourStatsR.status === 'rejected') {
        const error = peakHourStatsR.reason
        console.error('[ReportsManagement] Error loading peak hour stats:', error)
        console.error('[ReportsManagement] Error details:', {
          message: error?.message,
          response: error?.response?.data,
          status: error?.response?.status,
          statusText: error?.response?.statusText
        })
        setPeakHourStats([])
      }

      // Xử lý Payments
      if (paymentsR.status === 'fulfilled') {
        const response = paymentsR.value as any
        const paymentsData = response?.data || response || []
        console.log('[ReportsManagement] Payments data:', paymentsData)
        setPayments(Array.isArray(paymentsData) ? paymentsData : [])
      } else if (paymentsR.status === 'rejected') {
        const error = paymentsR.reason
        console.error('[ReportsManagement] Error loading payments:', error)
        setPayments([])
      }

    } catch (err) {
      console.error('[ReportsManagement] Error loading reports:', err)
      setError('Có lỗi xảy ra khi tải dữ liệu báo cáo')
      setLoading(false)
    } finally {
      loadingRef.current = false // Reset để cho phép load lại
    }
  }

  // Debounced load function cho filter
  const debouncedLoadReports = useCallback((
    from: string,
    to: string,
    gran: 'day' | 'week' | 'month' | 'quarter' | 'year'
  ) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      loadReportsData(from, to, gran)
    }, 300) // Debounce 300ms
  }, [])

  // Bỏ preset: không dùng nữa

  const deriveGranularity = (from: string, to: string): 'day' | 'week' | 'month' | 'quarter' | 'year' => {
    try {
      const start = new Date(from)
      const end = new Date(to)
      const diffDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
      if (diffDays <= 31) return 'day'
      if (diffDays <= 180) return 'week'
      if (diffDays <= 730) return 'month'
      return 'quarter'
    } catch {
      return 'day'
    }
  }

  // Format helpers for professional range label
  const formatDateShort = (iso: string): { d: string; m: string; y: string; text: string } => {
    try {
      const d = new Date(iso + 'T00:00:00')
      const day = d.getDate().toString().padStart(2, '0')
      const monthShort = new Intl.DateTimeFormat('vi-VN', { month: 'short' }).format(d) // "thg 11"
      const year = d.getFullYear().toString()
      const prettyMonth = monthShort.replace('thg ', 'Thg ')
      return { d: day, m: prettyMonth, y: year, text: `${day} ${prettyMonth} ${year}` }
    } catch {
      return { d: iso, m: '', y: '', text: iso }
    }
  }

  const formatRangeLabel = (from?: string, to?: string, g?: string): string => {
    if (!from || !to) return ''
    const a = formatDateShort(from)
    const b = formatDateShort(to)
    // Same year and month → "02–04 Thg 11 2025"
    if (a.y === b.y && a.m === b.m) {
      const core = `${a.d}–${b.d} ${a.m} ${a.y}`
      return g === 'week' ? `Tuần: ${core}` : core
    }
    // Same year, different month → "28 Thg 10 – 04 Thg 11 2025"
    if (a.y === b.y) {
      const core = `${a.d} ${a.m} – ${b.d} ${b.m} ${a.y}`
      return g === 'week' ? `Tuần: ${core}` : core
    }
    // Different year → "30 Thg 12 2024 – 04 Thg 1 2025"
    const core = `${a.d} ${a.m} ${a.y} – ${b.d} ${b.m} ${b.y}`
    return g === 'week' ? `Tuần: ${core}` : core
  }

  // Beautify period label from backend (e.g., "2025-11-02_to_2025-11-04")
  const beautifyPeriod = (raw: string): string => {
    if (!raw) return ''
    // Weekly pattern: YYYY-MM-DD_to_YYYY-MM-DD
    if (raw.includes('_to_')) {
      const [a, b] = raw.split('_to_')
      return formatRangeLabel(a, b, granularity)
    }
    // ISO date -> dd Thg mm
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const f = formatDateShort(raw)
      return `${f.d} ${f.m}`
    }
    return raw
  }

  const getPeriodLabel = (period: string): string => {
    switch (period) {
      case 'DAILY': return 'Hôm nay'
      case 'WEEKLY': return 'Tuần này'
      case 'MONTHLY': return 'Tháng này'
      case 'YEARLY': return 'Năm nay'
      default: return 'Tháng này'
    }
  }

  // Debug: Log loading state
  console.log('[ReportsManagement] Render - loading:', loading, 'error:', error, 'revenueData:', revenueData ? 'exists' : 'null')

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '400px',
        fontSize: '16px',
        color: 'var(--text-secondary)'
      }}>
        Đang tải dữ liệu báo cáo...
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '400px',
        gap: '16px'
      }}>
        <div style={{ fontSize: '16px', color: '#EF4444' }}>{error}</div>
          <button 
            onClick={() => {
              if (!fromDate || !toDate) {
                setError('Vui lòng chọn đầy đủ khoảng thời gian')
                return
              }
              // Ensure from <= to
              if (new Date(fromDate) > new Date(toDate)) {
                setError('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc')
                return
              }
              setError(null)
              loadReportsData(fromDate, toDate, granularity)
            }}
          style={{
            padding: '8px 16px',
            background: '#FFD875',
            color: '#000',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          Thử lại
        </button>
      </div>
    )
  }

  // Prepare chart data
  const revenueChartData = revenueData?.revenueByPeriod?.map((item: any) => ({
    period: item.period,
    revenue: item.revenue,
    bookings: item.bookings
  })) || []

  const palette = ['#FFD875','#22C55E','#3B82F6','#F59E0B','#EF4444','#A78BFA','#14B8A6','#F472B6','#84CC16','#06B6D4']
  const serviceChartData = (serviceRevenueItems || []).map((item: any, idx: number) => {
    const count = Number(item.bookingCount ?? item.count ?? item.bookings ?? item.usageCount ?? 0) || 0
    const revenue = Number(item.revenue ?? 0) || 0
    return {
      name: item.serviceName,
      value: revenue, // dùng doanh thu làm tỷ lệ
      revenue,
      count,
      color: palette[idx % palette.length]
    }
  })

  // Prepare technician booking stats chart data
  const technicianChartData = (technicianBookingStats || [])
    .filter((tech: any) => tech && (tech.technicianId || tech.technicianName)) // Filter out invalid entries
    .map((tech: any) => {
      // Xử lý nhiều format khác nhau của response
      const name = tech.technicianName || tech.name || tech.fullName || `KTV ${tech.technicianId || tech.id || ''}` || 'Không rõ'
      // API trả về bookingCount, map thành totalBookings
      const total = Number(tech.totalBookings ?? tech.bookingCount ?? tech.total ?? tech.count ?? 0) || 0
      const completed = Number(tech.completedBookings ?? tech.completed ?? tech.completedCount ?? 0) || 0
      const cancelled = Number(tech.cancelledBookings ?? tech.cancelled ?? tech.cancelledCount ?? 0) || 0
      const inProgress = Number(tech.inProgressBookings ?? tech.inProgress ?? tech.inProgressCount ?? 0) || 0
      const pending = Number(tech.pendingBookings ?? tech.pending ?? tech.pendingCount ?? 0) || 0
      const rating = Number(tech.averageRating ?? tech.rating ?? tech.avgRating ?? 0) || 0
      const revenue = Number(tech.revenue ?? tech.totalRevenue ?? 0) || 0
      
      return {
        name,
        totalBookings: total,
        completedBookings: completed,
        cancelledBookings: cancelled,
        inProgressBookings: inProgress,
        pendingBookings: pending,
        averageRating: rating,
        revenue
      }
    })
    .sort((a, b) => b.totalBookings - a.totalBookings) // Sort by total bookings descending

  console.log('[ReportsManagement] Technician chart data:', technicianChartData)

  // Prepare peak hour stats chart data
  const peakHourChartData = (peakHourStats || [])
    .filter((item: any) => {
      // Nới lỏng filter - chỉ cần có dữ liệu hợp lệ
      if (!item || typeof item !== 'object') return false
      // Kiểm tra xem có ít nhất một trong các field: slotId, slotLabel, slotTime, totalBookedSlots
      const hasSlotId = item.slotId !== undefined
      const hasSlotLabel = item.slotLabel || item.slotName || item.timeSlot || item.slot
      const hasSlotTime = item.slotTime || item.hour || item.hourOfDay
      const hasCount = item.totalBookedSlots !== undefined || item.bookingCount !== undefined || item.count !== undefined || item.totalBookings !== undefined
      return hasSlotId || hasSlotLabel || hasSlotTime || hasCount
    })
    .map((item: any) => {
      // Xử lý nhiều format khác nhau, ưu tiên format mới từ API
      const slotLabel = item.slotLabel || item.slotName || item.timeSlot || item.slot || item.SlotLabel || item.SlotName || item.TimeSlot || 'Không rõ'
      const slotTime = item.slotTime || item.time || item.hour || item.hourOfDay || ''
      
      // Parse hour từ slotTime để sort (ví dụ: "08:00" -> 8)
      let hour = 0
      if (slotTime) {
        const timeMatch = slotTime.toString().match(/(\d+)/)
        if (timeMatch) {
          hour = parseInt(timeMatch[1], 10)
        }
      } else if (item.hour !== undefined) {
        hour = Number(item.hour) || 0
      } else if (item.slotId !== undefined) {
        // Nếu không có time, có thể dùng slotId làm thứ tự
        hour = Number(item.slotId) || 0
      }
      
      const bookingCount = Number(item.totalBookedSlots ?? item.bookingCount ?? item.count ?? item.totalBookings ?? item.BookingCount ?? item.Count ?? 0) || 0
      const totalSlots = Number(item.totalSlots ?? item.availableSlots ?? item.TotalSlots ?? item.AvailableSlots ?? 0) || 0
      const utilizationRate = Number(item.utilizationRate ?? item.rate ?? item.UtilizationRate ?? item.Rate ?? 0) || 0
      
      return {
        name: slotLabel,
        hour: hour,
        slotTime: slotTime,
        bookingCount: bookingCount,
        totalSlots: totalSlots,
        utilizationRate: utilizationRate,
        slotId: item.slotId
      }
    })
    .sort((a: any, b: any) => {
      // Sort by slotId hoặc hour hoặc slotTime
      if (a.slotId !== undefined && b.slotId !== undefined) {
        return a.slotId - b.slotId
      }
      if (a.hour !== undefined && b.hour !== undefined) {
        return a.hour - b.hour
      }
      if (a.slotTime && b.slotTime) {
        return a.slotTime.localeCompare(b.slotTime)
      }
      return (a.name || '').localeCompare(b.name || '')
    })

  console.log('[ReportsManagement] Peak hour chart data (final):', peakHourChartData)
  console.log('[ReportsManagement] Peak hour chart data count:', peakHourChartData.length)

  // Calculate stats
  // Tính tổng doanh thu theo dịch vụ
  const totalServiceRevenue = (serviceRevenueItems || []).reduce((sum, item) => {
    return sum + (Number(item.revenue) || 0)
  }, 0)

  // Tính tổng doanh thu (booking + order)
  const totalRevenue = revenueData?.totalRevenue ? Number(revenueData.totalRevenue) : 0

  // Tính doanh thu theo phụ tùng = Tổng doanh thu - Doanh thu theo dịch vụ
  // Logic: totalRevenue = serviceRevenue + partsRevenue (theo backend DashboardSummaryService)
  // Nếu totalRevenue < totalServiceRevenue (edge case), đặt partsRevenue = 0
  const partsRevenue = Math.max(0, totalRevenue - totalServiceRevenue)

  // Tính tổng bookings (tất cả các status)
  const totalBookings = bookingData?.totalAllBookings ?? 
                       (bookingData?.totalBookings ?? 0) +
                       (bookingData?.completedBookings ?? 0) +
                       (bookingData?.cancelledBookings ?? 0) +
                       (bookingData?.inProgressBookings ?? 0) +
                       (bookingData?.pendingBookings ?? 0)

  // Debug: Log tất cả giá trị stats
  console.log('[ReportsManagement] Stats calculation:', {
    revenueData: revenueData ? {
      totalRevenue: revenueData.totalRevenue,
      hasRevenueByPeriod: !!revenueData.revenueByPeriod,
      revenueByPeriodLength: revenueData.revenueByPeriod?.length || 0,
      revenueByPeriod: revenueData.revenueByPeriod?.slice(0, 3) // Show first 3 items
    } : null,
    bookingData: bookingData ? {
      totalBookings: bookingData.totalBookings,
      totalAllBookings: bookingData.totalAllBookings,
      calculatedTotal: totalBookings,
      paidBookings: bookingData.paidBookings,
      completedBookings: bookingData.completedBookings,
      cancelledBookings: bookingData.cancelledBookings,
      inProgressBookings: bookingData.inProgressBookings,
      pendingBookings: bookingData.pendingBookings
    } : null,
    serviceRevenueItems: {
      count: serviceRevenueItems?.length || 0,
      items: serviceRevenueItems?.map((item: any) => ({
        name: item.serviceName,
        revenue: item.revenue,
        bookingCount: item.bookingCount
      })) || []
    },
    totalServiceRevenue,
    partsRevenue,
    totalRevenue,
    partsUsageData: partsUsageData ? {
      totalValue: partsUsageData.totalValue,
      summaryTotalRevenue: partsUsageData.summary?.totalRevenue,
      summary: partsUsageData.summary,
      hasData: true
    } : null
  })

  const reportStats = [
    {
      title: 'Tổng doanh thu',
      value: totalRevenue.toLocaleString('vi-VN'),
      unit: 'VNĐ',
      icon: DollarSign,
      color: '#FFD875'
    },
    {
      title: 'Lịch hẹn',
      value: totalBookings.toString(),
      unit: 'đơn',
      icon: Calendar,
      color: '#22C55E'
    },
    {
      title: 'Doanh thu theo dịch vụ',
      value: totalServiceRevenue.toLocaleString('vi-VN'),
      unit: 'VNĐ',
      icon: Package,
      color: '#3B82F6'
    },
    {
      title: 'Doanh thu theo phụ tùng',
      value: partsRevenue.toLocaleString('vi-VN'),
      unit: 'VNĐ',
      icon: Package,
      color: '#A78BFA'
    }
  ]

  // Format date helper
  const formatDateTime = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A'
    try {
      const date = new Date(dateString)
      return new Intl.DateTimeFormat('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(date)
    } catch {
      return dateString
    }
  }

  // Format payment method
  const formatPaymentMethod = (method: string | null | undefined): string => {
    if (!method) return 'N/A'
    const methodMap: Record<string, string> = {
      'CASH': 'Tiền mặt',
      'BANK_TRANSFER': 'Chuyển khoản',
      'CREDIT_CARD': 'Thẻ tín dụng',
      'DEBIT_CARD': 'Thẻ ghi nợ',
      'PAYOS': 'PayOS',
      'VNPAY': 'VNPay',
      'MOMO': 'MoMo',
      'ZALOPAY': 'ZaloPay'
    }
    return methodMap[method.toUpperCase()] || method
  }

  // Format transaction type based on status
  const formatTransactionType = (status: string | null | undefined): string => {
    if (!status) return 'N/A'
    const statusUpper = status.toUpperCase()
    if (statusUpper === 'PAID') {
      return 'Mua phụ tùng'
    } else if (statusUpper === 'COMPLETED') {
      return 'Booking'
    }
    return status
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '600', color: 'var(--text-primary)' }}>
          Báo cáo Chi nhánh
        </h2>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '8px',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)'
                }}
              />
              <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>đến</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '8px',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)'
                }}
              />
              <select
                value={granularity}
                onChange={(e) => setGranularity(e.target.value as any)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '8px',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)'
                }}
              >
                <option value="day">Theo ngày</option>
                <option value="week">Theo tuần</option>
                <option value="month">Theo tháng</option>
                <option value="quarter">Theo quý</option>
                <option value="year">Theo năm</option>
              </select>
              {/* Pretty range label */}
              {fromDate && toDate && (
                <span style={{
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  padding: '6px 10px',
                  border: '1px dashed var(--border-primary)',
                  borderRadius: '8px',
                  background: 'var(--bg-card)'
                }}>
                  {formatRangeLabel(fromDate, toDate, granularity)}
                </span>
              )}
          </div>

          <button 
            onClick={() => {
              if (!fromDate || !toDate) {
                setError('Vui lòng chọn đầy đủ khoảng thời gian')
                return
              }
              // Ensure from <= to
              if (new Date(fromDate) > new Date(toDate)) {
                setError('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc')
                return
              }
              setError(null)
              loadReportsData(fromDate, toDate, granularity)
            }}
            style={{
              padding: '10px 20px',
              background: '#FFD875',
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <CheckCircle size={16} />
            Áp dụng
          </button>
          {/* Luôn hiển thị điểm dữ liệu (đã bật cố định) */}
          {/* Bỏ chọn chỉ số; luôn dùng doanh thu làm tỷ lệ, tooltip hiển thị cả 2 */}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ 
        display: 'flex', 
        gap: '8px', 
        marginBottom: '24px',
        borderBottom: '2px solid var(--border-primary)'
      }}>
        <button
          onClick={() => setActiveTab('overview')}
          style={{
            padding: '12px 24px',
            background: activeTab === 'overview' ? '#FFD875' : 'transparent',
            color: activeTab === 'overview' ? '#000' : 'var(--text-secondary)',
            border: 'none',
            borderBottom: activeTab === 'overview' ? '2px solid #FFD875' : '2px solid transparent',
            borderRadius: '8px 8px 0 0',
            cursor: 'pointer',
            fontWeight: activeTab === 'overview' ? '600' : '400',
            fontSize: '14px',
            transition: 'all 0.2s ease',
            marginBottom: '-2px'
          }}
        >
          Tổng quan
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          style={{
            padding: '12px 24px',
            background: activeTab === 'payments' ? '#FFD875' : 'transparent',
            color: activeTab === 'payments' ? '#000' : 'var(--text-secondary)',
            border: 'none',
            borderBottom: activeTab === 'payments' ? '2px solid #FFD875' : '2px solid transparent',
            borderRadius: '8px 8px 0 0',
            cursor: 'pointer',
            fontWeight: activeTab === 'payments' ? '600' : '400',
            fontSize: '14px',
            transition: 'all 0.2s ease',
            marginBottom: '-2px'
          }}
        >
          Giao dịch thanh toán
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'payments' ? (
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
            <h3 style={{ 
              fontSize: '18px', 
              fontWeight: '600', 
              color: 'var(--text-primary)',
              margin: 0
            }}>
              Danh sách giao dịch thanh toán
            </h3>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={transactionTypeFilter}
                onChange={(e) => setTransactionTypeFilter(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '8px',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  cursor: 'pointer',
                  minWidth: '180px'
                }}
              >
                <option value="all">Tất cả loại giao dịch</option>
                <option value="PAID">Mua phụ tùng</option>
                <option value="COMPLETED">Booking</option>
              </select>
              <select
                value={paymentMethodFilter}
                onChange={(e) => setPaymentMethodFilter(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '8px',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  cursor: 'pointer',
                  minWidth: '180px'
                }}
              >
                <option value="all">Tất cả phương thức</option>
                <option value="CASH">Tiền mặt</option>
                <option value="PAYOS">PayOS</option>
              </select>
            </div>
          </div>
          {(() => {
            // Filter payments based on selected filters
            const filteredPayments = payments.filter((payment: any) => {
              // Filter by transaction type (status)
              if (transactionTypeFilter !== 'all') {
                const paymentStatus = payment.status?.toUpperCase() || ''
                if (paymentStatus !== transactionTypeFilter.toUpperCase()) {
                  return false
                }
              }
              // Filter by payment method
              if (paymentMethodFilter !== 'all') {
                const paymentMethod = payment.paymentMethod?.toUpperCase() || ''
                if (paymentMethod !== paymentMethodFilter.toUpperCase()) {
                  return false
                }
              }
              return true
            })

            // Pagination calculation
            const totalPages = Math.ceil(filteredPayments.length / pageSize)
            const startIndex = (currentPage - 1) * pageSize
            const endIndex = startIndex + pageSize
            const paginatedPayments = filteredPayments.slice(startIndex, endIndex)

            return filteredPayments.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '14px'
              }}>
                <thead>
                  <tr style={{
                    background: 'var(--bg-secondary)',
                    borderBottom: '2px solid var(--border-primary)'
                  }}>
                    <th style={{
                      padding: '12px',
                      textAlign: 'left',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      borderRight: '1px solid var(--border-primary)'
                    }}>Payment ID</th>
                    <th style={{
                      padding: '12px',
                      textAlign: 'left',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      borderRight: '1px solid var(--border-primary)'
                    }}>Invoice ID</th>
                    <th style={{
                      padding: '12px',
                      textAlign: 'left',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      borderRight: '1px solid var(--border-primary)'
                    }}>Loại giao dịch</th>
                    <th style={{
                      padding: '12px',
                      textAlign: 'left',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      borderRight: '1px solid var(--border-primary)'
                    }}>Thời gian thanh toán</th>
                    <th style={{
                      padding: '12px',
                      textAlign: 'left',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      borderRight: '1px solid var(--border-primary)'
                    }}>Số tiền thanh toán</th>
                    <th style={{
                      padding: '12px',
                      textAlign: 'left',
                      fontWeight: '600',
                      color: 'var(--text-primary)'
                    }}>Phương thức thanh toán</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPayments.map((payment: any, index: number) => (
                    <tr 
                      key={payment.paymentId || index}
                      style={{
                        borderBottom: '1px solid var(--border-primary)',
                        transition: 'background 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--bg-secondary)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent'
                      }}
                    >
                      <td style={{
                        padding: '12px',
                        color: 'var(--text-primary)',
                        borderRight: '1px solid var(--border-primary)'
                      }}>
                        {payment.paymentId}
                      </td>
                      <td style={{
                        padding: '12px',
                        color: 'var(--text-primary)',
                        borderRight: '1px solid var(--border-primary)'
                      }}>
                        {payment.invoiceId}
                      </td>
                      <td style={{
                        padding: '12px',
                        color: 'var(--text-primary)',
                        borderRight: '1px solid var(--border-primary)'
                      }}>
                        {formatTransactionType(payment.status)}
                      </td>
                      <td style={{
                        padding: '12px',
                        color: 'var(--text-primary)',
                        borderRight: '1px solid var(--border-primary)'
                      }}>
                        {formatDateTime(payment.paidAt)}
                      </td>
                      <td style={{
                        padding: '12px',
                        textAlign: 'left',
                        color: '#22C55E',
                        fontWeight: '600',
                        borderRight: '1px solid var(--border-primary)'
                      }}>
                        {Number(payment.amount || 0).toLocaleString('vi-VN')} VNĐ
                      </td>
                      <td style={{
                        padding: '12px',
                        color: 'var(--text-primary)'
                      }}>
                        {formatPaymentMethod(payment.paymentMethod)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '20px',
                  paddingTop: '20px',
                  borderTop: '1px solid var(--border-primary)'
                }}>
                  <div style={{
                    fontSize: '14px',
                    color: 'var(--text-secondary)'
                  }}>
                    Hiển thị {startIndex + 1}-{Math.min(endIndex, filteredPayments.length)} trong tổng số {filteredPayments.length} giao dịch
                  </div>
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    alignItems: 'center'
                  }}>
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid var(--border-primary)',
                        borderRadius: '8px',
                        background: currentPage === 1 ? 'var(--bg-secondary)' : 'var(--bg-card)',
                        color: currentPage === 1 ? 'var(--text-tertiary)' : 'var(--text-primary)',
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      Trước
                    </button>
                    <div style={{
                      display: 'flex',
                      gap: '4px',
                      alignItems: 'center'
                    }}>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                        // Chỉ hiển thị một số trang xung quanh trang hiện tại
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              style={{
                                padding: '8px 12px',
                                border: '1px solid var(--border-primary)',
                                borderRadius: '8px',
                                background: currentPage === page ? '#FFD875' : 'var(--bg-card)',
                                color: currentPage === page ? '#000' : 'var(--text-primary)',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: currentPage === page ? '600' : '400',
                                minWidth: '36px'
                              }}
                            >
                              {page}
                            </button>
                          )
                        } else if (
                          page === currentPage - 2 ||
                          page === currentPage + 2
                        ) {
                          return (
                            <span key={page} style={{ color: 'var(--text-secondary)', padding: '0 4px' }}>
                              ...
                            </span>
                          )
                        }
                        return null
                      })}
                    </div>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid var(--border-primary)',
                        borderRadius: '8px',
                        background: currentPage === totalPages ? 'var(--bg-secondary)' : 'var(--bg-card)',
                        color: currentPage === totalPages ? 'var(--text-tertiary)' : 'var(--text-primary)',
                        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </div>
            ) : (
              <div style={{ 
                padding: '48px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '14px'
              }}>
                {payments.length > 0 
                  ? 'Không có giao dịch phù hợp với bộ lọc đã chọn'
                  : 'Không có giao dịch thanh toán trong khoảng thời gian đã chọn'}
              </div>
            )
          })()}
        </div>
      ) : (
        <>
          {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '20px',
        marginBottom: '32px'
      }}>
        {reportStats.map((stat, index) => (
          <div 
            key={index}
            style={{
              background: 'var(--bg-card)',
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--border-primary)',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                background: stat.color,
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white'
              }}>
                <stat.icon size={20} />
              </div>
              <div>
                <h3 style={{ 
                  fontSize: '14px', 
                  color: 'var(--text-secondary)',
                  margin: '0 0 4px 0',
                  fontWeight: '500'
                }}>
                  {stat.title}
                </h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                  <span style={{ 
                    fontSize: '24px', 
                    fontWeight: '700', 
                    color: 'var(--text-primary)'
                  }}>
                    {stat.value}
                  </span>
                  <span style={{ 
                    fontSize: '12px', 
                    color: 'var(--text-secondary)'
                  }}>
                    {stat.unit}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '24px',
        marginBottom: '32px'
      }}>
        {/* Revenue Chart */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)'
        }}>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: 'var(--text-primary)',
            margin: '0 0 20px 0'
          }}>
            Doanh thu theo thời gian
          </h3>
          {revenueChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                <XAxis 
                  dataKey="period" 
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  tickFormatter={(value: string) => beautifyPeriod(value)}
                />
                <YAxis 
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  tickFormatter={(value: number) => Number(value).toLocaleString('vi-VN')}
                />
                <Tooltip 
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)'
                  }}
                  formatter={(value) => [`${Number(value).toLocaleString('vi-VN')} VNĐ`, 'Doanh thu']}
                  labelFormatter={(label) => beautifyPeriod(label as string)}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#FFD875" 
                  strokeWidth={2}
                  name="Doanh thu"
                  dot
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              height: '300px',
              color: 'var(--text-secondary)'
            }}>
              Không có dữ liệu doanh thu
            </div>
          )}
        </div>

        {/* Service Distribution Chart */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)'
        }}>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: 'var(--text-primary)',
            margin: '0 0 20px 0'
          }}>
            Phân bố dịch vụ
          </h3>
          {serviceChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPieChart>
                <Pie
                  data={serviceChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  nameKey="name"
                >
                  {serviceChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)'
                  }}
                  formatter={(value: number, name: string, entry: any) => {
                    const d = (entry && entry.payload) ? entry.payload : {}
                    const rev = d.revenue ?? d.totalRevenue ?? value ?? 0
                    // Tính phần trăm dựa trên tổng doanh thu đã tính sẵn
                    const percentage = totalServiceRevenue > 0 ? ((Number(rev) / totalServiceRevenue) * 100).toFixed(1) : '0.0'
                    const display = `${percentage}%`
                    const label = d.name || d.serviceName || name || 'Dịch vụ'
                    return [display, label]
                  }}
                />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              height: '300px',
              color: 'var(--text-secondary)'
            }}>
              Không có dữ liệu dịch vụ
            </div>
          )}
        </div>
      </div>

      {/* Charts Row - Technician Performance and Peak Hour Stats */}
      <div style={{
        display: 'flex',
        gap: '24px',
        marginBottom: '32px',
        flexWrap: 'wrap'
      }}>
        {/* Technician Performance Chart */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)',
          flex: '1',
          minWidth: '500px'
        }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: 'var(--text-primary)',
            margin: 0
          }}>
            Hiệu suất Kỹ thuật viên
          </h3>
        </div>
        {loading ? (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '400px',
            color: 'var(--text-secondary)'
          }}>
            Đang tải dữ liệu...
          </div>
        ) : technicianChartData.length > 0 ? (
          <div style={{ width: '100%', height: '400px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={technicianChartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                <XAxis 
                  dataKey="name" 
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                />
              <YAxis 
                stroke="var(--text-secondary)"
                fontSize={12}
                tickFormatter={(value) => Number(value).toLocaleString('vi-VN')}
                domain={[0, 'auto']}
              />
                <Tooltip 
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)'
                  }}
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = {
                      totalBookings: 'Tổng đơn',
                      completedBookings: 'Đã hoàn thành',
                      cancelledBookings: 'Đã hủy',
                      inProgressBookings: 'Đang xử lý',
                      pendingBookings: 'Chờ xử lý',
                      revenue: 'Doanh thu (VNĐ)',
                      averageRating: 'Đánh giá TB'
                    }
                    if (name === 'revenue') {
                      return [`${Number(value).toLocaleString('vi-VN')} VNĐ`, labels[name] || name]
                    }
                    if (name === 'averageRating') {
                      return [`${Number(value).toFixed(1)}`, labels[name] || name]
                    }
                    return [`${Number(value).toLocaleString('vi-VN')}`, labels[name] || name]
                  }}
                />
                <Legend 
                  formatter={(value) => {
                    const labels: Record<string, string> = {
                      totalBookings: 'Tổng đơn',
                      completedBookings: 'Đã hoàn thành',
                      cancelledBookings: 'Đã hủy',
                      inProgressBookings: 'Đang xử lý',
                      pendingBookings: 'Chờ xử lý'
                    }
                    return labels[value] || value
                  }}
                />
                <Bar 
                  dataKey="totalBookings" 
                  fill="#3B82F6" 
                  name="totalBookings"
                  radius={[4, 4, 0, 0]}
                />
                {technicianChartData.some((d: any) => d.completedBookings > 0) && (
                  <Bar 
                    dataKey="completedBookings" 
                    fill="#22C55E" 
                    name="completedBookings"
                    radius={[4, 4, 0, 0]}
                  />
                )}
                {technicianChartData.some((d: any) => d.cancelledBookings > 0) && (
                  <Bar 
                    dataKey="cancelledBookings" 
                    fill="#EF4444" 
                    name="cancelledBookings"
                    radius={[4, 4, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '400px',
            color: 'var(--text-secondary)',
            gap: '8px'
          }}>
            <p style={{ margin: 0, fontSize: '14px' }}>Không có dữ liệu hiệu suất Kỹ thuật viên</p>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-tertiary)' }}>
              Vui lòng chọn khoảng thời gian khác hoặc kiểm tra lại dữ liệu
            </p>
            {process.env.NODE_ENV === 'development' && (
              <details style={{ marginTop: '16px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                <summary style={{ cursor: 'pointer' }}>Debug Info</summary>
                <pre style={{ 
                  marginTop: '8px', 
                  padding: '8px', 
                  background: 'var(--bg-secondary)', 
                  borderRadius: '4px',
                  overflow: 'auto',
                  maxHeight: '200px',
                  fontSize: '10px'
                }}>
                  {JSON.stringify({ 
                    technicianBookingStats, 
                    technicianChartData,
                    fromDate,
                    toDate
                  }, null, 2)}
                </pre>
              </details>
            )}
          </div>
        )}
        </div>

        {/* Peak Hour Stats Chart */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)',
          flex: '1',
          minWidth: '500px'
        }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: 'var(--text-primary)',
            margin: 0
          }}>
            Thống kê giờ cao điểm
          </h3>
        </div>
        {loading ? (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '400px',
            color: 'var(--text-secondary)'
          }}>
            Đang tải dữ liệu...
          </div>
        ) : peakHourChartData.length > 0 ? (
          <div style={{ width: '100%', height: '400px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={peakHourChartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                <XAxis 
                  dataKey="name" 
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                />
                <YAxis 
                  stroke="var(--text-secondary)"
                  fontSize={12}
                  tickFormatter={(value) => Number(value).toLocaleString('vi-VN')}
                  domain={[0, 'auto']}
                />
                <Tooltip 
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)'
                  }}
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = {
                      bookingCount: 'Số lượng đặt chỗ',
                      totalSlots: 'Tổng slot',
                      utilizationRate: 'Tỷ lệ sử dụng (%)'
                    }
                    if (name === 'utilizationRate') {
                      return [`${(Number(value) * 100).toFixed(1)}%`, labels[name] || name]
                    }
                    return [`${Number(value).toLocaleString('vi-VN')}`, labels[name] || name]
                  }}
                />
                <Legend 
                  formatter={(value) => {
                    const labels: Record<string, string> = {
                      bookingCount: 'Số lượng đặt chỗ',
                      totalSlots: 'Tổng slot',
                      utilizationRate: 'Tỷ lệ sử dụng'
                    }
                    return labels[value] || value
                  }}
                />
                <Bar 
                  dataKey="bookingCount" 
                  fill="#FFD875" 
                  name="bookingCount"
                  radius={[4, 4, 0, 0]}
                />
                {peakHourChartData.some((d: any) => d.totalSlots > 0) && (
                  <Bar 
                    dataKey="totalSlots" 
                    fill="#94A3B8" 
                    name="totalSlots"
                    radius={[4, 4, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '400px',
            color: 'var(--text-secondary)',
            gap: '8px'
          }}>
            <p style={{ margin: 0, fontSize: '14px' }}>Không có dữ liệu thống kê giờ cao điểm</p>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-tertiary)' }}>
              Vui lòng chọn khoảng thời gian khác hoặc kiểm tra lại dữ liệu
            </p>
            {process.env.NODE_ENV === 'development' && (
              <details style={{ marginTop: '16px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                <summary style={{ cursor: 'pointer' }}>Debug Info</summary>
                <pre style={{ 
                  marginTop: '8px', 
                  padding: '8px', 
                  background: 'var(--bg-secondary)', 
                  borderRadius: '4px',
                  overflow: 'auto',
                  maxHeight: '200px',
                  fontSize: '10px'
                }}>
                  {JSON.stringify({ 
                    peakHourStats, 
                    peakHourChartData,
                    fromDate,
                    toDate
                  }, null, 2)}
                </pre>
              </details>
            )}
          </div>
        )}
        </div>
      </div>

      {/* Additional Info and Low Stock Items - Side by Side */}
      <div style={{
        display: 'flex',
        gap: '24px',
        marginTop: '32px',
        flexWrap: 'wrap'
      }}>
        {/* Additional Info */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)',
          flex: '1',
          minWidth: '300px'
        }}>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: 'var(--text-primary)',
            margin: '0 0 16px 0'
          }}>
            Thông tin bổ sung
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Tổng các booking */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-primary)' }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                Tổng các booking
              </p>
              <p style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', margin: 0 }}>
                {bookingData?.totalAllBookings ? bookingData.totalAllBookings.toLocaleString('vi-VN') : '0'}
              </p>
            </div>

            {/* Booking đã thanh toán - Đếm từ payments có status COMPLETED (từ booking) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-primary)' }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                Booking đã thanh toán
              </p>
              <p style={{ fontSize: '16px', fontWeight: '600', color: '#22C55E', margin: 0 }}>
                {(() => {
                  // Đếm số booking unique từ payments có status COMPLETED (từ booking, không phải từ order)
                  const bookingPayments = payments.filter((p: any) => 
                    p.status?.toUpperCase() === 'COMPLETED' && 
                    p.bookingId != null && 
                    p.orderId == null
                  )
                  const uniqueBookingIds = new Set(bookingPayments.map((p: any) => p.bookingId).filter((id: any) => id != null))
                  return uniqueBookingIds.size > 0 ? uniqueBookingIds.size.toLocaleString('vi-VN') : (bookingData?.paidBookings ? bookingData.paidBookings.toLocaleString('vi-VN') : '0')
                })()}
              </p>
            </div>

            {/* Booking đã hủy */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-primary)' }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                Booking đã hủy
              </p>
              <p style={{ fontSize: '16px', fontWeight: '600', color: '#EF4444', margin: 0 }}>
                {bookingData?.cancelledBookings ? bookingData.cancelledBookings.toLocaleString('vi-VN') : '0'}
              </p>
            </div>

            {/* Booking đã hoàn thành */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-primary)' }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                Booking đã hoàn thành
              </p>
              <p style={{ fontSize: '16px', fontWeight: '600', color: '#3B82F6', margin: 0 }}>
                {bookingData?.completedBookings ? bookingData.completedBookings.toLocaleString('vi-VN') : '0'}
              </p>
            </div>

            {/* Booking đang xử lý */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                Booking đang xử lý
              </p>
              <p style={{ fontSize: '16px', fontWeight: '600', color: '#F59E0B', margin: 0 }}>
                {bookingData?.inProgressBookings ? bookingData.inProgressBookings.toLocaleString('vi-VN') : '0'}
              </p>
            </div>
          </div>
        </div>

        {/* Low Stock Items - Separate Section */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid var(--border-primary)',
          flex: '1',
          minWidth: '300px'
        }}>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: 'var(--text-primary)',
            margin: '0 0 16px 0'
          }}>
            Phụ tùng sắp hết (≤ 5)
          </h3>
          {lowStockItems && lowStockItems.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflowY: 'auto' }}>
              {lowStockItems.slice(0, 10).map((p: any) => (
                <li 
                  key={p.partId} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '12px',
                    background: 'var(--bg-secondary)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-primary)'
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500' }}>
                    {p.partName || 'Không rõ'}
                  </span>
                  <span style={{ 
                    color: '#F59E0B', 
                    fontWeight: 600,
                    fontSize: '14px',
                    padding: '4px 12px',
                    background: '#FEF3C7',
                    borderRadius: '6px'
                  }}>
                    {p.currentStock}/{p.minThreshold}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ 
              padding: '24px',
              textAlign: 'center',
              color: 'var(--text-tertiary)',
              fontSize: '14px'
            }}>
              Không có phụ tùng sắp hết
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  )
}


