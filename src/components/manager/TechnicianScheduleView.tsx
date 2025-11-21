import { useState, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Edit2, X } from 'lucide-react';
import api from '@/services/api';
import toast from 'react-hot-toast';

interface TimeSlot {
  technicianTimeSlotId: number;
  technicianId: number;
  technicianName: string;
  slotId: number;
  slotTime: string;
  workDate: string;
  isAvailable: boolean;
  notes?: string;
}

interface TechnicianScheduleViewProps {
  technicianId: number;
  technicianName: string;
}

export default function TechnicianScheduleView({ technicianId, technicianName }: TechnicianScheduleViewProps) {
  const [loading, setLoading] = useState(false);
  const [schedule, setSchedule] = useState<TimeSlot[]>([]);
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(getMonday(new Date()));
  
  // Edit slot modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null);
  const [editIsAvailable, setEditIsAvailable] = useState(true);
  const [editNotes, setEditNotes] = useState('');

  // Helper: Get Monday of the week
  function getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  // Helper: Format date to YYYY-MM-DD
  function formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  // Load schedule for the current week
  useEffect(() => {
    loadSchedule();
  }, [currentWeekStart, technicianId]);

  const loadSchedule = async () => {
    try {
      setLoading(true);
      const monday = new Date(currentWeekStart);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      const startDate = formatDate(monday);
      const endDate = formatDate(sunday);

      const response = await api.get(
        `/TechnicianTimeSlot/technician/${technicianId}/schedule`,
        {
          params: { startDate, endDate }
        }
      );

      console.log('📅 Schedule API Response:', response.data);

      // Extract data from response
      let rawData = response.data;
      if (rawData && !Array.isArray(rawData) && rawData.data) {
        rawData = rawData.data;
      }

      // Flatten nested structure: extract timeSlots from each day
      let allSlots: TimeSlot[] = [];
      if (Array.isArray(rawData)) {
        rawData.forEach(dayData => {
          if (dayData.timeSlots && Array.isArray(dayData.timeSlots)) {
            // Add workDate to each slot
            const slotsWithDate = dayData.timeSlots.map((slot: any) => ({
              ...slot,
              workDate: dayData.workDate,
              technicianId: dayData.technicianId,
              technicianName: dayData.technicianName
            }));
            allSlots = [...allSlots, ...slotsWithDate];
          }
        });
      }

      console.log('✅ Flattened schedule:', allSlots.length, 'slots');
      if (allSlots.length > 0) {
        console.log('Sample slot:', allSlots[0]);
      }
      setSchedule(allSlots);
    } catch (error: any) {
      console.error('Error loading schedule:', error);
      toast.error('Không thể tải lịch làm việc');
      setSchedule([]);
    } finally {
      setLoading(false);
    }
  };

  // Navigation
  const goToPreviousWeek = () => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentWeekStart(newDate);
  };

  const goToNextWeek = () => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentWeekStart(newDate);
  };

  const goToThisWeek = () => {
    setCurrentWeekStart(getMonday(new Date()));
  };

  // Helper: Format slot time (remove SA/CH)
  const formatSlotTime = (slotTime: string): string => {
    return slotTime.replace(/\s*(SA|CH|AM|PM)\s*/gi, '').trim();
  };

  // Helper: Check if slot has passed
  const isSlotPassed = (slot: TimeSlot): boolean => {
    try {
      // Parse time string (e.g., "8:00 SA" or "1:00 CH")
      const timeStr = slot.slotTime.toLowerCase();
      const [time] = timeStr.split(' ');
      const [hours, minutes] = time.split(':').map(Number);
      
      // Determine if AM or PM
      const isPM = timeStr.includes('ch') || timeStr.includes('pm');
      let hour24 = hours;
      
      if (isPM && hours !== 12) {
        hour24 = hours + 12;
      } else if (!isPM && hours === 12) {
        hour24 = 0;
      }
      
      // Create date object
      const slotDate = new Date(slot.workDate);
      slotDate.setHours(hour24, minutes || 0, 0, 0);
      
      return slotDate < new Date();
    } catch (error) {
      console.error('Error parsing slot time:', slot.slotTime, error);
      return false;
    }
  };

  // Handle edit slot
  const handleEditSlot = (slot: TimeSlot) => {
    setEditingSlot(slot);
    setEditIsAvailable(slot.isAvailable);
    setEditNotes(slot.notes || '');
    setShowEditModal(true);
  };

  const handleUpdateSlot = async () => {
    if (!editingSlot) return;

    // Check if slot has passed
    if (isSlotPassed(editingSlot)) {
      toast.error('Không thể cập nhật slot đã qua giờ');
      return;
    }

    try {
      const response = await api.put(`/TechnicianTimeSlot/${editingSlot.technicianTimeSlotId}`, {
        isAvailable: editIsAvailable,
        notes: editNotes || null
      });

      if (response.data.success) {
        toast.success('Cập nhật slot thành công');
        setShowEditModal(false);
        loadSchedule(); // Reload schedule
      }
    } catch (error: any) {
      console.error('Error updating slot:', error);
      toast.error(error.response?.data?.message || 'Không thể cập nhật slot');
    }
  };

  const handleDeleteSlot = async (slotId: number) => {
    if (!editingSlot) return;

    // Check if slot has passed
    if (isSlotPassed(editingSlot)) {
      toast.error('Không thể xóa slot đã qua giờ');
      return;
    }

    if (!confirm('Bạn có chắc muốn xóa slot này?')) return;

    try {
      const response = await api.delete(`/TechnicianTimeSlot/${slotId}`);
      
      if (response.data.success) {
        toast.success('Xóa slot thành công');
        setShowEditModal(false);
        loadSchedule();
      }
    } catch (error: any) {
      console.error('Error deleting slot:', error);
      toast.error(error.response?.data?.message || 'Không thể xóa slot');
    }
  };

  // Generate week days (Monday to Saturday only)
  const weekDays = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(currentWeekStart);
    date.setDate(date.getDate() + i);
    return date;
  });

  // Get slots for a specific day
  const getSlotsForDay = (date: Date): TimeSlot[] => {
    const dateStr = formatDate(date);
    return schedule.filter(slot => slot.workDate.startsWith(dateStr));
  };

  // Format week range
  const weekStart = weekDays[0];
  const weekEnd = weekDays[5]; // Saturday instead of Sunday
  const weekRangeText = `${weekStart.getDate()}/${weekStart.getMonth() + 1} - ${weekEnd.getDate()}/${weekEnd.getMonth() + 1}/${weekEnd.getFullYear()}`;

  return (
    <div style={{ background: '#ffffff', borderRadius: '8px', padding: '20px', marginTop: '12px' }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        marginBottom: '20px',
        paddingBottom: '16px',
        borderBottom: '2px solid #f3f4f6'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #FFD875 0%, #FFA94D 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Calendar size={20} style={{ color: '#ffffff' }} />
          </div>
          <div>
            <h3 style={{ 
              fontSize: '16px', 
              fontWeight: 'normal', 
              color: '#1f2937',
              margin: 0,
              marginBottom: '4px'
            }}>
              Lịch làm việc - {technicianName}
            </h3>
            <div style={{ fontSize: '13px', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={14} />
              Tuần {weekRangeText}
            </div>
          </div>
        </div>

        {/* Week Navigation */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={goToPreviousWeek}
            style={{
              padding: '8px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              background: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '13px',
              color: '#374151',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f9fafb';
              e.currentTarget.style.borderColor = '#d1d5db';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#fff';
              e.currentTarget.style.borderColor = '#e5e7eb';
            }}
          >
            <ChevronLeft size={16} />
            Trước
          </button>
          
          <button
            onClick={goToThisWeek}
            style={{
              padding: '8px 16px',
              border: '1px solid #FFD875',
              borderRadius: '6px',
              background: '#FFF8E5',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 'normal',
              color: '#92400E'
            }}
          >
            Tuần này
          </button>
          
          <button
            onClick={goToNextWeek}
            style={{
              padding: '8px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              background: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '13px',
              color: '#374151',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f9fafb';
              e.currentTarget.style.borderColor = '#d1d5db';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#fff';
              e.currentTarget.style.borderColor = '#e5e7eb';
            }}
          >
            Sau
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: '#9ca3af' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid #f3f4f6',
            borderTop: '3px solid #FFD875',
            borderRadius: '50%',
            margin: '0 auto 16px',
            animation: 'spin 1s linear infinite'
          }} />
          Đang tải lịch làm việc...
        </div>
      ) : (
        <>
          {/* Schedule Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ 
              width: '100%', 
              borderCollapse: 'collapse',
              fontSize: '13px'
            }}>
              <thead>
                <tr style={{ background: '#FFF8E5' }}>
                  <th style={{ 
                    padding: '12px', 
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    color: '#1f2937',
                    fontWeight: 'normal',
                    width: '100px'
                  }}>
                    Khung giờ
                  </th>
                  {weekDays.map((day, idx) => {
                    const isToday = formatDate(day) === formatDate(new Date());
                    const dayName = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][day.getDay()];
                    return (
                      <th key={idx} style={{ 
                        padding: '12px', 
                        textAlign: 'center',
                        borderBottom: '2px solid #e5e7eb',
                        background: isToday ? '#FFF4CC' : '#FFF8E5',
                        color: '#1f2937',
                        fontWeight: 'normal',
                        minWidth: '100px'
                      }}>
                        <div>{dayName}</div>
                        <div style={{ fontSize: '11px', fontWeight: '400', color: '#6b7280', marginTop: '4px' }}>
                          {day.getDate()}/{day.getMonth() + 1}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {/* Morning Slots */}
                <tr>
                  <td style={{ 
                    padding: '16px 12px',
                    borderBottom: '1px solid #e5e7eb',
                    fontWeight: 'normal',
                    color: '#374151'
                  }}>
                    Sáng
                  </td>
                  {weekDays.map((day, idx) => {
                    const daySlots = getSlotsForDay(day);
                    const slots = daySlots.filter(s => {
                      if (!s.slotTime) return false;
                      const time = s.slotTime.toLowerCase();
                      // Match morning slots: 8-11 AM (SA)
                      return time.includes('sa') || time.includes('am');
                    });
                    
                    if (idx === 0 && daySlots.length > 0) {
                      console.log(`📊 Day ${formatDate(day)}:`, daySlots.length, 'total,', slots.length, 'morning');
                      console.log('Sample slot:', daySlots[0]);
                    }
                    
                    const isToday = formatDate(day) === formatDate(new Date());
                    return (
                      <td key={idx} style={{ 
                        padding: '8px',
                        borderBottom: '1px solid #e5e7eb',
                        textAlign: 'center',
                        background: isToday ? '#fffbf0' : '#fff',
                        verticalAlign: 'middle'
                      }}>
                        {slots.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {slots.map(slot => {
                              const isPast = isSlotPassed(slot);
                              
                              return (
                              <div
                                key={slot.technicianTimeSlotId}
                                onClick={() => !isPast && handleEditSlot(slot)}
                                style={{
                                  padding: '6px 8px',
                                  borderRadius: '6px',
                                  background: isPast ? '#f3f4f6' : (slot.isAvailable ? '#D1FAE5' : '#FEE2E2'),
                                  border: `1px solid ${isPast ? '#d1d5db' : (slot.isAvailable ? '#10B981' : '#EF4444')}`,
                                  fontSize: '12px',
                                  color: isPast ? '#9ca3af' : (slot.isAvailable ? '#065F46' : '#991B1B'),
                                  fontWeight: 'normal',
                                  opacity: isPast ? 0.6 : 1,
                                  textDecoration: isPast ? 'line-through' : 'none',
                                  cursor: isPast ? 'not-allowed' : 'pointer',
                                  transition: 'transform 0.1s',
                                  position: 'relative'
                                }}
                                onMouseEnter={(e) => {
                                  if (!isPast) e.currentTarget.style.transform = 'scale(1.05)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'scale(1)';
                                }}
                                title={isPast ? 'Đã qua giờ' : 'Click để chỉnh sửa'}
                              >
                                {slot.isAvailable ? '✓' : '✗'} {formatSlotTime(slot.slotTime) || 'N/A'}
                                {!isPast && (
                                  <Edit2 size={10} style={{ 
                                    position: 'absolute', 
                                    top: '2px', 
                                    right: '2px',
                                    opacity: 0.6
                                  }} />
                                )}
                              </div>
                              );
                            })}
                          </div>
                        ) : (
                          <span style={{ color: '#d1d5db', fontSize: '20px' }}>-</span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Afternoon Slots */}
                <tr>
                  <td style={{ 
                    padding: '16px 12px',
                    borderBottom: '1px solid #e5e7eb',
                    fontWeight: 'normal',
                    color: '#374151'
                  }}>
                    Chiều
                  </td>
                  {weekDays.map((day, idx) => {
                    const slots = getSlotsForDay(day).filter(s => {
                      if (!s.slotTime) return false;
                      const time = s.slotTime.toLowerCase();
                      // Match afternoon slots: 12-17 PM (CH)
                      return time.includes('ch') || (time.includes('pm') && !time.startsWith('12'));
                    });
                    const isToday = formatDate(day) === formatDate(new Date());
                    return (
                      <td key={idx} style={{ 
                        padding: '8px',
                        borderBottom: '1px solid #e5e7eb',
                        textAlign: 'center',
                        background: isToday ? '#fffbf0' : '#fff',
                        verticalAlign: 'middle'
                      }}>
                        {slots.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {slots.map(slot => {
                              const isPast = isSlotPassed(slot);
                              
                              return (
                              <div
                                key={slot.technicianTimeSlotId}
                                onClick={() => !isPast && handleEditSlot(slot)}
                                style={{
                                  padding: '6px 8px',
                                  borderRadius: '6px',
                                  background: isPast ? '#f3f4f6' : (slot.isAvailable ? '#D1FAE5' : '#FEE2E2'),
                                  border: `1px solid ${isPast ? '#d1d5db' : (slot.isAvailable ? '#10B981' : '#EF4444')}`,
                                  fontSize: '12px',
                                  color: isPast ? '#9ca3af' : (slot.isAvailable ? '#065F46' : '#991B1B'),
                                  fontWeight: 'normal',
                                  opacity: isPast ? 0.6 : 1,
                                  textDecoration: isPast ? 'line-through' : 'none',
                                  cursor: isPast ? 'not-allowed' : 'pointer',
                                  transition: 'transform 0.1s',
                                  position: 'relative'
                                }}
                                onMouseEnter={(e) => {
                                  if (!isPast) e.currentTarget.style.transform = 'scale(1.05)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'scale(1)';
                                }}
                                title={isPast ? 'Đã qua giờ' : 'Click để chỉnh sửa'}
                              >
                                {slot.isAvailable ? '✓' : '✗'} {formatSlotTime(slot.slotTime) || 'N/A'}
                                {!isPast && (
                                  <Edit2 size={10} style={{ 
                                    position: 'absolute', 
                                    top: '2px', 
                                    right: '2px',
                                    opacity: 0.6
                                  }} />
                                )}
                              </div>
                              );
                            })}
                          </div>
                        ) : (
                          <span style={{ color: '#d1d5db', fontSize: '20px' }}>-</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div style={{ 
            marginTop: '20px',
            padding: '16px',
            background: '#f9fafb',
            borderRadius: '8px',
            display: 'flex',
            gap: '24px',
            fontSize: '13px',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                background: '#D1FAE5',
                border: '1px solid #10B981'
              }} />
              <span style={{ color: '#374151' }}>Sẵn sàng</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                background: '#FEE2E2',
                border: '1px solid #EF4444'
              }} />
              <span style={{ color: '#374151' }}>Bận / Nghỉ</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                background: '#FFF4CC',
                border: '1px solid #FFD875'
              }} />
              <span style={{ color: '#374151' }}>Hôm nay</span>
            </div>
          </div>

          {/* Empty State */}
          {schedule.length === 0 && !loading && (
            <div style={{
              padding: '40px',
              textAlign: 'center',
              color: '#9ca3af',
              background: '#f9fafb',
              borderRadius: '8px',
              marginTop: '20px'
            }}>
              <Calendar size={48} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
              <div style={{ fontSize: '14px', fontWeight: 'normal', marginBottom: '4px' }}>
                Chưa có lịch làm việc
              </div>
              <div style={{ fontSize: '13px' }}>
                Kỹ thuật viên chưa có lịch làm việc cho tuần này
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit Slot Modal */}
      {showEditModal && editingSlot && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }} onClick={() => setShowEditModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '500px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }} onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div style={{
              padding: '20px',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'normal', color: '#111827' }}>
                  Chỉnh sửa Slot
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#6b7280' }}>
                  {formatSlotTime(editingSlot.slotTime)} - {new Date(editingSlot.workDate).toLocaleDateString('vi-VN')}
                </p>
                {isSlotPassed(editingSlot) && (
                  <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#EF4444', fontWeight: 'normal' }}>
                    ⚠️ Slot này đã qua giờ, không thể chỉnh sửa
                  </p>
                )}
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6b7280'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '20px' }}>
              {/* Status */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 'normal', color: '#374151', marginBottom: '8px' }}>
                  Trạng thái
                </label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    onClick={() => !isSlotPassed(editingSlot) && setEditIsAvailable(true)}
                    disabled={isSlotPassed(editingSlot)}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: '8px',
                      border: editIsAvailable ? '2px solid #10B981' : '1px solid #d1d5db',
                      background: editIsAvailable ? '#D1FAE5' : 'white',
                      color: editIsAvailable ? '#065F46' : '#374151',
                      fontWeight: 'normal',
                      cursor: isSlotPassed(editingSlot) ? 'not-allowed' : 'pointer',
                      opacity: isSlotPassed(editingSlot) ? 0.5 : 1,
                      transition: 'all 0.2s'
                    }}
                  >
                    ✓ Sẵn sàng
                  </button>
                  <button
                    onClick={() => !isSlotPassed(editingSlot) && setEditIsAvailable(false)}
                    disabled={isSlotPassed(editingSlot)}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: '8px',
                      border: !editIsAvailable ? '2px solid #EF4444' : '1px solid #d1d5db',
                      background: !editIsAvailable ? '#FEE2E2' : 'white',
                      color: !editIsAvailable ? '#991B1B' : '#374151',
                      fontWeight: 'normal',
                      cursor: isSlotPassed(editingSlot) ? 'not-allowed' : 'pointer',
                      opacity: isSlotPassed(editingSlot) ? 0.5 : 1,
                      transition: 'all 0.2s'
                    }}
                  >
                    ✗ Bận
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 'normal', color: '#374151', marginBottom: '8px' }}>
                  Ghi chú
                </label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  disabled={isSlotPassed(editingSlot)}
                  placeholder="Ví dụ: Nghỉ phép, Đào tạo..."
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                    opacity: isSlotPassed(editingSlot) ? 0.5 : 1,
                    cursor: isSlotPassed(editingSlot) ? 'not-allowed' : 'text'
                  }}
                />
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={handleUpdateSlot}
                  disabled={isSlotPassed(editingSlot)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: isSlotPassed(editingSlot) ? '#D1D5DB' : '#FFD875',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                    fontWeight: 'normal',
                    cursor: isSlotPassed(editingSlot) ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    opacity: isSlotPassed(editingSlot) ? 0.6 : 1
                  }}
                >
                  Lưu thay đổi
                </button>
                <button
                  onClick={() => handleDeleteSlot(editingSlot.technicianTimeSlotId)}
                  disabled={isSlotPassed(editingSlot)}
                  style={{
                    padding: '12px 20px',
                    background: 'white',
                    border: '1px solid #EF4444',
                    borderRadius: '8px',
                    color: '#EF4444',
                    fontWeight: 'normal',
                    cursor: isSlotPassed(editingSlot) ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    opacity: isSlotPassed(editingSlot) ? 0.5 : 1
                  }}
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSS Animation */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
