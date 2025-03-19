"use client"
import { useScroll, useTransform, motion } from "motion/react"
import React, { useState, useEffect } from "react"
import { GoogleGeminiEffect } from "../components/ui/google-gemini-effect"
import { FeaturesSectionDemo } from "@/components/ui/FeatureSection"

export function LandingPage() {
  const ref = React.useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  })

  const [showFeatures, setShowFeatures] = useState(false)

  // Detect scroll progress and show the Feature Section
  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (value) => {
      if (value > 0.5) {
        setShowFeatures(true)
      }
    })

    return () => unsubscribe() // Cleanup on unmount
  }, [scrollYProgress])

  const pathLengthFirst = useTransform(scrollYProgress, [0, 0.8], [0.2, 1.2])
  const pathLengthSecond = useTransform(scrollYProgress, [0, 0.8], [0.15, 1.2])
  const pathLengthThird = useTransform(scrollYProgress, [0, 0.8], [0.1, 1.2])
  const pathLengthFourth = useTransform(scrollYProgress, [0, 0.8], [0.05, 1.2])
  const pathLengthFifth = useTransform(scrollYProgress, [0, 0.8], [0, 1.2])

  return (
    <div className="flex flex-col w-full">
      {/* Gemini Effect Section */}
      <div
        className="h-[200vh] bg-black w-full dark:border dark:border-white/[0.1] rounded-md relative pt-40 overflow-clip"
        ref={ref}
      >
        <GoogleGeminiEffect
          pathLengths={[pathLengthFirst, pathLengthSecond, pathLengthThird, pathLengthFourth, pathLengthFifth]}
        />
      </div>

      {/* Features Section - Appears after Gemini effect */}
      <div className="w-full bg-black">
        {showFeatures && <FeaturesSectionDemo />}
      </div>

      {/* Footer Section */}
      <footer className="w-full bg-gray-900 text-white py-8">
        <div className="container mx-auto text-center">
          <p className="text-lg font-semibold">Campus Event Management</p>
          <div className="flex justify-center space-x-6 mt-4">
            <a href="#" className="text-gray-400 hover:text-white transition">Home</a>
            <a href="#" className="text-gray-400 hover:text-white transition">About</a>
            <a href="#" className="text-gray-400 hover:text-white transition">Events</a>
            <a href="#" className="text-gray-400 hover:text-white transition">Contact</a>
          </div>
          <p className="mt-4 text-sm text-gray-500">© 2025 Campus Event Management. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
