// Export all components
export { default as FaceDetection } from './FaceDetection'
export { default as FaceAnalysis } from './FaceAnalysis'

// Export types
export type {
  FaceDetectionResult,
  FaceAnalysisProps,
  FaceDetectionProps,
  DeepFaceConfig
} from './types'

// Export utilities
export {
  initializeFaceAPI,
  detectFaces,
  drawDetections,
  DEFAULT_CONFIG
} from './utils'
