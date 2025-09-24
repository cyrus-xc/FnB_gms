import React, { useEffect, useRef, useState } from 'react'
import LeftNav from '@/components/RightNav'
import RequireAuth from '@/components/RequireAuth'
import { Card, CardBody, CardHeader, Spinner, Switch } from '@heroui/react'
import { FaceDetection, FaceAnalysis, FaceDetectionResult } from '@/components/deepface'



const PaymentPage = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  
  // Face detection state
  const [faceDetectionEnabled, setFaceDetectionEnabled] = useState(true)
  const [faceResults, setFaceResults] = useState<FaceDetectionResult[]>([])
  const [faceAnalysisLoading, setFaceAnalysisLoading] = useState(false)
  
  const handleFaceDetection = (results: FaceDetectionResult[]) => {
    setFaceResults(results)
    setFaceAnalysisLoading(false)
  }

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

  // useEffect(() => {
  //   const load = async () => {
  //     setLoadingInventory(true)
  //     try {
  //       const inv = await get<Inventory[]>(`/inventory`)
  //       setInventory(inv.data || [])
  //       const avail = await get<{ menuItemId: string; name: string; price: number; available: number }[]>(`/stock/availability`)
  //       setAvailability(avail.data || [])
  //     } finally {
  //       setLoadingInventory(false)
  //     }
  //   }
  //   load()
  // }, [])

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
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">📹</span>
                      <h2 className="text-xl font-semibold">Customer Recognition</h2>
                    </div>
                    <Switch
                      isSelected={faceDetectionEnabled}
                      onValueChange={setFaceDetectionEnabled}
                      size="sm"
                      color="success"
                      thumbIcon={faceDetectionEnabled ? '🤖' : '📷'}
                    >
                      AI Detection
                    </Switch>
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
                    
                    {/* Face Detection Overlay */}
                    <FaceDetection
                      videoRef={videoRef}
                      onDetection={handleFaceDetection}
                      isEnabled={faceDetectionEnabled && cameraReady}
                      detectionInterval={500}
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

              {/* Face Analysis Section */}
              <FaceAnalysis
                results={faceResults}
                isLoading={faceAnalysisLoading}
                error={null}
              />
            </div>
          </div>
        </main>
      </div>
    </RequireAuth>
  )
}

export default PaymentPage


