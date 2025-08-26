import React, { useEffect, useRef, useState } from 'react'
import LeftNav from '@/components/RightNav'
import RequireAuth from '@/components/RequireAuth'
import { Card, CardBody, CardHeader, Spinner } from '@heroui/react'
import { useRequest } from '@/hooks/useRequest'
import { useAuth } from '@/context/AuthContext'



const PaymentPage = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const { token } = useAuth()
  const getToken = React.useCallback(() => token, [token])
  const { get } = useRequest(getToken)

  const [availability, setAvailability] = useState<{ menuItemId: string; name: string; price: number; available: number }[]>([])
  const [loadingInventory, setLoadingInventory] = useState(false)

  useEffect(() => {
    let stream: MediaStream | null = null
    const open = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setCameraReady(true)
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Unable to access camera'
        setCameraError(message)
      }
    }
    open()
    return () => {
      if (stream) {
        for (const track of stream.getTracks()) track.stop()
      }
    }
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoadingInventory(true)
      try {
        const inv = await get<Inventory[]>(`/inventory`)
        setInventory(inv.data || [])
        const avail = await get<{ menuItemId: string; name: string; price: number; available: number }[]>(`/stock/availability`)
        setAvailability(avail.data || [])
      } finally {
        setLoadingInventory(false)
      }
    }
    load()
  }, [])

  return (
    <RequireAuth>
      <div className="min-h-screen bg-gradient-to-br from-background to-default-50">
        <LeftNav />
        <main className="ml-64 p-8 transition-all duration-300">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">💳 Payment Terminal</h1>
              <p className="text-foreground-600">Process orders with facial recognition and real-time inventory</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Camera Section */}
              <Card className="hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">📹</span>
                    <h2 className="text-xl font-semibold">Customer Recognition</h2>
                  </div>
                </CardHeader>
                <CardBody>
                  <div className="relative bg-default-100 rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
                    {!cameraReady && !cameraError && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <Spinner size="lg" label="Opening camera..." />
                        </div>
                      </div>
                    )}
                    {cameraError && (
                      <div className="absolute inset-0 flex items-center justify-center bg-danger-50 dark:bg-danger-950">
                        <div className="text-center p-4">
                          <div className="text-4xl mb-2">📷</div>
                          <p className="text-danger-600 font-medium">Camera Error</p>
                          <p className="text-sm text-danger-500 mt-1">{cameraError}</p>
                        </div>
                      </div>
                    )}
                    <video 
                      ref={videoRef} 
                      className="w-full h-full object-cover" 
                      muted 
                      playsInline 
                    />
                  </div>
                  <div className="mt-4 p-3 bg-default-100 rounded-lg">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground-600">Status:</span>
                      <span className={`font-medium ${cameraReady ? 'text-success' : 'text-warning'}`}>
                        {cameraReady ? '🟢 Ready' : '🟡 Initializing'}
                      </span>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Menu Items Section */}
              <Card className="hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🛒</span>
                    <h2 className="text-xl font-semibold">Available Items</h2>
                  </div>
                </CardHeader>
                <CardBody>
                  {loadingInventory ? (
                    <div className="flex items-center justify-center py-12">
                      <Spinner size="lg" label="Loading menu items..." />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {availability.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
                          {availability.map((item) => (
                            <div 
                              key={item.menuItemId} 
                              className={`p-4 border rounded-lg transition-all duration-200 cursor-pointer hover:shadow-md ${
                                item.available > 0 
                                  ? 'border-success-200 bg-success-50 dark:bg-success-950 hover:bg-success-100 dark:hover:bg-success-900' 
                                  : 'border-danger-200 bg-danger-50 dark:bg-danger-950 opacity-60 cursor-not-allowed'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-2">
                                <h3 className="font-semibold text-lg">{item.name}</h3>
                                <span className="text-xl font-bold text-green-600">¥{item.price.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                <span className={`font-medium ${
                                  item.available > 0 ? 'text-success-600' : 'text-danger-600'
                                }`}>
                                  {item.available > 0 ? `✅ ${item.available} available` : '❌ Out of stock'}
                                </span>
                                {item.available > 0 && (
                                  <span className="bg-primary-100 text-primary-700 px-2 py-1 rounded text-xs font-medium">
                                    Ready to order
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <div className="text-6xl mb-4">🍽️</div>
                          <h3 className="text-xl font-semibold mb-2">No menu items available</h3>
                          <p className="text-foreground-600 mb-4">Configure your menu items in the Stock section first</p>
                        </div>
                      )}
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </RequireAuth>
  )
}

export default PaymentPage


