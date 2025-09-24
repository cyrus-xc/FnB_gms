export interface FaceDetectionResult {
  detection: {
    x: number
    y: number
    width: number
    height: number
    score: number
  }
  age: number
  gender: 'male' | 'female'
  genderProbability: number
  emotion: {
    angry: number
    disgusted: number
    fearful: number
    happy: number
    neutral: number
    sad: number
    surprised: number
  }
  dominantEmotion: string
}

export interface FaceAnalysisProps {
  results: FaceDetectionResult[]
  isLoading: boolean
  error?: string | null
}

export interface FaceDetectionProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  onDetection: (results: FaceDetectionResult[]) => void
  isEnabled: boolean
  detectionInterval?: number
}

export interface DeepFaceConfig {
  minConfidence: number
  maxFaces: number
  detectInterval: number
  models: {
    detection: boolean
    age: boolean
    gender: boolean
    emotion: boolean
  }
}
