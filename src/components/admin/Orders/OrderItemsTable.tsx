import React from 'react';
import { Star } from 'lucide-react';

interface OrderItemsTableProps {
  orderId: number | string;
  items: any[];
  isLoading: boolean;
  fulfillmentCenterName?: string;
  totalAmount?: number;
}

export default function OrderItemsTable({
  orderId,
  items,
  isLoading,
  fulfillmentCenterName = 'Chưa chọn',
  totalAmount,
}: OrderItemsTableProps) {
  const formatPrice = (n: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n || 0);

  return (
    <div style={{ background: '#fff', borderRadius: '8px', padding: '16px', marginTop: '12px' }}>
      {/* Table Header - DIV Grid */}
      <div style={{
        display: 'flex',
        backgroundColor: '#FFF8E5',
        border: '1px solid #e5e7eb',
        borderBottom: '2px solid #e5e7eb',
        fontSize: '13px',
        color: '#111827',
        fontFamily: 'system-ui, sans-serif'
      }}>
        <div style={{ width: '100px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', boxSizing: 'border-box' }}>
          Mã sản phẩm
        </div>
        <div style={{ flex: '1 1 auto', padding: '12px 10px', borderRight: '1px solid #e5e7eb', boxSizing: 'border-box' }}>
          Sản phẩm
        </div>
        <div style={{ width: '140px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', boxSizing: 'border-box' }}>
          Mã phụ tùng
        </div>
        <div style={{ width: '80px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', textAlign: 'center', boxSizing: 'border-box' }}>
          SL
        </div>
        <div style={{ width: '140px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', textAlign: 'right', boxSizing: 'border-box' }}>
          Đơn giá
        </div>
        <div style={{ width: '140px', padding: '12px 10px', textAlign: 'right', boxSizing: 'border-box' }}>
          Thành tiền
        </div>
      </div>

      {/* Table Body - DIV Grid */}
      <div style={{
        borderLeft: '1px solid #e5e7eb',
        borderRight: '1px solid #e5e7eb',
        borderBottom: '1px solid #e5e7eb'
      }}>
        {isLoading ? (
          // Loading skeleton
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={`loading-${idx}`} style={{
              display: 'flex',
              padding: '12px 10px',
              borderBottom: idx < 2 ? '1px solid #e5e7eb' : 'none',
              backgroundColor: '#fff'
            }}>
              <div style={{ flex: '1 1 auto', padding: '0 10px' }}>
                <div style={{
                  height: '40px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 37%, #f3f4f6 63%)',
                  backgroundSize: '400% 100%',
                  animation: 'skeleton-loading 1.4s ease infinite'
                }} />
              </div>
            </div>
          ))
        ) : !items || items.length === 0 ? (
          // Empty state
          <div style={{
            padding: '40px 20px',
            textAlign: 'center',
            color: '#6b7280',
            fontSize: '13px'
          }}>
            Không có sản phẩm
          </div>
        ) : (
          // Items list
          items.map((item: any, idx: number) => {
            const orderItemId = item.orderItemId || item.OrderItemId || item.id || item.Id || idx + 1;
            const partId = item.partId || item.PartId || item.id || item.Id || idx + 1;
            const partNumber = item.partNumber || item.PartNumber || '';
            const name = item.partName || item.PartName || item.name || item.Name || `Item #${idx + 1}`;
            const brand = item.brand || item.Brand || '';
            const imageUrl = item.imageUrl || item.ImageUrl || '';
            const rating = item.rating || item.Rating;
            const qty = item.quantity || item.Quantity || item.qty || 0;
            const unitPrice = item.unitPrice || item.UnitPrice || item.price || item.Price || 0;
            const lineTotal = item.lineTotal || item.LineTotal || (qty * unitPrice) || 0;

            return (
              <div
                key={`${orderId}-${partId}-${idx}`}
                style={{
                  display: 'flex',
                  borderBottom: idx < items.length - 1 ? '1px solid #e5e7eb' : 'none',
                  backgroundColor: '#fff',
                  alignItems: 'stretch',
                  minHeight: '64px'
                }}
              >
                {/* Order Item ID Column */}
                <div style={{ width: '100px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', fontSize: '13px', color: '#374151', boxSizing: 'border-box', display: 'flex', alignItems: 'center' }}>
                  #{orderItemId}
                </div>

                {/* Product Column */}
                <div style={{ flex: '1 1 auto', padding: '12px 10px', borderRight: '1px solid #e5e7eb', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={name}
                        style={{
                          width: '40px',
                          height: '40px',
                          objectFit: 'cover',
                          borderRadius: '4px',
                          border: '1px solid #e5e7eb',
                          flexShrink: 0
                        }}
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    )}
                    <div>
                      <div style={{ color: '#1f2937', fontSize: '14px', marginBottom: '2px' }}>
                        {name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {brand && <span>{brand}</span>}
                        {brand && rating !== null && rating !== undefined && <span>•</span>}
                        {rating !== null && rating !== undefined && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <Star size={12} style={{ color: '#f59e0b' }} />
                            {Number(rating).toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Part Number Column */}
                <div style={{ width: '140px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', fontSize: '13px', color: '#374151', boxSizing: 'border-box', display: 'flex', alignItems: 'center' }}>
                  {partNumber || '-'}
                </div>

                {/* Quantity Column */}
                <div style={{ width: '80px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', textAlign: 'center', color: '#111827', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {qty}
                </div>

                {/* Unit Price Column */}
                <div style={{ width: '140px', padding: '12px 10px', borderRight: '1px solid #e5e7eb', textAlign: 'right', color: '#111827', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                  {formatPrice(unitPrice)}
                </div>

                {/* Line Total Column */}
                <div style={{ width: '140px', padding: '12px 10px', textAlign: 'right', color: '#D4A017', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                  {formatPrice(lineTotal)}
                </div>
              </div>
            );
          })
        )}
      </div>

      <style>{`
        @keyframes skeleton-loading {
          0% { background-position: 100% 50%; }
          100% { background-position: 0 50%; }
        }
      `}</style>
    </div>
  );
}
