import { useState } from 'react';
import { X, Calendar, AlertCircle } from 'lucide-react';
import api from '@/services/api';
import toast from 'react-hot-toast';

interface CreateDayScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  technicianId: number;
  technicianName: string;
  onSuccess: () => void;
}

export function CreateDayScheduleModal({ 
  isOpen, 
  onClose, 
  technicianId, 
  technicianName,
  onSuccess 
}: CreateDayScheduleModalProps) {
  const today = new Date().toISOString().split('T')[0];
  const [workDate, setWorkDate] = useState(today);
  const [isAvailable, setIsAvailable] = useState(true);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Dùng API full-week-all-slots để tạo TẤT CẢ slots trong ngày
      const response = await api.post(
        `/TechnicianTimeSlot/technician/${technicianId}/full-week-all-slots`,
        {
          technicianId,
          startDate: workDate,
          endDate: workDate, // Same day
          isAvailable
        }
      );

      if (response.data.success) {
        const totalSlots = response.data.totalSlots || 'tất cả';
        toast.success(`✅ Tạo thành công ${totalSlots} khung giờ cho ngày ${new Date(workDate).toLocaleDateString('vi-VN')}`);
        onSuccess();
        onClose();
      } else {
        toast.error(response.data.message || 'Tạo lịch thất bại');
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || 'Lỗi khi tạo lịch';
      toast.error(errorMsg, { duration: 5000 });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999
    }}>
      <div style={{
        background: '#fff',
        borderRadius: '12px',
        width: '90%',
        maxWidth: '480px',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
              Tạo lịch làm việc
            </h3>
            <p style={{ fontSize: '14px', color: '#6b7280', margin: '4px 0 0 0' }}>
              {technicianName}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              color: '#9ca3af'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Ngày làm việc
            </label>
            <input
              type="date"
              value={workDate}
              min={today}
              onChange={(e) => setWorkDate(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '16px', padding: '12px', background: '#FFF8E5', borderRadius: '8px', display: 'flex', gap: '8px' }}>
            <AlertCircle size={16} style={{ color: '#D4A017', flexShrink: 0, marginTop: '2px' }} />
            <span style={{ fontSize: '13px', color: '#92400E' }}>
              Sẽ tạo TẤT CẢ khung giờ trong ngày (mỗi 30 phút 1 khung từ 8:00-18:00)
            </span>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                style={{ marginRight: '8px', width: '16px', height: '16px' }}
              />
              <span style={{ fontSize: '14px', color: '#374151' }}>Sẵn sàng làm việc</span>
            </label>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Ghi chú (Tùy chọn)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nhập ghi chú nếu có..."
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                boxSizing: 'border-box',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '10px 20px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                background: '#fff',
                color: '#374151',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                background: loading ? '#d1d5db' : '#FFD875',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '500',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Đang tạo...' : 'Tạo lịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateWeekScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  technicianId: number;
  technicianName: string;
  onSuccess: () => void;
}

export function CreateWeekScheduleModal({
  isOpen,
  onClose,
  technicianId,
  technicianName,
  onSuccess
}: CreateWeekScheduleModalProps) {
  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 6);
  
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextWeek.toISOString().split('T')[0]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Dùng API full-week-all-slots để tạo TẤT CẢ slots cho tuần
      const response = await api.post(
        `/TechnicianTimeSlot/technician/${technicianId}/full-week-all-slots`,
        {
          technicianId,
          startDate,
          endDate,
          isAvailable
        }
      );

      if (response.data.success) {
        const totalDays = response.data.totalDays || 0;
        const totalSlots = response.data.totalSlots || 0;
        toast.success(
          `✅ Tạo thành công!\n${totalSlots} khung giờ cho ${totalDays} ngày\n(${new Date(startDate).toLocaleDateString('vi-VN')} - ${new Date(endDate).toLocaleDateString('vi-VN')})`,
          { duration: 5000 }
        );
        onSuccess();
        onClose();
      } else {
        toast.error(response.data.message || 'Tạo lịch tuần thất bại');
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || 'Lỗi khi tạo lịch tuần';
      toast.error(errorMsg, { duration: 5000 });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999
    }}>
      <div style={{
        background: '#fff',
        borderRadius: '12px',
        width: '90%',
        maxWidth: '520px',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        <div style={{
          padding: '20px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
              Tạo lịch tuần
            </h3>
            <p style={{ fontSize: '14px', color: '#6b7280', margin: '4px 0 0 0' }}>
              {technicianName}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#9ca3af' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
                Từ ngày
              </label>
              <input
                type="date"
                value={startDate}
                min={today}
                onChange={(e) => setStartDate(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
                Đến ngày
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate || today}
                onChange={(e) => setEndDate(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px', padding: '12px', background: '#FFF8E5', borderRadius: '8px' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <AlertCircle size={16} style={{ color: '#D4A017', flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontSize: '13px', color: '#92400E' }}>
                Hệ thống sẽ tự động bỏ qua ngày Chủ nhật
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <AlertCircle size={16} style={{ color: '#D4A017', flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontSize: '13px', color: '#92400E' }}>
                Sẽ tạo TẤT CẢ khung giờ cho mỗi ngày (mỗi 30 phút 1 khung từ 8:00-18:00)
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                style={{ marginRight: '8px', width: '16px', height: '16px' }}
              />
              <span style={{ fontSize: '14px', color: '#374151' }}>Sẵn sàng làm việc</span>
            </label>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Ghi chú (Tùy chọn)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nhập ghi chú nếu có..."
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                boxSizing: 'border-box',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '10px 20px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                background: '#fff',
                color: '#374151',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                background: loading ? '#d1d5db' : '#FFD875',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '500',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Đang tạo...' : 'Tạo lịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
