"use client"

import { useEffect, useRef } from "react"
import Script from "next/script"

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null)
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return

    const initSketch = () => {
      if (typeof window === "undefined") return
      if (!(window as any).p5 || !(window as any).lil) return

      initialized.current = true

      const p5 = (window as any).p5
      const lil = (window as any).lil

      new p5((p: any) => {
        // Configuration parameters
        const params = {
          // Geometry
          count: 180,
          innerRadius: 100,
          innerVariance: 20,
          outerRadius: 300,
          rayLengthVariance: 50,

          // Motion
          speed: 1.0,
          noiseScale: 0.02,
          amplitude: 20,
          rotationSpeed: 0.001,

          // Style
          strokeWidth: 2,
          particleWidth: 2,
          particleHeight: 2,
          particleSpacing: 4,
          dropout: 0.0,
          fadeTip: true,

          color1: "#00f7ff",
          color2: "#ff00aa",
          backgroundColor: "#000000",
          trail: false,

          // Interaction
          mouseInteraction: true,
          mouseRadius: 150,
          mouseForce: 50,

          // Branding
          showText: true,
          text: "Graphite",
          textSize: 48,
          logoScale: 1.0,
          logoOffsetX: 0,
          logoOffsetY: 0,
          logoColor: "#ffffff",
          enableLogoTint: false,
          moveLogoMode: false,
          uploadLogo: () => document.getElementById("logo-upload")?.click(),
          resetLogoPos: () => {
            params.logoOffsetX = 0
            params.logoOffsetY = 0
          },

          // Export
          saveImage: () => p.saveCanvas("graphite-art", "png"),
          startRecording: () => startLoopRecording(),
          loopSeconds: 4,
        }

        let gui: any
        let rotationAngle = 0
        let recorder: any
        let isRecording = false
        let recordingStartFrame = 0
        let logoImage: any = null

        function startLoopRecording() {
          if (isRecording) return
          if (!(window as any).CCapture) {
            alert("CCapture not loaded - recording unavailable")
            return
          }

          recordingStartFrame = p.frameCount
          isRecording = true

          recorder = new (window as any).CCapture({
            format: "webm",
            framerate: 60,
            verbose: true,
          })
          recorder.start()
          console.log("Started recording perfect loop...")
        }

        function stopLoopRecording() {
          if (recorder) {
            recorder.stop()
            recorder.save()
          }
          isRecording = false
          console.log("Finished recording loop.")
        }

        function handleFileSelect(evt: Event) {
          const input = evt.target as HTMLInputElement
          const file = input.files?.[0]
          if (file) {
            const url = URL.createObjectURL(file)
            p.loadImage(url, (img: any) => {
              logoImage = img
              console.log("Logo loaded:", img.width, img.height)
            })
          }
        }

        p.setup = () => {
          p.createCanvas(p.windowWidth, p.windowHeight).parent(containerRef.current)

          // Setup File Input Listener
          const fileInput = document.getElementById("logo-upload")
          if (fileInput) {
            fileInput.addEventListener("change", handleFileSelect)
          }

          // Initialize GUI
          gui = new lil.GUI({ title: "Graphite Controls" })

          const folderGeo = gui.addFolder("Geometry")
          folderGeo.add(params, "count", 10, 1000, 1)
          folderGeo.add(params, "innerRadius", 0, 500)
          folderGeo.add(params, "innerVariance", 0, 100)
          folderGeo.add(params, "outerRadius", 50, 800)
          folderGeo.add(params, "rayLengthVariance", 0, 300)
          folderGeo.add(params, "noiseScale", 0.001, 1.0).name("Jaggedness")

          const folderMotion = gui.addFolder("Motion")
          folderMotion.add(params, "speed", 0, 5)
          folderMotion.add(params, "amplitude", 0, 100)
          folderMotion.add(params, "rotationSpeed", -0.05, 0.05)

          const folderStyle = gui.addFolder("Style")
          folderStyle.add(params, "particleWidth", 1, 10).name("Particle Width")
          folderStyle.add(params, "particleHeight", 1, 10).name("Particle Height")
          folderStyle.add(params, "particleSpacing", 2, 20)
          folderStyle.add(params, "dropout", 0, 1).name("Glitch/Dropout")
          folderStyle.add(params, "fadeTip").name("Fade Out Tips")
          folderStyle.addColor(params, "color1").name("Inner Color")
          folderStyle.addColor(params, "color2").name("Outer Color")
          folderStyle.addColor(params, "backgroundColor")
          folderStyle.add(params, "trail")

          const folderInteract = gui.addFolder("Interaction")
          folderInteract.add(params, "mouseInteraction")
          folderInteract.add(params, "mouseRadius", 0, 500)
          folderInteract.add(params, "mouseForce", -100, 100).name("Repel/Attract")

          const folderBrand = gui.addFolder("Branding")
          folderBrand.add(params, "showText").name("Show Text/Logo")
          folderBrand.add(params, "text")
          folderBrand.add(params, "textSize", 12, 128)
          folderBrand.add(params, "uploadLogo").name("Upload SVG/Image")
          folderBrand.add(params, "logoScale", 0.1, 5.0).name("Logo Scale")
          folderBrand.add(params, "moveLogoMode").name("Move Logo (Drag)")
          folderBrand.add(params, "resetLogoPos").name("Reset Position")
          folderBrand.add(params, "enableLogoTint").name("Tint Logo")
          folderBrand.addColor(params, "logoColor")

          const folderExport = gui.addFolder("Export")
          folderExport.add(params, "saveImage").name("Save PNG")
          folderExport.add(params, "loopSeconds", 1, 10).step(1).name("Loop Duration (s)")
          folderExport.add(params, "startRecording").name("Record Loop (WebM)")

          p.rectMode(p.CENTER)
          p.textAlign(p.CENTER, p.CENTER)
        }

        p.draw = () => {
          // Trail effect vs clear background
          if (params.trail) {
            const bg = p.color(params.backgroundColor)
            bg.setAlpha(20)
            p.background(bg)
          } else {
            p.background(params.backgroundColor)
          }

          // Calculate center
          p.translate(p.width / 2, p.height / 2)

          // Rotate entire cluster
          p.rotate(rotationAngle)
          rotationAngle += params.rotationSpeed

          // Draw Rays
          p.noStroke()

          // Time calculations for looping
          const FPS = 60
          const totalFramesLoop = params.loopSeconds * FPS

          let percent = 0

          if (isRecording) {
            const recordedFrames = p.frameCount - recordingStartFrame
            percent = (recordedFrames % totalFramesLoop) / totalFramesLoop

            if (recordedFrames >= totalFramesLoop) {
              stopLoopRecording()
              return
            }
          } else {
            percent = (p.frameCount % totalFramesLoop) / totalFramesLoop
          }

          // Pre-calculate colors
          const c1 = p.color(params.color1)
          const c2 = p.color(params.color2)

          // Mouse Interaction Calculation
          let rmx = 0,
            rmy = 0

          if (params.mouseInteraction) {
            let mx = p.mouseX - p.width / 2
            let my = p.mouseY - p.height / 2
            const rot = -rotationAngle
            rmx = mx * p.cos(rot) - my * p.sin(rot)
            rmy = mx * p.sin(rot) + my * p.cos(rot)
          }

          const angleStep = p.TWO_PI / params.count
          const noiseLoopRadius = params.speed
          const timeAngle = percent * p.TWO_PI

          for (let i = 0; i < params.count; i++) {
            const angle = i * angleStep

            // Loop Noise
            const xSpace = p.map(p.cos(angle), -1, 1, 0, params.noiseScale * 100)
            const ySpace = p.map(p.sin(angle), -1, 1, 0, params.noiseScale * 100)

            const xLoop = noiseLoopRadius * p.cos(timeAngle)
            const yLoop = noiseLoopRadius * p.sin(timeAngle)

            const n = p.noise(xSpace + xLoop, ySpace + yLoop)
            const nInner = p.noise(xSpace + xLoop + 100, ySpace + yLoop + 100)

            // Add "Spike" noise for jaggedness
            const spikeNoise = p.noise(angle * 50, percent * 10)

            // Dynamic Lengths
            let currentLen = params.outerRadius
            currentLen += p.map(n, 0, 1, -params.rayLengthVariance, params.rayLengthVariance)
            currentLen += p.map(
              spikeNoise,
              0,
              1,
              -params.rayLengthVariance * 0.5,
              params.rayLengthVariance * 0.5
            )

            currentLen += p.sin(timeAngle) * params.amplitude

            let startLen = params.innerRadius
            startLen += p.map(nInner, 0, 1, -params.innerVariance, params.innerVariance)

            if (startLen >= currentLen) startLen = currentLen - 1

            const cosA = p.cos(angle)
            const sinA = p.sin(angle)

            // Draw Particles
            let r = startLen

            while (r < currentLen) {
              // Dropout Logic (Glitch)
              if (params.dropout > 0) {
                const dropN = p.noise(r * 0.1, angle * 10, p.frameCount * 0.01)
                if (dropN < params.dropout) {
                  r += params.particleSpacing
                  continue
                }
              }

              let px = cosA * r
              let py = sinA * r

              // Physics
              if (params.mouseInteraction) {
                const dx = px - rmx
                const dy = py - rmy
                const distSq = dx * dx + dy * dy

                if (distSq < params.mouseRadius * params.mouseRadius) {
                  const d = p.sqrt(distSq)
                  const force = p.map(d, 0, params.mouseRadius, params.mouseForce, 0)
                  if (d > 0.001) {
                    px += (dx / d) * force
                    py += (dy / d) * force
                  }
                }
              }

              // Color
              const lerpVal = p.map(r, params.innerRadius, params.outerRadius, 0, 1, true)
              const col = p.lerpColor(c1, c2, lerpVal)

              // Opacity Fade Logic
              if (params.fadeTip) {
                const distFromTip = currentLen - r
                const fadeLen = 50
                let alphaVal = 255
                if (distFromTip < fadeLen) {
                  alphaVal = p.map(distFromTip, 0, fadeLen, 0, 255)
                }
                col.setAlpha(alphaVal)
              }

              p.fill(col)

              if (params.particleWidth !== params.particleHeight) {
                p.push()
                p.translate(px, py)
                p.rotate(angle)
                p.rect(0, 0, params.particleWidth, params.particleHeight)
                p.pop()
              } else {
                p.rect(px, py, params.particleWidth, params.particleHeight)
              }

              r += params.particleSpacing
            }
          }

          // Branding Text or Logo
          p.rotate(-rotationAngle)

          // Draw Guides if moving
          if (params.moveLogoMode) {
            p.stroke(100, 255, 100, 150)
            p.strokeWeight(1)
            p.line(-50, 0, 50, 0)
            p.line(0, -50, 0, 50)
            p.noStroke()
          }

          if (params.showText) {
            if (logoImage) {
              p.imageMode(p.CENTER)

              if (params.enableLogoTint) {
                p.tint(params.logoColor)
              } else {
                p.noTint()
              }

              const scale = params.logoScale
              const w = logoImage.width * scale
              const h = logoImage.height * scale

              p.image(logoImage, params.logoOffsetX, params.logoOffsetY, w, h)

              if (params.moveLogoMode) {
                p.fill(255, 0, 0)
                p.rect(params.logoOffsetX, params.logoOffsetY, 5, 5)
              }
            } else {
              p.noTint()
              p.noStroke()
              p.fill(params.color1)
              p.textSize(params.textSize)
              p.textStyle(p.BOLD)
              p.text(params.text, params.logoOffsetX, params.logoOffsetY)
            }
          }

          // Handle Recording
          if (isRecording && recorder) {
            recorder.capture(document.querySelector("canvas"))
          }
        }

        p.mouseDragged = () => {
          if (params.moveLogoMode) {
            params.logoOffsetX += p.movedX
            params.logoOffsetY += p.movedY

            const snapDist = 10
            if (p.abs(params.logoOffsetX) < snapDist) params.logoOffsetX = 0
            if (p.abs(params.logoOffsetY) < snapDist) params.logoOffsetY = 0
          }
        }

        p.windowResized = () => {
          p.resizeCanvas(p.windowWidth, p.windowHeight)
        }
      }, containerRef.current)
    }

    // Check if scripts are loaded
    const checkAndInit = () => {
      if ((window as any).p5 && (window as any).lil) {
        initSketch()
      } else {
        setTimeout(checkAndInit, 100)
      }
    }

    checkAndInit()

    return () => {
      // Cleanup GUI on unmount
      const guiElements = document.querySelectorAll(".lil-gui")
      guiElements.forEach((el) => el.remove())
    }
  }, [])

  return (
    <>
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"
        strategy="beforeInteractive"
      />
      <Script
        src="https://cdn.jsdelivr.net/npm/lil-gui@0.19/dist/lil-gui.umd.min.js"
        strategy="beforeInteractive"
      />
      <Script
        src="https://cdn.jsdelivr.net/npm/ccapture.js@1.1.0/build/CCapture.all.min.js"
        strategy="beforeInteractive"
      />
      <input type="file" id="logo-upload" accept="image/*,.svg" className="hidden" />
      <div ref={containerRef} className="fixed inset-0 w-full h-full" />
    </>
  )
}
