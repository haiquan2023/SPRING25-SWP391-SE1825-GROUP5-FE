import React from 'react'
import CustomSelect from './CustomSelect'

interface LocationTimeFormProps {
  technicians: any[]
  slots: any[]
  locationTimeInfo: {
    technicianId: string
    date: string
    time: string
  }
  onSelectTechnician: (technicianId: string) => void
  onSelectDate: (date: string) => void
  onSelectSlot: (slotTime: string, slot: any) => void
}

export default function LocationTimeForm({
  technicians,
  slots,
  locationTimeInfo,
  onSelectTechnician,
  onSelectDate,
  onSelectSlot
}: LocationTimeFormProps) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: '8px',
      padding: '20px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '16px'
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
        }}>4</div>
        <h3 style={{
          fontSize: '14px',
          fontWeight: 500,
          margin: 0,
          color: 'var(--text-primary)'
        }}>Thời gian</h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Technician Selector */}
        <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: 400,
              color: 'var(--text-secondary)',
              marginBottom: '8px'
            }}>
              Kỹ thuật viên <span style={{color: '#ef4444'}}>*</span>
            </label>
            <CustomSelect
              value={locationTimeInfo.technicianId}
              onChange={onSelectTechnician}
              options={[
                { value: '', label: '-- Chọn kỹ thuật viên --' },
                ...technicians.map(tech => ({
                  value: String(tech.technicianId),
                  label: tech.userFullName || tech.fullName || tech.userName || `KTV #${tech.technicianId}`
                }))
              ]}
              placeholder="-- Chọn kỹ thuật viên --"
            />
        </div>

        {/* Date Selector */}
        <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: 400,
              color: 'var(--text-secondary)',
              marginBottom: '8px'
            }}>
              Ngày <span style={{color: '#ef4444'}}>*</span>
            </label>
            <input
              type="date"
              value={locationTimeInfo.date}
              onChange={(e) => onSelectDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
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
            />
        </div>

        {/* Time Slot Selector */}
        <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: 400,
              color: 'var(--text-secondary)',
              marginBottom: '8px'
            }}>
              Giờ <span style={{color: '#ef4444'}}>*</span>
            </label>
            <select
              value={locationTimeInfo.time}
              onChange={(e) => {
                const selectedSlot = slots.find(s => s.slotTime === e.target.value)
                onSelectSlot(e.target.value, selectedSlot)
              }}
              disabled={!locationTimeInfo.date || slots.length === 0}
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
                outline: 'none',
                opacity: !locationTimeInfo.date || slots.length === 0 ? 0.5 : 1
              }}
            >
              <option value="">-- Chọn giờ --</option>
              {slots.map((slot) => (
                <option
                  key={slot.slotId}
                  value={slot.slotTime}
                  disabled={!slot.isAvailable}
                >
                  {slot.slotLabel || slot.slotTime} {!slot.isAvailable ? '(Không khả dụng)' : ''}
                </option>
              ))}
            </select>
        </div>
      </div>
    </div>
  )
}
