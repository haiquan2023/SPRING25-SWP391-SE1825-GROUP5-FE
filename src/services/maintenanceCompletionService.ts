import api from './api'

export interface ChecklistItem {
  id: string
  name: string
  status: 'good' | 'attention' | 'replace'
  notes?: string
}

export interface AdditionalPart {
  id: string
  name: string
  quantity: number
  price: number
  reason: string
}

export interface PromotionApplied {
  id: string
  name: string
  discountAmount: number
  type: 'percentage' | 'fixed'
}

export interface MaintenanceCompletionData {
  bookingDetails: {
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
  checklist: ChecklistItem[]
  additionalParts: AdditionalPart[]
  promotions: PromotionApplied[]
}

export interface RatingSubmission {
  bookingId: string
  rating: number
  feedback?: string
}

export class MaintenanceCompletionService {
  /**
   * Lấy thông tin chi tiết bảo dưỡng hoàn tất
   */
  static async getMaintenanceCompletion(bookingId: string): Promise<MaintenanceCompletionData> {
    try {
      const response = await api.get(`/bookings/${bookingId}/maintenance-completion`)
      return response.data
    } catch (error) {
      console.error('Error fetching maintenance completion:', error)
      throw error
    }
  }

  /**
   * Lấy checklist bảo dưỡng
   */
  static async getMaintenanceChecklist(bookingId: string): Promise<ChecklistItem[]> {
    try {
      const response = await api.get(`/bookings/${bookingId}/checklist`)
      return response.data
    } catch (error) {
      console.error('Error fetching maintenance checklist:', error)
      throw error
    }
  }

  /**
   * Lấy danh sách phụ tùng phát sinh
   */
  static async getAdditionalParts(bookingId: string): Promise<AdditionalPart[]> {
    try {
      const response = await api.get(`/bookings/${bookingId}/additional-parts`)
      return response.data
    } catch (error) {
      console.error('Error fetching additional parts:', error)
      throw error
    }
  }

  /**
   * Lấy danh sách khuyến mãi đã áp dụng
   */
  static async getAppliedPromotions(bookingId: string): Promise<PromotionApplied[]> {
    try {
      const response = await api.get(`/bookings/${bookingId}/promotions`)
      return response.data
    } catch (error) {
      console.error('Error fetching applied promotions:', error)
      throw error
    }
  }

  /**
   * Gửi đánh giá dịch vụ
   */
  static async submitRating(data: RatingSubmission): Promise<void> {
    try {
      await api.post(`/bookings/${data.bookingId}/rating`, {
        rating: data.rating,
        feedback: data.feedback
      })
    } catch (error) {
      console.error('Error submitting rating:', error)
      throw error
    }
  }

  /**
   * Tạo và tải báo cáo PDF
   */
  static async downloadMaintenanceReport(bookingId: string): Promise<Blob> {
    try {
      const response = await api.get(`/bookings/${bookingId}/maintenance-report`, {
        responseType: 'blob'
      })
      return response.data
    } catch (error) {
      console.error('Error downloading maintenance report:', error)
      throw error
    }
  }

  /**
   * Gửi email báo cáo bảo dưỡng
   */
  static async emailMaintenanceReport(bookingId: string, email?: string): Promise<void> {
    try {
      await api.post(`/bookings/${bookingId}/email-report`, {
        email
      })
    } catch (error) {
      console.error('Error emailing maintenance report:', error)
      throw error
    }
  }
}

export default MaintenanceCompletionService
