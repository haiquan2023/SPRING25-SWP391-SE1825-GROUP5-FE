import React, { useState } from 'react'
import { ServiceChecklistTemplateService } from '@/services/serviceChecklistTemplateService'
import toast from 'react-hot-toast'

interface ServiceFormProps {
  services: any[]
  selectedServices: string[]
  onToggleService: (serviceId: string) => void
  maxSelection?: number
}

export default function ServiceForm({
  services,
  selectedServices,
  onToggleService,
  maxSelection = 1
}: ServiceFormProps) {
  const [expandedServices, setExpandedServices] = useState<Set<string>>(new Set())
  const [serviceItems, setServiceItems] = useState<Record<string, any[]>>({})
  const [loadingItems, setLoadingItems] = useState<Set<string>>(new Set())

  const handleToggleService = (serviceId: string) => {
    const isCurrentlySelected = selectedServices.includes(serviceId)
    
    // Nếu đang chọn thì cho phép bỏ chọn
    if (isCurrentlySelected) {
      onToggleService(serviceId)
      return
    }
    
    // Nếu chưa chọn, kiểm tra số lượng đã chọn
    if (selectedServices.length >= maxSelection) {
      toast.error(`Bạn chỉ có thể chọn tối đa ${maxSelection} dịch vụ`)
      return
    }
    
    onToggleService(serviceId)
  }

  const toggleServiceDetails = async (serviceId: string) => {
    const newExpanded = new Set(expandedServices)
    
    if (newExpanded.has(serviceId)) {
      // Collapse
      newExpanded.delete(serviceId)
      setExpandedServices(newExpanded)
    } else {
      // Expand and load items if not loaded
      newExpanded.add(serviceId)
      setExpandedServices(newExpanded)
      
      if (!serviceItems[serviceId]) {
        // Load checklist items
        setLoadingItems(prev => new Set(prev).add(serviceId))
        try {
          // 1. Load templates của service để lấy templateId
          const templates = await ServiceChecklistTemplateService.getTemplatesByService(Number(serviceId), true)
          
          // 2. Lấy tất cả categories từ tất cả templates
          const allCategories: any[] = []
          
          for (const template of templates) {
            const templateId = template.templateId || template.templateID
            if (templateId) {
              // 3. Gọi API /service-templates/{templateId}/items
              const items = await ServiceChecklistTemplateService.getTemplateItems(templateId)
              
              // 4. Extract categories từ items
              if (Array.isArray(items)) {
                items.forEach((item: any) => {
                  if (item.category) {
                    // Tránh duplicate
                    const exists = allCategories.some(c => c.categoryId === item.category.categoryId)
                    if (!exists) {
                      allCategories.push(item.category)
                    }
                  }
                })
              }
            }
          }
          
          setServiceItems(prev => ({ ...prev, [serviceId]: allCategories }))
        } catch (error) {
          console.error('Error loading service items:', error)
          toast.error('Không thể tải chi tiết dịch vụ')
          newExpanded.delete(serviceId)
          setExpandedServices(newExpanded)
        } finally {
          setLoadingItems(prev => {
            const newSet = new Set(prev)
            newSet.delete(serviceId)
            return newSet
          })
        }
      }
    }
  }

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
        }}>3</div>
        <h3 style={{
          fontSize: '14px',
          fontWeight: 500,
          margin: 0,
          color: 'var(--text-primary)'
        }}>Dịch vụ</h3>
      </div>

      {/* Services List */}
      <div style={{ marginBottom: '8px' }}>
        <label style={{
          display: 'block',
          fontSize: '12px',
          fontWeight: 400,
          color: 'var(--text-secondary)',
          marginBottom: '8px'
        }}>
          Dịch vụ <span style={{color: '#ef4444'}}>*</span>
        </label>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {services.map((service) => {
          const isSelected = selectedServices.includes(String(service.id))
          const isExpanded = expandedServices.has(String(service.id))
          const isLoading = loadingItems.has(String(service.id))
          const items = serviceItems[String(service.id)] || []
          
          return (
            <div
              key={service.id}
              style={{
                border: '1px solid var(--border-primary)',
                borderRadius: '6px',
                background: '#fff'
              }}
            >
              {/* Service Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                  <input
                    type="checkbox"
                    id={`service-${service.id}`}
                    checked={isSelected}
                    onChange={() => handleToggleService(String(service.id))}
                    style={{
                      width: '18px',
                      height: '18px',
                      cursor: 'pointer'
                    }}
                  />
                  <label
                    htmlFor={`service-${service.id}`}
                    style={{
                      fontSize: '13px',
                      fontWeight: 400,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      flex: 1
                    }}
                  >
                    {service.name}
                  </label>
                </div>
                <button
                  onClick={() => toggleServiceDetails(String(service.id))}
                  disabled={isLoading}
                  style={{
                    fontSize: '12px',
                    color: isExpanded ? '#10b981' : '#3b82f6',
                    textDecoration: 'none',
                    fontWeight: 400,
                    background: 'none',
                    border: 'none',
                    cursor: isLoading ? 'wait' : 'pointer',
                    padding: 0
                  }}
                >
                  {isLoading ? 'Đang tải...' : isExpanded ? 'Xong' : 'Thêm chi tiết'}
                </button>
              </div>

              {/* Checklist Items */}
              {isExpanded && items.length > 0 && (
                <div style={{
                  borderTop: '1px solid var(--border-primary)',
                  padding: '12px',
                  background: '#f9fafb'
                }}>
                  <div style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    marginBottom: '8px'
                  }}>
                    Danh mục phụ tùng sẽ được bảo dưỡng:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {items.map((item, index) => (
                        <div
                          key={item.categoryId || index}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '12px',
                            color: 'var(--text-primary)'
                          }}
                        >
                          <div style={{
                            width: '4px',
                            height: '4px',
                            borderRadius: '50%',
                            background: 'var(--text-secondary)'
                          }}></div>
                          <span>
                            {item.categoryName || item.description || `Danh mục #${item.categoryId || index + 1}`}
                          </span>
                        </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {isExpanded && items.length === 0 && !isLoading && (
                <div style={{
                  borderTop: '1px solid var(--border-primary)',
                  padding: '12px',
                  background: '#f9fafb',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  textAlign: 'center'
                }}>
                  Không có thông tin chi tiết
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
