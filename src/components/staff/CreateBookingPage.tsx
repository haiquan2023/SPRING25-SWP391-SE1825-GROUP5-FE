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
import { vehicleModelService } from '@/services/vehicleModelManagement'
import toast from 'react-hot-toast'

// Import các component đã tách
import {
  SearchCustomerInput,
  CustomerModal,
  CustomerInfoForm,
  VehicleInfoForm,
  ServiceForm,
  LocationTimeForm,
  PromotionSection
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
  const [models, setModels] = useState<any[]>([])
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null)
  const [vehicleInfo, setVehicleInfo] = useState({
    licensePlate: '',
    carModel: '',
    mileage: '',
    modelId: ''
  })
  const [isCreatingVehicle, setIsCreatingVehicle] = useState(false)
  const [vehicleErrors, setVehicleErrors] = useState<{
    licensePlate?: string
    carModel?: string
    modelId?: string
  }>({})

  // Promotion states
  const [promotions, setPromotions] = useState<any[]>([])
  const [selectedPromotionId, setSelectedPromotionId] = useState<number | null>(null)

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
        const [svcRes, techRes, modelsRes] = await Promise.all([
          ServiceManagementService.getServices({ pageNumber: 1, pageSize: 100 }),
          TechnicianService.list({ pageNumber: 1, pageSize: 100 }),
          vehicleModelService.getActive()
        ])
        setServices(svcRes.services || [])
        setModels(modelsRes || [])
        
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

  // Realtime search customer (partial match)
  const handleSearchCustomer = useCallback(async (query: string) => {
    if (!query.trim() || query.trim().length < 2) {
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      // Use new search API for partial match
      const result = await CustomerService.searchCustomers(query.trim(), 10)
      
      if (result.success && result.data && result.data.length > 0) {
        setSearchResults(result.data.map((customer: any) => ({
          customerId: customer.customerId,
          userFullName: customer.userFullName || customer.fullName || '',
          userEmail: customer.userEmail || customer.email || '',
          userPhoneNumber: customer.userPhoneNumber || customer.phoneNumber || ''
        })))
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
      mileage: String(vehicle.currentMileage || 0),
      modelId: String(vehicle.modelId || '')
    })
  }

  // Create new vehicle
  const handleCreateVehicle = async () => {
    // Clear previous errors
    setVehicleErrors({})

    if (!customerFound?.customerId) {
      toast.error('Vui lòng chọn khách hàng trước')
      return
    }

    // Validate each field
    const errors: {
      licensePlate?: string
      carModel?: string
      modelId?: string
    } = {}

    // Validate VIN (must be exactly 17 characters)
    if (!vehicleInfo.carModel || vehicleInfo.carModel.trim() === '') {
      errors.carModel = 'Số VIN không được để trống'
    } else {
      const vinLength = vehicleInfo.carModel.trim().length
      if (vinLength !== 17) {
        const missing = 17 - vinLength
        if (vinLength < 17) {
          errors.carModel = `VIN thiếu ${missing} ký tự (cần đủ 17 ký tự)`
        } else {
          errors.carModel = `VIN dư ${vinLength - 17} ký tự (chỉ được 17 ký tự)`
        }
      } else {
        // VIN standard: 17 characters, alphanumeric, no I, O, Q
        const vinRegex = /^[A-HJ-NPR-Z0-9]{17}$/
        if (!vinRegex.test(vehicleInfo.carModel.trim())) {
          errors.carModel = 'VIN không hợp lệ (chỉ chứa chữ và số, không có I, O, Q)'
        }
      }
    }

    if (!vehicleInfo.modelId || vehicleInfo.modelId === '') {
      errors.modelId = 'Vui lòng chọn model xe'
    }

    // Validate License Plate (Vietnamese format)
    if (!vehicleInfo.licensePlate || vehicleInfo.licensePlate.trim() === '') {
      errors.licensePlate = 'Biển số xe không được để trống'
    } else {
      const plateLength = vehicleInfo.licensePlate.trim().length
      if (plateLength < 5) {
        const missing = 5 - plateLength
        errors.licensePlate = `Biển số thiếu ${missing} ký tự (tối thiểu 5 ký tự)`
      } else {
        // Vietnamese license plate patterns
        // 51A-123.45 (xe con) OR 29A-12345 (taxi) OR 51A-1234 (xe máy)
        const plateRegex = /^[0-9]{2}[A-Z]{1,2}[-\s]?[0-9]{3,5}\.?[0-9]{0,2}$/
        if (!plateRegex.test(vehicleInfo.licensePlate.trim())) {
          errors.licensePlate = 'Biển số không đúng định dạng VN (VD: 51A-123.45 hoặc 29A-12345)'
        }
      }
    }

    // If has errors, show them and stop
    if (Object.keys(errors).length > 0) {
      setVehicleErrors(errors)
      toast.error('Vui lòng kiểm tra lại thông tin xe')
      return
    }

    setIsCreatingVehicle(true)
    try {
      const result = await VehicleService.createVehicle({
        customerId: customerFound.customerId,
        vin: vehicleInfo.carModel,
        licensePlate: vehicleInfo.licensePlate,
        currentMileage: Number(vehicleInfo.mileage || 0),
        modelId: Number(vehicleInfo.modelId),
        color: 'Không xác định'
      })

      if (result.data?.vehicleId) {
        toast.success('Tạo xe thành công!')
        setSelectedVehicleId(result.data.vehicleId)
        setVehicleErrors({}) // Clear errors
        
        // Reload danh sách xe
        const vehiclesRes = await VehicleService.getCustomerVehicles(customerFound.customerId)
        setVehicles(vehiclesRes.data?.vehicles || [])
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || 'Không thể tạo xe'
      toast.error(errorMsg)
      
      // Nếu có specific error từ API, map vào field errors
      if (error.response?.data?.errors) {
        setVehicleErrors(error.response.data.errors)
      }
    } finally {
      setIsCreatingVehicle(false)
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
      setVehicleInfo({ licensePlate: '', carModel: '', mileage: '', modelId: '' })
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

      {/* 1 & 2. Customer/Promotion and Vehicle Info - Side by Side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Left Column: Customer Info + Promotion */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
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

          {/* Promotion Section */}
          <PromotionSection
            promotions={promotions}
            selectedPromotionId={selectedPromotionId}
            onSelectPromotion={setSelectedPromotionId}
          />
        </div>

        {/* Right Column: Vehicle Info */}
        {/* 2. Vehicle Info Form */}
        <VehicleInfoForm
          vehicles={vehicles}
          models={models}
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
                  mileage: String(vehicle.currentMileage || 0),
                  modelId: String(vehicle.modelId || '')
                })
                setVehicleErrors({}) // Clear errors when select vehicle
              }
            } else {
              setSelectedVehicleId(null)
              setVehicleInfo({ licensePlate: '', carModel: '', mileage: '', modelId: '' })
              setVehicleErrors({}) // Clear errors when reset
            }
          }}
          onCreateVehicle={handleCreateVehicle}
          setVehicleInfo={setVehicleInfo}
          isCreatingVehicle={isCreatingVehicle}
          errors={vehicleErrors}
          onClearError={(field) => {
            setVehicleErrors(prev => {
              const newErrors = { ...prev }
              delete newErrors[field as keyof typeof newErrors]
              return newErrors
            })
          }}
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
