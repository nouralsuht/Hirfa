import { useState } from 'react'
import './YarnBall.css'

// The strands wrapped around the ball. Each one is an ellipse turned by "angle".
const strands = [
  { angle: 0, height: 34, color: '#8a3721' },
  { angle: 0, height: 78, color: '#d79277' },
  { angle: 0, height: 112, color: '#8a3721' },
  { angle: 38, height: 26, color: '#d79277' },
  { angle: 38, height: 66, color: '#8a3721' },
  { angle: 38, height: 104, color: '#d79277' },
  { angle: 76, height: 40, color: '#8a3721' },
  { angle: 76, height: 88, color: '#d79277' },
  { angle: 112, height: 30, color: '#d79277' },
  { angle: 112, height: 72, color: '#8a3721' },
  { angle: 148, height: 48, color: '#8a3721' },
  { angle: 148, height: 96, color: '#d79277' },
]

function YarnBall() {
  // Changing the key makes React draw the SVG again, so the animation restarts.
  const [round, setRound] = useState(0)

  return (
    <svg
      key={round}
      className="yarn"
      viewBox="0 0 640 480"
      role="img"
      aria-label="A ball of yarn with a strand being pulled out of it"
      onClick={() => setRound(round + 1)}
    >
      <defs>
        <clipPath id="yarn-clip">
          <circle cx="440" cy="190" r="130" />
        </clipPath>
      </defs>

      <ellipse className="yarn-shadow" cx="440" cy="338" rx="112" ry="13" />

      {/* the strand that gets pulled out */}
      <path
        className="yarn-thread"
        pathLength="1"
        d="M372 262 C 322 332, 215 346, 205 290 C 197 245, 268 242, 266 296 C 263 368, 150 392, 100 356 C 62 328, 34 380, 22 446"
      />

      <g className="yarn-ball">
        <circle cx="440" cy="190" r="130" fill="#b5533a" />
        <g clipPath="url(#yarn-clip)">
          <g className="yarn-winding">
            {strands.map((strand, index) => (
              <ellipse
                key={index}
                cx="440"
                cy="190"
                rx="134"
                ry={strand.height}
                stroke={strand.color}
                transform={`rotate(${strand.angle} 440 190)`}
              />
            ))}
          </g>
        </g>
      </g>
    </svg>
  )
}

export default YarnBall
