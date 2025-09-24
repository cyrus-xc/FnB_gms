import React, { useEffect, useRef, useState, useCallback } from 'react'
import { FaceDetectionProps, FaceDetectionResult, DeepFaceConfig } from './types'
import { initializeFaceAPI, detectFaces, drawDetections, DEFAULT_CONFIG } from './utils'

const FaceDetection: React.FC<FaceDetectionProps> = ({
  videoRef,
  onDetection,
  isEnabled,
  detectionInterval = 500
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const config: DeepFaceConfig = {
    ...DEFAULT_CONFIG,
    detectInterval: detectionInterval
  }

  // Initialize face-api models
  useEffect(() => {
    const initModels = async () => {
      setIsLoading(true)
      setError(null)
      
      try {
        await initializeFaceAPI()
        setIsInitialized(true)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize face detection'
        setError(errorMessage)
        console.error('Face detection initialization error:', err)
      } finally {
        setIsLoading(false)
      }
    }

    initModels()
  }, [])

  // Face detection loop
  const runDetection = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isInitialized || !isEnabled) {
      return
    }

    try {
      const video = videoRef.current
      const canvas = canvasRef.current

      // Ensure video is ready
      if (video.readyState !== video.HAVE_ENOUGH_DATA) {
        return
      }

      // Detect faces
      const results = await detectFaces(video, config)
      
      // Draw detections on canvas
      drawDetections(canvas, video, results)
      
      // Send results to parent component
      onDetection(results)
    } catch (err) {
      console.error('Detection error:', err)
      setError(err instanceof Error ? err.message : 'Detection failed')
    }
  }, [videoRef, isInitialized, isEnabled, config, onDetection])

  // Start/stop detection interval
  useEffect(() => {
    if (isEnabled && isInitialized && !error) {
      intervalRef.current = setInterval(runDetection, config.detectInterval)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isEnabled, isInitialized, error, runDetection, config.detectInterval])

  // Update canvas size when video dimensions change
  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) return

    const updateCanvasSize = () => {
      const rect = video.getBoundingClientRect()
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
    }

    // Update initially and on resize
    updateCanvasSize()
    const resizeObserver = new ResizeObserver(updateCanvasSize)
    resizeObserver.observe(video)

    return () => {
      resizeObserver.disconnect()
    }
  }, [videoRef])

  if (!isEnabled) {
    return null
  }

  return (
    <div className="absolute inset-0 pointer-events-none">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          zIndex: 10,
          pointerEvents: 'none'
        }}
      />
      
      {/* Status indicators */}
      {isLoading && (
        <div className="absolute top-2 left-2 bg-black/50 text-white px-2 py-1 rounded text-xs">
          🤖 Loading AI models...
        </div>
      )}
      
      {error && (
        <div className="absolute top-2 left-2 bg-red-500/80 text-white px-2 py-1 rounded text-xs max-w-xs">
          ❌ {error}
        </div>
      )}
      
      {isInitialized && !error && (
        <div className="absolute top-2 right-2 bg-green-500/80 text-white px-2 py-1 rounded text-xs">
          🟢 AI Active
        </div>
      )}
    </div>
  )
}

export default FaceDetection
