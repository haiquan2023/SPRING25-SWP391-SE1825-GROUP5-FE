import React, { useState, useEffect, useCallback } from 'react'
import { useSelector } from 'react-redux'
import { Clock, CheckCircle } from 'lucide-react'
import { CustomerService } from '@/services/customerService'
import { VehicleService } from '@/services/vehicleService'
import { ServiceManagementService } from '@/services/serviceManagementService'
import { TechnicianService } from '@/services/technicianService'
import { createBooking, holdSlot } from '@/services/bookingFlowService'
import { TechnicianTimeSlotService } from '@/services/technicianTimeSlotService'
import { TimeSlotService } from '@/services/technicianService'
import toast from 'react-hot-toast'

// Import các component đã tách
import {
  SearchCustomerInput,
  CustomerModal,
  CustomerInfoForm,
  VehicleInfoForm,
  ServiceForm,
  LocationTimeForm
} from './booking'

interface NewAccountInfo {
  fullName: string
  phone: string
  email: string
}

export default function CreateBookingPage() {
  // Get current user from Redux store
  const currentUser = useSelector((state: any) => state.auth.user)
  const staffCenterId = currentUser?.centerId || null

  // Customer states
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [customerFound, setCustomerFound] = useState<any>(null)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false)
  const [newAccountInfo, setNewAccountInfo] = useState<NewAccountInfo>({
    fullName: '',
    phone: '',
    email: ''
  })
  const [creatingAccount, setCreatingAccount] = useState(false)

  // Vehicle states
  const [vehicles, setVehicles] = useState<any[]>([])
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null)
  const [vehicleInfo, setVehicleInfo] = useState({
    licensePlate: '',
    carModel: '',
    mileage: ''
  })
  const [showCreateVehicle, setShowCreateVehicle] = useState(false)

  // Service states
  const [services, setServices] = useState<any[]>([])
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [serviceNotes, setServiceNotes] = useState('')

  // Location & Time states
  const [technicians, setTechnicians] = useState<any[]>([])
  const [slots, setSlots] = useState<any[]>([])
  const [locationTimeInfo, setLocationTimeInfo] = useState({
    technicianId: '',
    date: '',
    time: '',
    technicianSlotId: undefined as number | undefined
  })

  // Other states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [expandedSections, setExpandedSections] = useState({
    vehicle: true,
    service: true,
    location: true
  })

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [svcRes, techRes] = await Promise.all([
          ServiceManagementService.getServices({ pageNumber: 1, pageSize: 100 }),
          TechnicianService.list({ pageNumber: 1, pageSize: 100 })
        ])
        setServices(svcRes.services || [])
        
        // Filter technicians by staff's centerId
        const allTechnicians = techRes.technicians || []
        const filteredTechnicians = staffCenterId 
          ? allTechnicians.filter((tech: any) => tech.centerId === staffCenterId)
          : allTechnicians
        
        setTechnicians(filteredTechnicians)
        
        if (staffCenterId && filteredTechnicians.length === 0) {
          toast('Không có kỹ thuật viên nào tại trung tâm của bạn', { icon: 'ℹ️' })
        }
      } catch (error) {
        console.error('Error loading initial data:', error)
        toast.error('Không thể tải dữ liệu')
      }
    }
    loadInitialData()
  }, [staffCenterId])

  // Realtime search customer
  const handleSearchCustomer = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      const phoneRegex = /^0\d{9}$/
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      
      let params: { email?: string; phone?: string } = {}
      if (emailRegex.test(query.trim())) {
        params.email = query.trim()
      } else if (phoneRegex.test(query.trim())) {
        params.phone = query.trim()
      } else {
        params.phone = query.trim()
      }

      const result = await CustomerService.findByEmailOrPhone(params)
      
      if (result.data?.customerId) {
        setSearchResults([{
          customerId: result.data.customerId,
          userFullName: result.data.fullName,
          userEmail: result.data.email,
          userPhoneNumber: result.data.phoneNumber
        }])
      } else {
        setSearchResults([])
      }
    } catch (error: any) {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearchCustomer(searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, handleSearchCustomer])

  // Select customer from search results
  const handleSelectCustomer = async (customer: any) => {
    setCustomerFound(customer)
    setSearchQuery('')
    setSearchResults([])
    toast.success('Đã chọn khách hàng')
    
    try {
      const vehiclesRes = await VehicleService.getCustomerVehicles(customer.customerId)
      setVehicles(vehiclesRes.data?.vehicles || [])
    } catch (error) {
      console.error('Error loading vehicles:', error)
    }
  }

  // Create new customer
  const handleCreateAccount = async () => {
    if (!newAccountInfo.fullName || !newAccountInfo.email || !newAccountInfo.phone) {
      toast.error('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(newAccountInfo.email)) {
      toast.error('Email không hợp lệ')
      return
    }

    const phoneRegex = /^0\d{9}$/
    if (!phoneRegex.test(newAccountInfo.phone)) {
      toast.error('Số điện thoại không hợp lệ (phải có 10 số, bắt đầu bằng 0)')
      return
    }

    setCreatingAccount(true)
    try {
      const result = await CustomerService.quickCreateCustomer({
        fullName: newAccountInfo.fullName,
        phoneNumber: newAccountInfo.phone,
        email: newAccountInfo.email
      })

      if (result.data?.customerId) {
        setCustomerFound({
          customerId: result.data.customerId,
          userFullName: result.data.userFullName || newAccountInfo.fullName,
          userEmail: result.data.userEmail || newAccountInfo.email,
          userPhoneNumber: result.data.userPhoneNumber || newAccountInfo.phone
        })
        setShowNewCustomerModal(false)
        setNewAccountInfo({ fullName: '', phone: '', email: '' })
        toast.success('Tạo khách hàng thành công')
        
        const vehiclesRes = await VehicleService.getCustomerVehicles(result.data.customerId)
        setVehicles(vehiclesRes.data?.vehicles || [])
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Không thể tạo khách hàng'
      toast.error(errorMsg)
    } finally {
      setCreatingAccount(false)
    }
  }

  // Select existing vehicle
  const handleSelectVehicle = (vehicle: any) => {
    setSelectedVehicleId(vehicle.vehicleId)
    setVehicleInfo({
      licensePlate: vehicle.licensePlate || '',
      carModel: vehicle.modelName || vehicle.vin || '',
      mileage: String(vehicle.currentMileage || 0)
    })
  }

  // Create new vehicle
  const handleCreateVehicle = async () => {
    if (!customerFound?.customerId) {
      toast.error('Vui lòng chọn khách hàng trước')
      return
    }

    if (!vehicleInfo.licensePlate || !vehicleInfo.carModel) {
      toast.error('Vui lòng điền biển số và dòng xe')
      return
    }

    try {
      const result = await VehicleService.createVehicle({
        customerId: customerFound.customerId,
        vin: vehicleInfo.carModel,
        licensePlate: vehicleInfo.licensePlate,
        currentMileage: Number(vehicleInfo.mileage || 0),
        color: 'Không xác định'
      })

      if (result.data?.vehicleId) {
        toast.success('Tạo xe thành công')
        setSelectedVehicleId(result.data.vehicleId)
        setShowCreateVehicle(false)
        
        const vehiclesRes = await VehicleService.getCustomerVehicles(customerFound.customerId)
        setVehicles(vehiclesRes.data?.vehicles || [])
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể tạo xe')
    }
  }

  // Load slots when technician and date are selected
  useEffect(() => {
    const loadSlots = async () => {
      if (!locationTimeInfo.technicianId || !locationTimeInfo.date) {
        setSlots([])
        return
      }

      try {
        const allSlots = await TimeSlotService.list(true)
        const scheduleRes = await TechnicianTimeSlotService.getScheduleByTechnician(
          Number(locationTimeInfo.technicianId),
          locationTimeInfo.date,
          locationTimeInfo.date
        )

        const availableSlots = allSlots.map((slot: any) => {
          const scheduleItem = Array.isArray(scheduleRes) 
            ? scheduleRes.find((s: any) => {
                const scheduleDate = new Date(s.workDate).toISOString().split('T')[0]
                return scheduleDate === locationTimeInfo.date && s.slotId === slot.slotId
              })
            : null

          return {
            slotId: slot.slotId,
            slotTime: slot.slotTime,
            slotLabel: slot.slotLabel || slot.slotTime,
            isAvailable: scheduleItem ? (scheduleItem.isAvailable && !scheduleItem.hasBooking) : false,
            technicianSlotId: scheduleItem?.technicianSlotId,
            technicianId: Number(locationTimeInfo.technicianId)
          }
        })

        setSlots(availableSlots)
      } catch (error) {
        console.error('Error loading slots:', error)
        setSlots([])
      }
    }

    const debounceTimer = setTimeout(loadSlots, 300)
    return () => clearTimeout(debounceTimer)
  }, [locationTimeInfo.technicianId, locationTimeInfo.date])

  // Submit booking
  const handleSubmit = async () => {
    // Validate
    const newErrors: Record<string, string> = {}
    if (!customerFound?.customerId) newErrors.customer = 'Vui lòng chọn khách hàng'
    if (!selectedVehicleId) newErrors.vehicle = 'Vui lòng chọn xe'
    if (selectedServices.length === 0) newErrors.service = 'Vui lòng chọn dịch vụ'
    if (!locationTimeInfo.technicianId) newErrors.technician = 'Vui lòng chọn kỹ thuật viên'
    if (!locationTimeInfo.date) newErrors.date = 'Vui lòng chọn ngày'
    if (!locationTimeInfo.time || !locationTimeInfo.technicianSlotId) newErrors.time = 'Vui lòng chọn giờ'

    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) {
      toast.error('Vui lòng điền đầy đủ thông tin')
      return
    }

    setIsSubmitting(true)
    try {
      // Validate centerId
      if (!staffCenterId) {
        toast.error('Không xác định được trung tâm của bạn')
        return
      }

      // Hold slot first
      if (locationTimeInfo.technicianSlotId) {
        await holdSlot({
          centerId: staffCenterId,
          technicianSlotId: Number(locationTimeInfo.technicianSlotId),
          technicianId: Number(locationTimeInfo.technicianId),
          date: locationTimeInfo.date
        })
      }

      // Create booking
      const bookingPayload = {
        customerId: customerFound.customerId,
        vehicleId: selectedVehicleId,
        centerId: staffCenterId,
        bookingDate: locationTimeInfo.date,
        technicianSlotId: Number(locationTimeInfo.technicianSlotId),
        technicianId: Number(locationTimeInfo.technicianId),
        specialRequests: serviceNotes || 'Không có yêu cầu đặc biệt',
        serviceId: Number(selectedServices[0]),
        currentMileage: Number(vehicleInfo.mileage || 0),
        licensePlate: vehicleInfo.licensePlate
      }

      await createBooking(bookingPayload)
      toast.success('Tạo booking thành công!')
      
      // Reset form
      setCustomerFound(null)
      setSearchQuery('')
      setVehicles([])
      setSelectedVehicleId(null)
      setVehicleInfo({ licensePlate: '', carModel: '', mileage: '' })
      setSelectedServices([])
      setServiceNotes('')
      setLocationTimeInfo({ technicianId: '', date: '', time: '', technicianSlotId: undefined })
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể tạo booking')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{ 
      padding: '24px',
      maxWidth: '1200px',
      margin: '0 auto',
      background: '#fff'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <h1 style={{
          fontSize: '20px',
          fontWeight: 500,
          margin: 0,
          color: 'var(--text-primary)',
          letterSpacing: '0.5px'
        }}>ĐẶT LỊCH DỊCH VỤ</h1>
      </div>

      {/* Search Customer */}
      <SearchCustomerInput
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchResults={searchResults}
        onSelectCustomer={handleSelectCustomer}
        onOpenCreateModal={() => setShowNewCustomerModal(true)}
      />

      {/* Customer Modal */}
      <CustomerModal
        isOpen={showNewCustomerModal}
        onClose={() => setShowNewCustomerModal(false)}
        newAccountInfo={newAccountInfo}
        setNewAccountInfo={setNewAccountInfo}
        onSubmit={handleCreateAccount}
        isCreating={creatingAccount}
      />

      {/* 1 & 2. Customer and Vehicle Info - Side by Side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* 1. Customer Info Form */}
        <CustomerInfoForm
          customerInfo={{
            fullName: customerFound?.userFullName || '',
            phone: customerFound?.userPhoneNumber || '',
            email: customerFound?.userEmail || ''
          }}
          isAutoFilled={!!customerFound}
          readOnly={!!customerFound}
        />

        {/* 2. Vehicle Info Form */}
        <VehicleInfoForm
          vehicles={vehicles}
          selectedVehicleId={selectedVehicleId}
          vehicleInfo={vehicleInfo}
          onSelectVehicle={(vehicleId) => {
            if (vehicleId) {
              const vehicle = vehicles.find(v => v.vehicleId === vehicleId)
              if (vehicle) {
                setSelectedVehicleId(vehicleId)
                setVehicleInfo({
                  licensePlate: vehicle.licensePlate || '',
                  carModel: vehicle.modelName || vehicle.vin || '',
                  mileage: String(vehicle.currentMileage || 0)
                })
              }
            } else {
              setSelectedVehicleId(null)
              setVehicleInfo({ licensePlate: '', carModel: '', mileage: '' })
            }
          }}
          setVehicleInfo={setVehicleInfo}
        />
      </div>

      {/* 3 & 4. Service and Location/Time - Side by Side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* 3. Service Form */}
        <ServiceForm
          services={services}
          selectedServices={selectedServices}
          onToggleService={(serviceId) => {
            setSelectedServices(prev =>
              prev.includes(serviceId)
                ? prev.filter(id => id !== serviceId)
                : [...prev, serviceId]
            )
          }}
        />

        {/* 4. Location & Time Form */}
        <LocationTimeForm
        technicians={technicians}
        slots={slots}
        locationTimeInfo={locationTimeInfo}
        onSelectTechnician={(technicianId) => {
          setLocationTimeInfo(prev => ({
            ...prev,
            technicianId,
            date: '',
            time: '',
            technicianSlotId: undefined
          }))
        }}
        onSelectDate={(date) => {
          setLocationTimeInfo(prev => ({
            ...prev,
            date,
            time: '',
            technicianSlotId: undefined
          }))
        }}
        onSelectSlot={(slotTime, slot) => {
          setLocationTimeInfo(prev => ({
            ...prev,
            time: slotTime,
            technicianSlotId: slot?.technicianSlotId
          }))
        }}
        />
      </div>

      {/* Submit Button */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '32px' }}>
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          style={{
            padding: '14px 48px',
            border: 'none',
            borderRadius: '8px',
            background: isSubmitting ? '#ccc' : '#FFD875',
            color: '#000',
            fontSize: '14px',
            fontWeight: 500,
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            opacity: isSubmitting ? 0.6 : 1
          }}
        >
          {isSubmitting ? 'Đang xử lý...' : 'Đặt lịch'}
        </button>
      </div>
    </div>
  )
}
