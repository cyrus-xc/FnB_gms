import React, { useCallback, useEffect, useMemo, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import LeftNav from '@/components/RightNav'
import { Button, Card, CardBody, CardHeader, Chip, Divider, Spinner } from '@heroui/react'
import { useAuth } from '@/context/AuthContext'
import { useRequest } from '@/hooks/useRequest'

type Order = {
  id: string
  paymentMethod: string
  status: 'finish' | 'canceled' | 'delayed' | string
  createdAt: number
  customerName?: string
  customerGender?: string
  customerAge?: number
}

type OrderItem = {
  id: string
  orderId: string
  menuItemId: string
  quantity: number
  singlePrice: number
}

type OrdersResponse = {
  orders: Order[]
  items: OrderItem[]
}

const statusColor = (s: string) => {
  if (s === 'finish') return 'success'
  if (s === 'canceled') return 'danger'
  if (s === 'delayed') return 'warning'
  return 'default'
}

const OrdersPage = () => {
  const { token } = useAuth()
  const getToken = useCallback(() => token, [token])
  const { get, put } = useRequest(getToken)
  const [data, setData] = useState<OrdersResponse>({ orders: [], items: [] })
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)

  const grouped = useMemo(() => {
    const map = new Map<string, OrderItem[]>()
    for (const it of data.items) {
      const arr = map.get(it.orderId) || []
      arr.push(it)
      map.set(it.orderId, arr)
    }
    return map
  }, [data.items])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await get<OrdersResponse>('/orders')
      setData({ orders: res.data?.orders || [], items: res.data?.items || [] })
    } finally {
      setLoading(false)
    }
  }, [get])

  useEffect(() => {
    load()
  }, [])

  const changeStatus = useCallback(async (id: string, status: 'finish' | 'canceled' | 'delayed') => {
    setSavingId(id)
    try {
      await put(`/orders/${id}/status`, { status })
      await load()
    } finally {
      setSavingId(null)
    }
  }, [put, load])

  return (
    <RequireAuth>
      <div className="min-h-screen bg-gradient-to-br from-background to-default-50">
        <LeftNav />
        <main className="ml-64 p-8 transition-all duration-300">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">📋 Order Management</h1>
              <p className="text-foreground-600">Track and manage customer orders in real-time</p>
            </div>
            
            <Card className="hover:shadow-lg transition-all duration-200">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between w-full">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    📋 Orders ({data.orders.length})
                  </h2>
                  {loading && <Spinner size="sm" />}
                </div>
              </CardHeader>
              <CardBody>
                {loading && data.orders.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <Spinner size="lg" label="Loading orders..." />
                  </div>
                ) : !loading && data.orders.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">📋</div>
                    <h3 className="text-xl font-semibold mb-2">No orders yet</h3>
                    <p className="text-foreground-600">Orders will appear here once customers start purchasing</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.orders.map((o) => {
                      const items = grouped.get(o.id) || []
                      const total = items.reduce((acc, it) => acc + it.singlePrice * it.quantity, 0)
                      
                      return (
                        <Card key={o.id} className="border border-default-200 hover:shadow-md transition-all duration-200">
                          <CardBody className="p-6">
                            {/* Order Header */}
                            <div className="flex flex-wrap items-center gap-4 mb-4">
                              <div className="flex items-center gap-2">
                                <span className="text-lg font-bold text-primary">#{o.id}</span>
                                <Chip color={statusColor(o.status)} size="sm" variant="flat">
                                  {o.status}
                                </Chip>
                              </div>
                              
                              <div className="flex flex-wrap items-center gap-4 text-sm text-foreground-600">
                                <span>💳 {o.paymentMethod}</span>
                                <span>🕰️ {new Date(o.createdAt).toLocaleString()}</span>
                                <span>👤 {o.customerName || 'Anonymous'}</span>
                                {o.customerGender && <span>⚧️ {o.customerGender}</span>}
                                {o.customerAge && <span>🎂 {o.customerAge}y</span>}
                              </div>
                              
                              <div className="ml-auto">
                                <span className="text-2xl font-bold text-green-600">¥{total.toFixed(2)}</span>
                              </div>
                            </div>
                            
                            <Divider className="my-4" />
                            
                            {/* Order Items */}
                            <div className="mb-4">
                              <h4 className="font-semibold mb-3 text-foreground-700">Order Items</h4>
                              <div className="grid grid-cols-1 gap-2">
                                {items.map((it) => (
                                  <div key={it.id} className="flex justify-between items-center p-3 bg-default-50 dark:bg-default-100 rounded-lg">
                                    <div className="flex items-center gap-3">
                                      <span className="font-medium">{it.menuItemId}</span>
                                      <span className="text-sm text-foreground-600">x{it.quantity}</span>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-semibold">¥{(it.singlePrice * it.quantity).toFixed(2)}</div>
                                      <div className="text-xs text-foreground-500">¥{it.singlePrice.toFixed(2)} each</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex gap-3 justify-end">
                              <Button 
                                size="sm" 
                                color="success" 
                                variant="flat" 
                                isLoading={savingId === o.id} 
                                onPress={() => changeStatus(o.id, 'finish')}
                                startContent="✅"
                              >
                                Complete
                              </Button>
                              <Button 
                                size="sm" 
                                color="warning" 
                                variant="flat" 
                                isLoading={savingId === o.id} 
                                onPress={() => changeStatus(o.id, 'delayed')}
                                startContent="⏱️"
                              >
                                Delay
                              </Button>
                              <Button 
                                size="sm" 
                                color="danger" 
                                variant="flat" 
                                isLoading={savingId === o.id} 
                                onPress={() => changeStatus(o.id, 'canceled')}
                                startContent="❌"
                              >
                                Cancel
                              </Button>
                            </div>
                          </CardBody>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </main>
      </div>
    </RequireAuth>
  )
}

export default OrdersPage


