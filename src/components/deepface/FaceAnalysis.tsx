import React from 'react'
import { Card, CardBody, CardHeader, Progress, Chip, Spinner } from '@heroui/react'
import { FaceAnalysisProps, FaceDetectionResult } from './types'

const FaceAnalysis: React.FC<FaceAnalysisProps> = ({ results, isLoading, error }) => {
  const getEmotionIcon = (emotion: string): string => {
    const icons: Record<string, string> = {
      happy: '😊',
      sad: '😢',
      angry: '😠',
      surprised: '😲',
      fearful: '😨',
      disgusted: '🤢',
      neutral: '😐'
    }
    return icons[emotion] || '🙂'
  }

  const getGenderIcon = (gender: 'male' | 'female'): string => {
    return gender === 'male' ? '👨' : '👩'
  }

  const getAgeGroup = (age: number): string => {
    if (age < 18) return 'Youth'
    if (age < 30) return 'Young Adult'
    if (age < 50) return 'Adult'
    if (age < 65) return 'Middle-aged'
    return 'Senior'
  }

  const getEmotionColor = (emotion: string): 'success' | 'warning' | 'danger' | 'primary' | 'secondary' => {
    const colors: Record<string, 'success' | 'warning' | 'danger' | 'primary' | 'secondary'> = {
      happy: 'success',
      neutral: 'primary',
      sad: 'warning',
      angry: 'danger',
      surprised: 'secondary',
      fearful: 'warning',
      disgusted: 'danger'
    }
    return colors[emotion] || 'primary'
  }

  if (error) {
    return (
      <Card className="hover:shadow-lg transition-all duration-200">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <h2 className="text-xl font-semibold">Face Analysis</h2>
          </div>
        </CardHeader>
        <CardBody>
          <div className="text-center py-8">
            <div className="text-4xl mb-2">⚠️</div>
            <p className="text-danger-600 font-medium">Analysis Error</p>
            <p className="text-sm text-danger-500 mt-1">{error}</p>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <Card className="hover:shadow-lg transition-all duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">🤖</span>
          <h2 className="text-xl font-semibold">Face Analysis</h2>
          {results.length > 0 && (
            <Chip size="sm" color="success" variant="flat">
              {results.length} face{results.length > 1 ? 's' : ''} detected
            </Chip>
          )}
        </div>
      </CardHeader>
      <CardBody>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner size="lg" label="Analyzing faces..." />
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-2">👤</div>
            <h3 className="text-lg font-semibold mb-2">No faces detected</h3>
            <p className="text-foreground-600">Position yourself in front of the camera</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {results.map((result, index) => (
              <div 
                key={index}
                className="p-4 border border-default-200 rounded-lg bg-default-50 dark:bg-default-100"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg">
                    Person {index + 1}
                  </h3>
                  <Chip 
                    size="sm" 
                    color={getEmotionColor(result.dominantEmotion)}
                    variant="flat"
                  >
                    {getEmotionIcon(result.dominantEmotion)} {result.dominantEmotion}
                  </Chip>
                </div>

                {/* Demographics */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center p-3 bg-white dark:bg-default-200 rounded-lg">
                    <div className="text-2xl mb-1">{getGenderIcon(result.gender)}</div>
                    <div className="text-sm text-foreground-600">Gender</div>
                    <div className="font-semibold capitalize">{result.gender}</div>
                    <div className="text-xs text-foreground-500">
                      {(result.genderProbability * 100).toFixed(0)}% confidence
                    </div>
                  </div>
                  
                  <div className="text-center p-3 bg-white dark:bg-default-200 rounded-lg">
                    <div className="text-2xl mb-1">🎂</div>
                    <div className="text-sm text-foreground-600">Age</div>
                    <div className="font-semibold">{result.age} years</div>
                    <div className="text-xs text-foreground-500">{getAgeGroup(result.age)}</div>
                  </div>
                </div>

                {/* Emotions */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-foreground-700">Emotion Analysis</h4>
                  {Object.entries(result.emotion)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3)
                    .map(([emotion, value]) => (
                      <div key={emotion} className="flex items-center gap-3">
                        <span className="text-sm w-16 capitalize">{emotion}</span>
                        <Progress 
                          value={value * 100} 
                          size="sm" 
                          color={getEmotionColor(emotion)}
                          className="flex-1"
                        />
                        <span className="text-xs text-foreground-500 w-10 text-right">
                          {(value * 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                </div>

                {/* Detection Info */}
                <div className="mt-3 pt-3 border-t border-default-300">
                  <div className="flex justify-between items-center text-xs text-foreground-500">
                    <span>Detection Score: {(result.detection.score * 100).toFixed(0)}%</span>
                    <span>
                      {result.detection.width}x{result.detection.height}px
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default FaceAnalysis
