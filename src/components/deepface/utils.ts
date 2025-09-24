import * as faceapi from 'face-api.js'
import { FaceDetectionResult, DeepFaceConfig } from './types'

export const DEFAULT_CONFIG: DeepFaceConfig = {
  minConfidence: 0.5,
  maxFaces: 5,
  detectInterval: 500, // ms
  models: {
    detection: true,
    age: true,
    gender: true,
    emotion: true,
  }
}

let isInitialized = false
let initializationPromise: Promise<void> | null = null

export const initializeFaceAPI = async (): Promise<void> => {
  if (isInitialized) return
  if (initializationPromise) return initializationPromise

  initializationPromise = (async () => {
    try {
      const MODEL_URL = '/models'
      
      // Load all required models
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      ])
      
      isInitialized = true
      console.log('Face-API models loaded successfully')
    } catch (error) {
      console.error('Failed to load Face-API models:', error)
      throw error
    }
  })()

  return initializationPromise
}

export const detectFaces = async (
  video: HTMLVideoElement,
  config: DeepFaceConfig = DEFAULT_CONFIG
): Promise<FaceDetectionResult[]> => {
  if (!isInitialized) {
    throw new Error('Face-API not initialized. Call initializeFaceAPI() first.')
  }

  try {
    // Create options for face detection
    const detectionOptions = new faceapi.TinyFaceDetectorOptions({
      inputSize: 416,
      scoreThreshold: config.minConfidence
    })

    // Detect faces with all required data
    const detections = await faceapi
      .detectAllFaces(video, detectionOptions)
      .withFaceLandmarks()
      .withAgeAndGender()
      .withFaceExpressions()

    // Convert to our custom format
    const results: FaceDetectionResult[] = detections
      .slice(0, config.maxFaces)
      .map((detection) => {
        const { x, y, width, height } = detection.detection.box
        const emotions = detection.expressions
        
        // Find dominant emotion
        const emotionEntries = Object.entries(emotions) as [string, number][]
        const dominantEmotion = emotionEntries.reduce((prev, current) => 
          current[1] > prev[1] ? current : prev
        )[0]

        return {
          detection: {
            x: Math.round(x),
            y: Math.round(y),
            width: Math.round(width),
            height: Math.round(height),
            score: Math.round(detection.detection.score * 100) / 100
          },
          age: Math.round(detection.age),
          gender: detection.gender === 'male' ? 'male' : 'female',
          genderProbability: Math.round(detection.genderProbability * 100) / 100,
          emotion: {
            angry: Math.round(emotions.angry * 100) / 100,
            disgusted: Math.round(emotions.disgusted * 100) / 100,
            fearful: Math.round(emotions.fearful * 100) / 100,
            happy: Math.round(emotions.happy * 100) / 100,
            neutral: Math.round(emotions.neutral * 100) / 100,
            sad: Math.round(emotions.sad * 100) / 100,
            surprised: Math.round(emotions.surprised * 100) / 100,
          },
          dominantEmotion
        }
      })

    return results
  } catch (error) {
    console.error('Face detection error:', error)
    throw error
  }
}

export const drawDetections = (
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  results: FaceDetectionResult[]
): void => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Set canvas size to match video
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight

  // Clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // Draw each detection
  results.forEach((result, index) => {
    const { x, y, width, height } = result.detection

    // Draw bounding box
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, width, height)

    // Draw labels
    ctx.fillStyle = '#00ff00'
    ctx.font = '14px Arial'
    const labels = [
      `Age: ${result.age}`,
      `Gender: ${result.gender} (${(result.genderProbability * 100).toFixed(0)}%)`,
      `Emotion: ${result.dominantEmotion}`
    ]

    labels.forEach((label, labelIndex) => {
      ctx.fillText(label, x, y - 10 - (labels.length - labelIndex - 1) * 16)
    })
  })
}
