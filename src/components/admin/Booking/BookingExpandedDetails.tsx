import React from 'react';
import { User, Car, Wrench, Phone, Mail, MapPin, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { AdminBookingSummary, BookingDetail } from '@/services/bookingService';

interface BookingExpandedDetailsProps {
  booking: AdminBookingSummary;
  detail: BookingDetail;
}

const BookingExpandedDetails: React.FC<BookingExpandedDetailsProps> = ({ booking, detail }) => {
  const getResultBadge = (result: string) => {
    const resultLower = result?.toLowerCase() || '';
    
    if (resultLower === 'pass' || resultLower === 'đạt') {
      return {
        icon: <CheckCircle size={16} />,
        color: '#22C55E',
        bg: '#F0FDF4',
        label: 'Đạt'
      };
    } else if (resultLower === 'fail' || resultLower === 'không đạt') {
      return {
        icon: <XCircle size={16} />,
        color: '#EF4444',
        bg: '#FEE2E2',
        label: 'Không đạt'
      };
    } else {
      return {
        icon: <AlertCircle size={16} />,
        color: '#F59E0B',
        bg: '#FEF3C7',
        label: 'N/A'
      };
    }
  };
  
  const hasItems = detail.maintenanceChecklist?.items && detail.maintenanceChecklist.items.length > 0;
  
  return (
    <div className="booking-details-expanded" style={{ 
      padding: '20px',
      background: '#fffbeb'
    }}>
      {/* Parts Inspection Table */}
      {hasItems ? (
        <div style={{
          display: 'block',
          visibility: 'visible',
          opacity: 1,
          width: '100%',
          minHeight: '200px'
        }}>
          <div style={{
            borderBottom: '2px solid #e5e7eb',
            marginBottom: '16px',
            paddingBottom: '8px',
            display: 'block',
            visibility: 'visible'
          }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#374151',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              margin: 0,
              visibility: 'visible'
            }}>
              <Wrench size={20} style={{ color: '#FFD875' }} />
              Danh sách phụ tùng đã kiểm tra
            </h3>
          </div>

          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            background: '#fff',
            border: '1px solid #e5e7eb',
            display: 'table',
            visibility: 'visible',
            opacity: 1,
            tableLayout: 'fixed'
          }}>
            <thead style={{
              display: 'table-header-group',
              visibility: 'visible',
              opacity: 1
            }}>
              <tr style={{
                background: '#f9fafb',
                display: 'table-row',
                visibility: 'visible',
                opacity: 1
              }}>
                <th style={{
                  padding: '10px 12px',
                  textAlign: 'left',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#6b7280',
                  border: '1px solid #e5e7eb',
                  display: 'table-cell',
                  visibility: 'visible',
                  opacity: 1
                }}>
                  Tên phụ tùng
                </th>
                <th style={{
                  padding: '10px 12px',
                  textAlign: 'left',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#6b7280',
                  border: '1px solid #e5e7eb',
                  width: '150px',
                  display: 'table-cell',
                  visibility: 'visible',
                  opacity: 1
                }}>
                  Kết quả
                </th>
                <th style={{
                  padding: '10px 12px',
                  textAlign: 'left',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#6b7280',
                  border: '1px solid #e5e7eb',
                  display: 'table-cell',
                  visibility: 'visible',
                  opacity: 1
                }}>
                  Ghi chú
                </th>
              </tr>
            </thead>
            <tbody style={{
              display: 'table-row-group',
              visibility: 'visible',
              opacity: 1
            }}>
              {detail.maintenanceChecklist.items.map((item, index) => {
                const badge = getResultBadge(item.result);
                return (
                  <tr key={item.resultId || index} style={{
                    borderBottom: '1px solid #e5e7eb',
                    display: 'table-row',
                    visibility: 'visible',
                    opacity: 1
                  }}>
                    <td style={{
                      padding: '10px 12px',
                      fontSize: '13px',
                      color: '#374151',
                      border: '1px solid #e5e7eb',
                      display: 'table-cell',
                      visibility: 'visible',
                      opacity: 1
                    }}>
                      <strong>{item.partName}</strong>
                    </td>
                    <td style={{
                      padding: '10px 12px',
                      border: '1px solid #e5e7eb',
                      display: 'table-cell',
                      visibility: 'visible',
                      opacity: 1
                    }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '500',
                        color: badge.color,
                        background: badge.bg,
                        border: `1px solid ${badge.color}`
                      }}>
                        {badge.icon}
                        {badge.label}
                      </span>
                    </td>
                    <td style={{
                      padding: '10px 12px',
                      fontSize: '13px',
                      color: '#6b7280',
                      border: '1px solid #e5e7eb',
                      display: 'table-cell',
                      visibility: 'visible',
                      opacity: 1
                    }}>
                      {item.description || '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          color: '#9ca3af',
          fontSize: '14px'
        }}>
          <Wrench size={32} style={{ color: '#d1d5db', margin: '0 auto 12px' }} />
          <div>Chưa có dữ liệu kiểm tra phụ tùng</div>
        </div>
      )}
    </div>
  );
};

export default BookingExpandedDetails;
