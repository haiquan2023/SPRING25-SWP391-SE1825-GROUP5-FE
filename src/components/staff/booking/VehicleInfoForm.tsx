import React from 'react'
import { Lightbulb, Info, CheckCircle } from 'lucide-react'

interface VehicleInfoFormProps {
  vehicles: any[]
  models: any[]
  selectedVehicleId: number | null
  vehicleInfo: {
    licensePlate: string
    carModel: string
    mileage: string
    modelId: string
  }
  onSelectVehicle: (vehicleId: number | null) => void
  onCreateVehicle: () => void
  setVehicleInfo: React.Dispatch<React.SetStateAction<{
    licensePlate: string
    carModel: string
    mileage: string
    modelId: string
  }>>
  isCreatingVehicle?: boolean
  errors?: {
    licensePlate?: string
    carModel?: string
    modelId?: string
    mileage?: string
  }
  onClearError?: (field: string) => void
}

export default function VehicleInfoForm({
  vehicles,
  models,
  selectedVehicleId,
  vehicleInfo,
  onSelectVehicle,
  onCreateVehicle,
  setVehicleInfo,
  isCreatingVehicle = false,
  errors = {},
  onClearError
}: VehicleInfoFormProps) {
  const hasVehicles = vehicles.length > 0
  const isAutoFilled = selectedVehicleId !== null
  
  // Check if user is filling the form
  const isFillingForm = !isAutoFilled && (
    vehicleInfo.carModel.trim() !== '' ||
    vehicleInfo.modelId !== '' ||
    vehicleInfo.licensePlate.trim() !== ''
  )

  // Calculate progress
  const requiredFields = [
    vehicleInfo.carModel.trim() !== '',
    vehicleInfo.modelId !== '',
    vehicleInfo.licensePlate.trim() !== ''
  ]
  const filledCount = requiredFields.filter(Boolean).length
  const totalRequired = requiredFields.length

  return (
    <div style={{
      background: '#fff',
      borderRadius: '8px',
      padding: '20px'
    }}>
      {/* Header with Create Button */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '16px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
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
          }}>2</div>
          <h3 style={{
            fontSize: '14px',
            fontWeight: 500,
            margin: 0,
            color: 'var(--text-primary)'
          }}>Thông tin xe</h3>
        </div>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => {
              if (isAutoFilled) {
                // Nếu đã chọn xe từ dropdown, reset về form trống
                onSelectVehicle(null)
              } else {
                // Nếu đang nhập mới, tạo xe
                onCreateVehicle()
              }
            }}
            disabled={isCreatingVehicle}
            style={{
              fontSize: '12px',
              color: isAutoFilled ? '#6b7280' : (filledCount === totalRequired ? '#10b981' : '#3b82f6'),
              background: filledCount === totalRequired && !isAutoFilled ? 'rgba(16, 185, 129, 0.1)' : 'none',
              border: 'none',
              cursor: isCreatingVehicle ? 'not-allowed' : 'pointer',
              padding: filledCount === totalRequired && !isAutoFilled ? '4px 8px' : 0,
              borderRadius: '4px',
              fontWeight: filledCount === totalRequired && !isAutoFilled ? 500 : 400,
              opacity: isCreatingVehicle ? 0.5 : 1,
              transition: 'all 0.2s ease'
            }}
            title={isAutoFilled ? 'Click để nhập thông tin xe mới' : 'Click sau khi điền đủ thông tin'}
          >
            {isCreatingVehicle ? 'Đang tạo...' : isAutoFilled ? 'Nhập xe mới' : '+ Tạo xe mới'}
          </button>
        </div>
      </div>

      {/* Vehicle Selector */}
      {hasVehicles && (
        <div style={{ marginBottom: '16px' }}>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Chọn xe có sẵn
          </label>
          <select
            value={selectedVehicleId || ''}
            onChange={(e) => onSelectVehicle(e.target.value ? Number(e.target.value) : null)}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: 'var(--text-primary)',
              background: '#fff',
              cursor: 'pointer',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          >
            <option value="">Lựa chọn</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.vehicleId} value={vehicle.vehicleId}>
                {vehicle.licensePlate} - {vehicle.modelName || vehicle.vin}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Instruction when no vehicle selected */}
      {!isAutoFilled && (
        <div style={{
          padding: '12px 16px',
          background: '#f0f9ff',
          border: '1px solid #bae6fd',
          borderRadius: '6px',
          marginBottom: '16px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '4px'
          }}>
            <div style={{
              fontSize: '12px',
              fontWeight: 500,
              color: '#0369a1',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <Lightbulb size={14} />
              Hướng dẫn tạo xe mới
            </div>
            {isFillingForm && (
              <div style={{
                fontSize: '11px',
                fontWeight: 500,
                color: '#0369a1'
              }}>
                {filledCount}/{totalRequired} trường
              </div>
            )}
          </div>
          {isFillingForm && (
            <div style={{
              height: '3px',
              background: '#e0f2fe',
              borderRadius: '2px',
              marginBottom: '8px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${(filledCount / totalRequired) * 100}%`,
                background: filledCount === totalRequired ? '#10b981' : '#3b82f6',
                transition: 'width 0.3s ease'
              }} />
            </div>
          )}
          <div style={{
            fontSize: '11px',
            color: '#0c4a6e',
            lineHeight: '1.5'
          }}>
            {filledCount === totalRequired ? (
              <div style={{ 
                color: '#10b981', 
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <CheckCircle size={14} />
                Đã điền đủ thông tin! Nhấn nút <strong>"+ Tạo xe mới"</strong> ở góc trên để lưu.
              </div>
            ) : (
              <>
                <strong>1.</strong> Điền đầy đủ thông tin bên dưới (các trường có dấu <span style={{color: '#ef4444', fontWeight: 500}}>*</span> là bắt buộc)<br/>
                <strong>2.</strong> Nhấn nút <strong style={{color: '#3b82f6'}}>"+ Tạo xe mới"</strong> ở góc trên để lưu
              </>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Số VIN */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Số VIN <span style={{color: '#ef4444'}}>*</span>
          </label>
          <input
            type="text"
            value={vehicleInfo.carModel}
            onChange={(e) => {
              const value = e.target.value.toUpperCase() // Auto uppercase
              setVehicleInfo(prev => ({ ...prev, carModel: value }))
              if (onClearError) onClearError('carModel')
            }}
            readOnly={isAutoFilled}
            placeholder="VD: 1HGBH41JXMN109186"
            maxLength={17}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.carModel ? '1px solid #ef4444' : '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: isAutoFilled ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isAutoFilled ? 'var(--bg-secondary)' : '#fff',
              cursor: isAutoFilled ? 'not-allowed' : 'text',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
          {errors.carModel ? (
            <p style={{
              fontSize: '11px',
              color: '#ef4444',
              margin: '4px 0 0 0'
            }}>
              {errors.carModel}
            </p>
          ) : !isAutoFilled && (
            <p style={{
              fontSize: '10px',
              color: '#6b7280',
              margin: '4px 0 0 0',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <Info size={12} />
              VIN gồm chính xác 17 ký tự chữ và số
            </p>
          )}
        </div>

        {/* Model xe */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Model xe <span style={{color: '#ef4444'}}>*</span>
          </label>
          <select
            value={vehicleInfo.modelId}
            onChange={(e) => {
              setVehicleInfo(prev => ({ ...prev, modelId: e.target.value }))
              if (onClearError) onClearError('modelId')
            }}
            disabled={isAutoFilled}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.modelId ? '1px solid #ef4444' : '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: isAutoFilled ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isAutoFilled ? 'var(--bg-secondary)' : '#fff',
              cursor: isAutoFilled ? 'not-allowed' : 'pointer',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          >
            <option value="">-- Chọn model xe --</option>
            {models.map((model) => (
              <option key={model.modelId} value={model.modelId}>
                {model.modelName}
              </option>
            ))}
          </select>
          {errors.modelId && (
            <p style={{
              fontSize: '11px',
              color: '#ef4444',
              margin: '4px 0 0 0'
            }}>
              {errors.modelId}
            </p>
          )}
        </div>

        {/* Số Km */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Số Km
          </label>
          <input
            type="text"
            value={vehicleInfo.mileage}
            onChange={(e) => setVehicleInfo(prev => ({ ...prev, mileage: e.target.value }))}
            placeholder="Nhập số km trên phương tiện của quý khách"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: 'var(--text-secondary)',
              background: '#fff',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
        </div>

        {/* Biển số xe */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '12px',
            fontWeight: 400,
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}>
            Biển số xe <span style={{color: '#ef4444'}}>*</span>
          </label>
          <input
            type="text"
            value={vehicleInfo.licensePlate}
            onChange={(e) => {
              const value = e.target.value.toUpperCase() // Auto uppercase
              setVehicleInfo(prev => ({ ...prev, licensePlate: value }))
              if (onClearError) onClearError('licensePlate')
            }}
            readOnly={isAutoFilled}
            placeholder="VD: 51A-123.45 hoặc 29A-12345"
            maxLength={15}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.licensePlate ? '1px solid #ef4444' : '1px solid var(--border-primary)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 300,
              color: isAutoFilled ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isAutoFilled ? 'var(--bg-secondary)' : '#fff',
              cursor: isAutoFilled ? 'not-allowed' : 'text',
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
          {errors.licensePlate ? (
            <p style={{
              fontSize: '11px',
              color: '#ef4444',
              margin: '4px 0 0 0'
            }}>
              {errors.licensePlate}
            </p>
          ) : !isAutoFilled && (
            <p style={{
              fontSize: '10px',
              color: '#6b7280',
              margin: '4px 0 0 0',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <Info size={12} />
              Nhập biển số theo định dạng VN: 51A-123.45 (xe con)
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
