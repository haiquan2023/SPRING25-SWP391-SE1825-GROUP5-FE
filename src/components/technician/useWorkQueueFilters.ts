import { useMemo } from 'react'
import { mapBookingStatus, getDateFromString, getCurrentDateString } from './workQueueHelpers'
import type { WorkOrder } from './workQueueTypes'

export const useWorkQueueFilters = (
  workQueue: WorkOrder[],
  searchTerm: string,
  statusFilter: string,
  serviceTypeFilter: string,
  timeSlotFilter: string,
  showAllStatusesToggle: boolean,
  sortBy: 'bookingId' | 'customer' | 'serviceName' | 'status' | 'createdAt' | 'scheduledDate' | 'licensePlate',
  sortOrder: 'asc' | 'desc',
  dateFilter?: string,
  weekFilter?: string
) => {
  const filteredWork = useMemo(() => {
    return workQueue
      .filter(work => {
        // Search filter
        const matchesSearch = work.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             work.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             work.licensePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             work.customerPhone.includes(searchTerm) ||
                             (work.serviceName || '').toLowerCase().includes(searchTerm.toLowerCase())

        // Status filter
        let matchesStatus = true
        if (statusFilter && statusFilter !== '' && statusFilter !== 'all') {
          const mappedStatus = mapBookingStatus(statusFilter)
          matchesStatus = work.status === mappedStatus
        }
        // Logic "Quan trọng" đã được chuyển sang filter theo ngày (xem phần Date filter)

        // Service type filter
        let matchesServiceType = true
        if (serviceTypeFilter && serviceTypeFilter !== 'all') {
          matchesServiceType = work.serviceType === serviceTypeFilter
        }

        // Time slot filter
        let matchesTimeSlot = true
        if (timeSlotFilter && timeSlotFilter !== 'all') {
          const workSlotTime = work.slotLabel || work.scheduledTime || ''
          const workSlotStart = workSlotTime.split('-')[0].trim().split(' ')[0]
          const filterSlotStart = timeSlotFilter.split('-')[0].trim().split(' ')[0]
          matchesTimeSlot = workSlotStart === filterSlotStart || workSlotTime.includes(timeSlotFilter) || workSlotTime === timeSlotFilter
        }

        // Date filter
        // Logic:
        // - "Quan trọng" (showAllStatusesToggle = false): chỉ hiển thị booking của ngày hiện tại
        // - "Tất cả" (showAllStatusesToggle = true): hiển thị tất cả booking
        let matchesDate = true
        const workDate = work.workDate || work.scheduledDate || work.createdAt
        const workDateStr = workDate ? getDateFromString(workDate) : null
        const workDateObj = workDate ? new Date(workDate) : null

        if (!showAllStatusesToggle) {
          // "Quan trọng": chỉ hiển thị booking của ngày hiện tại
          const today = getCurrentDateString()
          matchesDate = workDateStr === today
        }

        // Apply date filter
        if (dateFilter && dateFilter !== 'all' && workDateObj) {
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          
          const tomorrow = new Date(today)
          tomorrow.setDate(tomorrow.getDate() + 1)
          
          const yesterday = new Date(today)
          yesterday.setDate(yesterday.getDate() - 1)
          
          const workDateDay = new Date(workDateObj)
          workDateDay.setHours(0, 0, 0, 0)
          
          switch (dateFilter) {
            case 'today':
              matchesDate = workDateDay.getTime() === today.getTime()
              break
            case 'tomorrow':
              matchesDate = workDateDay.getTime() === tomorrow.getTime()
              break
            case 'yesterday':
              matchesDate = workDateDay.getTime() === yesterday.getTime()
              break
          }
        }

        // Apply week filter
        let matchesWeek = true
        if (weekFilter && weekFilter !== 'all' && workDateObj) {
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          
          const getWeekStart = (date: Date) => {
            const d = new Date(date)
            const day = d.getDay()
            const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Monday as first day
            d.setDate(diff)
            d.setHours(0, 0, 0, 0)
            return d
          }
          
          const thisWeekStart = getWeekStart(today)
          const thisWeekEnd = new Date(thisWeekStart)
          thisWeekEnd.setDate(thisWeekEnd.getDate() + 6)
          thisWeekEnd.setHours(23, 59, 59, 999)
          
          const nextWeekStart = new Date(thisWeekStart)
          nextWeekStart.setDate(nextWeekStart.getDate() + 7)
          const nextWeekEnd = new Date(nextWeekStart)
          nextWeekEnd.setDate(nextWeekEnd.getDate() + 6)
          nextWeekEnd.setHours(23, 59, 59, 999)
          
          const lastWeekStart = new Date(thisWeekStart)
          lastWeekStart.setDate(lastWeekStart.getDate() - 7)
          const lastWeekEnd = new Date(lastWeekStart)
          lastWeekEnd.setDate(lastWeekEnd.getDate() + 6)
          lastWeekEnd.setHours(23, 59, 59, 999)
          
          const workDateTime = workDateObj.getTime()
          
          switch (weekFilter) {
            case 'this_week':
              matchesWeek = workDateTime >= thisWeekStart.getTime() && workDateTime <= thisWeekEnd.getTime()
              break
            case 'next_week':
              matchesWeek = workDateTime >= nextWeekStart.getTime() && workDateTime <= nextWeekEnd.getTime()
              break
            case 'last_week':
              matchesWeek = workDateTime >= lastWeekStart.getTime() && workDateTime <= lastWeekEnd.getTime()
              break
          }
        }

        return matchesSearch && matchesStatus && matchesServiceType && matchesTimeSlot && matchesDate && matchesWeek
      })
      .sort((a, b) => {
        let aValue: any
        let bValue: any

        switch (sortBy) {
          case 'bookingId':
            aValue = a.bookingId || 0
            bValue = b.bookingId || 0
            break
          case 'customer':
            aValue = (a.customer || '').toLowerCase()
            bValue = (b.customer || '').toLowerCase()
            break
          case 'serviceName':
            aValue = (a.serviceName || a.title || '').toLowerCase()
            bValue = (b.serviceName || b.title || '').toLowerCase()
            break
          case 'status':
            aValue = (a.status || '').toLowerCase()
            bValue = (b.status || '').toLowerCase()
            break
          case 'createdAt':
            aValue = a.createdAt ? new Date(a.createdAt).getTime() : 0
            bValue = b.createdAt ? new Date(b.createdAt).getTime() : 0
            break
        case 'scheduledDate':
          aValue = a.scheduledDate ? new Date(a.scheduledDate).getTime() : 0
          bValue = b.scheduledDate ? new Date(b.scheduledDate).getTime() : 0
          break
        case 'licensePlate':
          aValue = (a.licensePlate || '').toLowerCase()
          bValue = (b.licensePlate || '').toLowerCase()
          break
        default:
          aValue = a.bookingId || 0
          bValue = b.bookingId || 0
        }

        if (sortOrder === 'asc') {
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
        } else {
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
        }
      })
  }, [workQueue, searchTerm, statusFilter, serviceTypeFilter, timeSlotFilter, showAllStatusesToggle, sortBy, sortOrder, dateFilter, weekFilter])

  return filteredWork
}

