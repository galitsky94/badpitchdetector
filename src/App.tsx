import { useState, useEffect, useCallback } from 'react'
import html2canvas from 'html2canvas'
import './App.css'

// Pitch analysis criteria
const BAD_BUZZWORDS = [
  'revolutionary', 'disrupt', 'disrupting', 'ai-powered', 'blockchain',
  'uber for', 'netflix for', 'amazon for', 'google for', 'facebook for', 'spotify for',
  'change the world', 'innovative', 'cutting-edge', 'next-gen', 'state-of-the-art', 'world-class',
  'game-changing', 'paradigm shift', 'synergy', 'ecosystem', 'platform',
  'leverage', 'scalable', 'viral', 'exponential', 'unicorn',
  'machine learning', 'deep learning', 'big data', 'cloud-native', 'api-first',
  'omnichannel', 'growth hacking', 'move fast and break things',
  'seamless', 'frictionless', 'intuitive', 'user-centric', 'data-driven',
  'end-to-end', 'one-stop-shop', 'turnkey solution'
]

const VAGUE_PHRASES = [
  'everyone', 'everything', 'all users', 'any business', 'every industry', 'global market', 'infinite',
  'unlimited', 'forever', 'never', 'always', 'perfect solution', 'unlimited potential',
  'solve all problems', 'change everything', 'no one', 'nobody', 'massive market', 'huge opportunity',
  'super valuable', 'great product', 'amazing', 'awesome', 'incredible', 'trillion dollar market',
  'nothing', 'crappy', 'soles nothing', 'game changer', 'life changing', 'world changing',
  'never been done', 'first of its kind', 'completely new', 'anyone can use', 'works for everyone',
  'universal solution', 'fantastic', 'outstanding', 'extraordinary', 'breakthrough',
  'groundbreaking', 'transformative'
]

const IMPOSSIBLE_CLAIMS = [
  'quantum', 'consciousness', 'telepathic', 'time travel', 'immortal',
  'infinite returns', 'zero cost', 'instantaneous', 'magical',
  '100% accurate', 'guaranteed results', 'never fails', 'always works',
  'unlimited growth', 'no risk', 'risk-free', 'mind reading', 'psychic',
  'supernatural', 'mystical', 'perpetual motion', 'free energy', 'defies physics',
  'cures everything', 'solves world hunger', 'ends poverty', 'reads thoughts',
  'predicts future', 'controls time', 'zero effort', 'no work required', 'effortless success'
]

interface PitchAnalysis {
  score: number
  shakeIntensity: 'none' | 'mild' | 'medium' | 'strong' | 'violent'
  issues: string[]
}

function App() {
  const [pitch, setPitch] = useState('')
  const [analysis, setAnalysis] = useState<PitchAnalysis>({
    score: 100,
    shakeIntensity: 'none',
    issues: []
  })

  const [isCollapsed, setIsCollapsed] = useState(false)

  const [deteriorationLevel, setDeteriorationLevel] = useState(0)
  const [showCollapseMessage, setShowCollapseMessage] = useState(false)
  const [collapseTriggered, setCollapseTriggered] = useState(false)
  const [previousScore, setPreviousScore] = useState(100)
  const [sirenPlaying, setSirenPlaying] = useState(false)
  const [showFullScreenBSOD, setShowFullScreenBSOD] = useState(false)

  const analyzePitch = useCallback((text: string): PitchAnalysis => {
    let score = 100
    const issues: string[] = []
    const lowerText = text.toLowerCase()

    // Count sentences
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)

    // Buzzword penalties
    for (const buzzword of BAD_BUZZWORDS) {
      const matches = (lowerText.match(new RegExp(buzzword, 'g')) || []).length
      if (matches > 0) {
        score -= matches * 15
        issues.push(`Buzzword: "${buzzword}"`)
      }
    }

    // Vague phrase penalties
    for (const phrase of VAGUE_PHRASES) {
      if (lowerText.includes(phrase)) {
        score -= 20
        issues.push(`Vague claim: "${phrase}"`)
      }
    }

    // Impossible claim penalties
    for (const claim of IMPOSSIBLE_CLAIMS) {
      if (lowerText.includes(claim)) {
        score -= 30
        issues.push(`Impossible claim: "${claim}"`)
      }
    }

    // Length penalties
    if (text.length > 0 && text.length < 50) {
      score -= 10
      issues.push('Too short')
    }

    // No clear problem/solution (expanded detection)
    const hasProblem = /problem|issue|challenge|pain|difficulty|waste|reduce|save|improve|increase|decrease|eliminate|prevent|avoid|shortage|lack|inefficient|slow|expensive|costly|hard|struggle/.test(lowerText)
    const hasSolution = /solution|solve|fix|help|app|platform|system|tool|service|software|technology|track|predict|optimize|manage|automate|streamline/.test(lowerText)

    if (text.length > 50 && !hasProblem) {
      score -= 15
      issues.push('No clear problem stated')
    }

    if (text.length > 50 && !hasSolution) {
      score -= 15
      issues.push('No clear solution offered')
    }

    // Contradictory or nonsensical statements
    if (lowerText.includes('valuable') && (lowerText.includes('no one') || lowerText.includes('nobody'))) {
      score -= 25
      issues.push('Contradictory claim: valuable to no one')
    }

    if (lowerText.includes('like it') && (lowerText.includes('no one') || lowerText.includes('nobody'))) {
      score -= 20
      issues.push('Admits product failure')
    }

    // Generic/weak language
    if (/great|good|nice|cool/.test(lowerText) && text.length > 30) {
      score -= 15
      issues.push('Weak descriptive language')
    }

    // Missing business model
    const hasBusinessModel = /pay|cost|price|revenue|subscription|buy|sell/.test(lowerText)
    if (text.length > 50 && !hasBusinessModel) {
      score -= 10
      issues.push('No business model mentioned')
    }

    // Profanity/inappropriate language
    if (/shit|fuck|damn|crap|stupid|suck|hate/.test(lowerText)) {
      score -= 30
      issues.push('Inappropriate language in pitch')
    }

    // Admits failure or negativity
    if (/nothing|fails|broken|terrible|awful|worst|useless/.test(lowerText)) {
      score -= 25
      issues.push('Admits product failure or negativity')
    }

    // Spelling errors or poor grammar (basic detection)
    if (/soles nothing/.test(lowerText)) {
      score -= 15
      issues.push('Poor grammar or spelling')
    }

    // Completely incoherent or nonsensical
    if (text.length > 30 && !hasProblem && !hasSolution && !hasBusinessModel) {
      score -= 20
      issues.push('Completely incoherent pitch')
    }

    // Determine shake intensity (adjusted thresholds)
    let shakeIntensity: PitchAnalysis['shakeIntensity'] = 'none'
    if (score < 85) shakeIntensity = 'mild'
    if (score < 70) shakeIntensity = 'medium'
    if (score < 50) shakeIntensity = 'strong'
    if (score < 30) shakeIntensity = 'violent'

    return {
      score: Math.max(0, score),
      shakeIntensity,
      issues
    }
  }, [])

  useEffect(() => {
    const newAnalysis = analyzePitch(pitch)
    setAnalysis(newAnalysis)



    // Progressive deterioration based on score (adjusted thresholds)
    let newDeteriorationLevel = 0
    if (newAnalysis.score < 80) newDeteriorationLevel = 1
    if (newAnalysis.score < 65) newDeteriorationLevel = 2
    if (newAnalysis.score < 50) newDeteriorationLevel = 3
    if (newAnalysis.score < 35) newDeteriorationLevel = 4
    if (newAnalysis.score < 25) newDeteriorationLevel = 5
    if (newAnalysis.score < 15) newDeteriorationLevel = 6

    setDeteriorationLevel(newDeteriorationLevel)

    // Trigger continuous siren sound when in violent shake (score < 35)
    if (newAnalysis.score < 35 && !sirenPlaying) {
      setSirenPlaying(true)
      // Create continuous loud siren sound
      const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime)

      // Louder continuous volume
      gainNode.gain.setValueAtTime(0.8, audioContext.currentTime)

      oscillator.start(audioContext.currentTime)

      // Store oscillator to control it
      ;(window as any).sirenOscillator = oscillator
      ;(window as any).sirenGainNode = gainNode
      ;(window as any).sirenAudioContext = audioContext

      // Continuous oscillation
      const oscillateFreq = () => {
        if ((window as any).sirenOscillator && newAnalysis.score < 35) {
          oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.3)
          setTimeout(() => {
            if ((window as any).sirenOscillator) {
              oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.3)
              setTimeout(oscillateFreq, 600)
            }
          }, 300)
        }
      }
      oscillateFreq()
    } else if (newAnalysis.score >= 35 && sirenPlaying) {
      // Stop siren when score improves
      setSirenPlaying(false)
      if ((window as any).sirenOscillator) {
        (window as any).sirenOscillator.stop()
        ;(window as any).sirenAudioContext.close()
        delete (window as any).sirenOscillator
        delete (window as any).sirenGainNode
        delete (window as any).sirenAudioContext
      }
    }

    // Handle complete collapse when score DROPS below 15 (only on threshold crossing)
    if (newAnalysis.score < 15 && previousScore >= 15 && !collapseTriggered && pitch.length > 0) {
      // Mark collapse as triggered to prevent repeats
      setCollapseTriggered(true)

      // Show the explosive collapse message immediately
      setShowCollapseMessage(true)

      // After explosive message, show BSOD immediately (no collapse animation)
      setTimeout(() => {
        setShowCollapseMessage(false)
        setShowFullScreenBSOD(true)

        // Hide BSOD and reset after 5 seconds
        setTimeout(() => {
          setShowFullScreenBSOD(false)
          setCollapseTriggered(false) // Reset for future collapses
          // Auto-reset the pitch after BSOD sequence
          setPitch('')
          setAnalysis({ score: 100, shakeIntensity: 'none', issues: [] })
          setDeteriorationLevel(0)
          setPreviousScore(100)
        }, 5000)
      }, 3000)
    }

    // Update previous score for next comparison
    setPreviousScore(newAnalysis.score)
  }, [pitch, analyzePitch, collapseTriggered, previousScore, sirenPlaying])

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value

    // Only allow adding text, no deletion
    if (newText.length >= pitch.length) {
      // Enforce 250 character limit
      if (newText.length <= 250) {
        setPitch(newText)
      }
    }
  }

  const getShakeClass = () => {
    if (isCollapsed) return 'collapse'

    const classes = []

    // Add shake effect
    switch (analysis.shakeIntensity) {
      case 'mild': classes.push('shake-mild'); break
      case 'medium': classes.push('shake-medium'); break
      case 'strong': classes.push('shake-strong'); break
      case 'violent': classes.push('shake-violent'); break
    }

    // Add deterioration effect
    if (deteriorationLevel > 0) {
      classes.push(`deterioration-${deteriorationLevel}`)
    }

    return classes.join(' ')
  }

  const takeScreenshot = async () => {
    try {
      const element = document.getElementById('game-container')
      if (!element) return

      const canvas = await html2canvas(element, {
        backgroundColor: '#e0f7fa', // Match the cyan background
        scale: 2, // Higher quality
        useCORS: true,
        allowTaint: true
      })

      // Create download link
      const link = document.createElement('a')
      link.download = `bad-pitch-score-${analysis.score}.png`
      link.href = canvas.toDataURL()

      // Trigger download
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Screenshot failed:', error)

      // Fallback: copy current results to clipboard as text
      const shareText = `My startup pitch scored ${analysis.score}/100 on the Bad Pitch Detector! 🔥\n\nPitch: "${pitch}"\n\nPlay at: ${window.location.href}`

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
        alert('Screenshot failed, but pitch results copied to clipboard!')
      } else {
        alert('Screenshot not supported in this browser')
      }
    }
  }



  return (
    <div className="min-h-screen bg-cyan-100 p-8" style={{backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.1) 10px, rgba(255,255,255,0.1) 20px)'}}>
      {/* Floating unicorns */}
      <div className="floating-unicorn floating-unicorn-1">🦄</div>
      <div className="floating-unicorn floating-unicorn-2">🦄</div>
      <div className="floating-unicorn floating-unicorn-3">🦄</div>
      <div className="floating-unicorn floating-unicorn-4">🦄</div>
      <div className="floating-unicorn floating-unicorn-5">🦄</div>

      <div id="game-container" className="max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Bad Pitch Detector
          </h1>
          <p className="text-lg text-gray-600">
            Can you pitch without breaking the screen?
          </p>
        </header>

        <div className="bg-gray-100 border-4 border-gray-800 p-6 mb-6" style={{boxShadow: '8px 8px 0px #000'}}>

          <div className={`relative transition-all duration-100 ${getShakeClass()}`}>
            <textarea
              value={pitch}
              onChange={handleTextChange}
              placeholder="Pitch your startup in 250 characters or less. Weak pitches may cause subtle screen tremors 👉👈"
              className="w-full h-40 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-lg"
              maxLength={250}
              disabled={isCollapsed}
            />
            {showCollapseMessage && (
              <div className="absolute inset-0 flex items-center justify-center bg-red-600 bg-opacity-40 rounded-lg backdrop-blur-sm">
                <div className="text-red-800 font-black text-2xl text-center drop-shadow-lg">
                  🔥💥 TOTAL SYSTEM FAILURE! 💥🔥<br />
                  <span className="text-lg font-bold">PITCH BEYOND SALVATION...</span><br />
                  <span className="text-sm font-semibold">
Preparing for total meltdown...
                  </span>
                </div>
              </div>
            )}

          </div>

          <div className="flex justify-between items-center mt-4">
            <div className="flex items-center space-x-2">
              <a
                href="https://go.same.new/home"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1 text-xs text-gray-500 hover:text-gray-700 transition-colors duration-200"
              >
                <span>powered by</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 400 400"
                  className="fill-current"
                >
                  <g transform="translate(0,400) scale(0.1,-0.1)">
                    <path d="M2602 3088 c-45 -25 -88 -64 -171 -156 -111 -122 -132 -162 -95 -176
9 -3 172 -6 363 -6 336 0 349 1 374 20 33 26 47 75 47 165 0 90 -14 139 -47
165 -24 19 -39 20 -218 20 l-193 0 -60 -32z"/>
                    <path d="M940 2737 c-14 -7 -33 -28 -43 -47 -16 -32 -17 -73 -15 -515 3 -444
4 -482 21 -507 10 -14 26 -30 35 -34 26 -11 994 -4 1015 8 32 17 47 71 47 174
0 108 -15 154 -56 173 -17 7 -135 11 -378 11 l-353 0 -7 31 c-12 62 -7 249 8
278 30 57 22 56 390 61 423 6 387 -6 551 186 63 74 115 141 115 148 0 7 -6 18
-12 23 -21 16 -1287 26 -1318 10z"/>
                    <path d="M2365 2370 c-176 -3 -321 -7 -323 -8 -1 -1 -11 -17 -22 -34 -16 -27
-20 -51 -20 -136 0 -116 14 -162 56 -181 17 -7 134 -11 374 -11 235 0 351 -3
355 -11 11 -17 18 -201 11 -253 -4 -26 -18 -58 -31 -74 l-23 -27 -349 -5 -348
-5 -48 -28 c-56 -33 -260 -266 -265 -303 -2 -18 2 -24 20 -28 48 -10 1286 -13
1304 -3 11 5 27 19 36 31 16 19 18 62 18 521 0 459 -2 502 -18 521 -39 49 2
47 -727 34z"/>
                    <path d="M931 1234 c-36 -26 -51 -74 -51 -169 0 -95 15 -143 51 -169 20 -13
54 -16 214 -16 248 0 246 0 413 178 123 133 140 162 103 182 -13 6 -146 10
-363 10 -301 0 -346 -2 -367 -16z"/>
                  </g>
                </svg>
                <span className="font-semibold">same</span>
              </a>
            </div>
            <div className="text-sm text-gray-500">
              {pitch.length}/250 characters
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto">
          <div className={`bg-gray-100 border-4 border-gray-800 p-6 transition-all duration-100 ${getShakeClass()}`} style={{boxShadow: '8px 8px 0px #000'}}>
            <h3 className="text-xl font-bold text-gray-800 mb-4 text-center font-mono">PITCH QUALITY SCORE</h3>
            <div className="mb-6">
              <div className="bg-gray-300 border-2 border-gray-600 h-8 relative">
                <div
                  className={`h-full transition-all duration-300 ${
                    analysis.score >= 70 ? 'bg-green-400' :
                    analysis.score >= 40 ? 'bg-yellow-400' : 'bg-red-400'
                  }`}
                  style={{ width: `${analysis.score}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-gray-800 font-mono">
                    {Math.round(analysis.score)}/100
                  </span>
                </div>
              </div>
            </div>


          </div>
        </div>
      </div>

      {/* Full-screen Blue Screen of Death */}
      {showFullScreenBSOD && (
        <div className="fixed inset-0 bg-blue-800 flex items-center justify-center z-50">
          <div className="text-white font-mono text-lg text-center p-8 leading-relaxed max-w-4xl">
            <div className="text-left text-base">
              A fatal exception has occurred at pitch:analyze()<br />
              <br />
              STARTUP_PITCH_EXCEPTION: 0x00BULLSHIT<br />
              <br />
              Your pitch has encountered a fatal error and needs to shut down.<br />
              We apologize for the inconvenience.<br />
              <br />
              Error caused by: Excessive buzzwords, vague claims, and impossible<br />
              promises detected in memory allocation.<br />
              <br />
              PITCH_QUALITY_SCORE: UNDEFINED<br />
              BUZZWORD_OVERFLOW: TRUE<br />
              REALITY_CHECK: FAILED<br />
              VENTURE_CAPITAL_INTEREST: NULL<br />
              <br />
              The system will automatically restart your entrepreneurial<br />
              delusions shortly...
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
