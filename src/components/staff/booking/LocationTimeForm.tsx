import React from 'react'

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
            <select
              value={locationTimeInfo.technicianId}
              onChange={(e) => onSelectTechnician(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 400,
                color: '#111827',
                background: '#ffffff',
                cursor: 'pointer',
                boxSizing: 'border-box',
                outline: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                appearance: 'none'
              }}
            >
              <option value="" style={{ color: '#6b7280', background: '#fff' }}>-- Chọn kỹ thuật viên --</option>
              {technicians.map((tech) => (
                <option 
                  key={tech.technicianId} 
                  value={tech.technicianId} 
                  style={{ 
                    color: '#111827',
                    background: '#fff',
                    padding: '8px'
                  }}
                >
                  {tech.fullName || tech.userName}
                </option>
              ))}
            </select>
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
