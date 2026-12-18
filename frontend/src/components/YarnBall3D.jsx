import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './YarnBall3D.css'

const yarnColors = [0xb5533a, 0x8a3721, 0xd79277, 0xa8472d, 0xc4674c]

// How many seconds the strand takes to come out of the ball.
const PULL_TIME = 3.2

function YarnBall3D() {
  const boxRef = useRef(null)

  useEffect(() => {
    const box = boxRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // 1. scene, camera and renderer
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 4 / 3, 0.1, 50)
    camera.position.set(-0.4, 2.3, 7.6)
    camera.lookAt(-0.5, -0.1, 0.4)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    box.appendChild(renderer.domElement)

    // 2. lights
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8a5a48, 1.6))
    const sun = new THREE.DirectionalLight(0xffffff, 2.2)
    sun.position.set(-3, 5, 4)
    scene.add(sun)

    // 3. the ball: one sphere with many rings of yarn wrapped around it
    const ball = new THREE.Group()
    ball.position.set(1.15, 0.38, 0)
    scene.add(ball)

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.97, 48, 32),
      new THREE.MeshStandardMaterial({ color: 0x9a442d, roughness: 1 }),
    )
    ball.add(core)

    for (let i = 0; i < 90; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.97 + (i % 5) * 0.008, 0.034, 8, 72),
        new THREE.MeshStandardMaterial({ color: yarnColors[i % yarnColors.length], roughness: 1 }),
      )
      // turn every ring a different way so they cross each other
      ring.rotation.set(i * 2.4, i * 1.13, i * 0.71)
      ball.add(ring)
    }

    // 4. the strand that gets pulled out and lies on the floor
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.85, 0.0, 0.5),
      new THREE.Vector3(0.5, -0.4, 0.85),
      new THREE.Vector3(0.05, -0.57, 1.0),
      new THREE.Vector3(-0.6, -0.57, 1.35),
      new THREE.Vector3(-1.15, -0.57, 0.95),
      new THREE.Vector3(-0.95, -0.57, 0.35),
      new THREE.Vector3(-0.45, -0.57, 0.6),
      new THREE.Vector3(-0.7, -0.57, 1.5),
      new THREE.Vector3(-1.5, -0.57, 1.9),
      new THREE.Vector3(-2.2, -0.57, 1.5),
      new THREE.Vector3(-2.8, -0.57, 1.9),
    ])
    const pathSteps = 300
    const sides = 10
    const thread = new THREE.Mesh(
      new THREE.TubeGeometry(path, pathSteps, 0.04, sides),
      new THREE.MeshStandardMaterial({ color: 0xb5533a, roughness: 1 }),
    )
    scene.add(thread)

    // 5. a soft shadow under the ball
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 48),
      new THREE.MeshBasicMaterial({ color: 0x571b14, transparent: true, opacity: 0.13 }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(1.15, -0.61, 0)
    scene.add(shadow)

    // 6. keep the canvas the same size as its box
    function resize() {
      renderer.setSize(box.clientWidth, box.clientHeight)
      camera.aspect = box.clientWidth / box.clientHeight
      camera.updateProjectionMatrix()
    }

    // 7. draw one frame. "seconds" is the time since the animation started.
    function draw(seconds) {
      // progress goes from 0 to 1 and slows down near the end
      let progress = Math.min(Math.max((seconds - 0.4) / PULL_TIME, 0), 1)
      progress = 1 - Math.pow(1 - progress, 3)

      // show only the part of the strand that is already pulled out
      thread.geometry.setDrawRange(0, Math.floor(progress * pathSteps) * sides * 6)

      // the ball rolls while it unwinds, then keeps turning slowly
      const slowSpin = Math.max(seconds - 0.4 - PULL_TIME, 0) * 0.12
      ball.rotation.z = progress * 5.5 + slowSpin
      ball.rotation.y = progress * 1.2 + slowSpin * 0.5

      // a small tug towards the strand
      ball.position.x = 1.15 - Math.sin(progress * Math.PI) * 0.12

      renderer.render(scene, camera)
    }

    let startTime = performance.now()
    let frame = 0

    function loop() {
      draw((performance.now() - startTime) / 1000)
      frame = requestAnimationFrame(loop)
    }

    function replay() {
      startTime = performance.now()
    }

    function showFinished() {
      draw(100)
    }

    resize()
    window.addEventListener('resize', resize)

    if (reduceMotion) {
      // no animation: show the finished picture
      draw(100)
      window.addEventListener('resize', showFinished)
    } else {
      box.addEventListener('click', replay)
      loop()
    }

    // clean up when the component is removed
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('resize', showFinished)
      box.removeEventListener('click', replay)
      renderer.dispose()
      box.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={boxRef}
      className="yarn3d"
      role="img"
      aria-label="A 3D ball of yarn with a strand being pulled out of it"
    />
  )
}

export default YarnBall3D
