'use client'

/**
 * Tooltip Component
 *
 * Educational tooltips for Web3 terminology.
 * Key pattern: Help users understand blockchain concepts without leaving the interface.
 */

import { useState, useRef, useEffect, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TooltipProps {
  content: ReactNode
  children: ReactNode
  side?: 'top' | 'bottom' | 'left' | 'right'
  align?: 'start' | 'center' | 'end'
  delay?: number
  className?: string
}

export function Tooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  delay = 200,
  className,
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const calculatePosition = () => {
    if (!triggerRef.current || !tooltipRef.current) return

    const triggerRect = triggerRef.current.getBoundingClientRect()
    const tooltipRect = tooltipRef.current.getBoundingClientRect()
    const gap = 8

    let top = 0
    let left = 0

    // Calculate vertical position
    switch (side) {
      case 'top':
        top = triggerRect.top - tooltipRect.height - gap
        break
      case 'bottom':
        top = triggerRect.bottom + gap
        break
      case 'left':
        top = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2
        break
      case 'right':
        top = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2
        break
    }

    // Calculate horizontal position
    switch (side) {
      case 'top':
      case 'bottom':
        switch (align) {
          case 'start':
            left = triggerRect.left
            break
          case 'center':
            left = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2
            break
          case 'end':
            left = triggerRect.right - tooltipRect.width
            break
        }
        break
      case 'left':
        left = triggerRect.left - tooltipRect.width - gap
        break
      case 'right':
        left = triggerRect.right + gap
        break
    }

    // Keep tooltip within viewport
    const padding = 8
    left = Math.max(padding, Math.min(left, window.innerWidth - tooltipRect.width - padding))
    top = Math.max(padding, Math.min(top, window.innerHeight - tooltipRect.height - padding))

    setPosition({ top, left })
  }

  const handleMouseEnter = () => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true)
    }, delay)
  }

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setIsVisible(false)
  }

  useEffect(() => {
    if (isVisible) {
      calculatePosition()
    }
  }, [isVisible])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="inline-flex"
      >
        {children}
      </div>

      {isVisible && (
        <div
          ref={tooltipRef}
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
          }}
          className={cn(
            'z-[70] px-3 py-2 text-sm',
            'bg-[#1a1a24] border border-white/10 rounded-lg',
            'shadow-xl backdrop-blur-sm',
            'animate-in fade-in zoom-in-95 duration-150',
            'max-w-xs',
            className
          )}
        >
          {content}
        </div>
      )}
    </>
  )
}

/**
 * Help Icon with Tooltip
 * Common pattern for explaining Web3 terms inline
 */
interface HelpTooltipProps {
  content: ReactNode
  className?: string
}

export function HelpTooltip({ content, className }: HelpTooltipProps) {
  return (
    <Tooltip content={content}>
      <button
        type="button"
        className={cn(
          'inline-flex items-center justify-center',
          'w-4 h-4 rounded-full',
          'bg-white/10 hover:bg-white/20',
          'text-gray-400 hover:text-gray-300',
          'transition-colors cursor-help',
          className
        )}
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>
    </Tooltip>
  )
}

/**
 * Pre-defined Web3 terminology tooltips
 */
export const Web3Terms = {
  gas: (
    <div className="space-y-1">
      <p className="font-medium text-white">Gas Fee</p>
      <p className="text-gray-400">
        A small fee paid to process your transaction on the blockchain.
        SUI has very low gas fees compared to other networks.
      </p>
    </div>
  ),
  wallet: (
    <div className="space-y-1">
      <p className="font-medium text-white">Wallet</p>
      <p className="text-gray-400">
        Your digital wallet stores your NFTs and tokens.
        Think of it like a secure digital backpack for your assets.
      </p>
    </div>
  ),
  mint: (
    <div className="space-y-1">
      <p className="font-medium text-white">Mint</p>
      <p className="text-gray-400">
        Creating a new NFT on the blockchain. Once minted,
        your Guardian exists permanently with unique DNA.
      </p>
    </div>
  ),
  dna: (
    <div className="space-y-1">
      <p className="font-medium text-white">DNA</p>
      <p className="text-gray-400">
        64 bytes of on-chain data that define your Guardian&apos;s unique traits.
        Generated using secure randomness when you mint.
      </p>
    </div>
  ),
  kawsay: (
    <div className="space-y-1">
      <p className="font-medium text-white">$KAWSAY Token</p>
      <p className="text-gray-400">
        The life force token of Pachamama Protocol. Your Guardian generates
        KAWSAY over time, used for breeding and evolution.
      </p>
    </div>
  ),
  lineage: (
    <div className="space-y-1">
      <p className="font-medium text-white">Lineage</p>
      <p className="text-gray-400">
        Your Guardian&apos;s ancestral family. There are 5 sacred lineages:
        ALTUS (Sky), UMBRA (Shadow), IGNIS (Fire), LOTUS (Heart), AMARU (Serpent).
      </p>
    </div>
  ),
  tinkuy: (
    <div className="space-y-1">
      <p className="font-medium text-white">Tinkuy (Breeding)</p>
      <p className="text-gray-400">
        The sacred union of two Guardians to create offspring.
        Requires $KAWSAY and has a gestation period.
      </p>
    </div>
  ),
}

export default Tooltip
