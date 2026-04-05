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
      // Use requestAnimationFrame to ensure DOM is ready
      const rafId = requestAnimationFrame(() => {
        calculatePosition()
      })
      return () => cancelAnimationFrame(rafId)
    }
  }, [isVisible, side, align])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="inline-flex"
      >
        {children}
      </span>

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

  // Evolution & Growth
  evolution: (
    <div className="space-y-1">
      <p className="font-medium text-white">Evolution Stages</p>
      <p className="text-gray-400">
        Guardians evolve through 6 stages: Semilla (0d), Brote (7d), Flor (30d),
        Fruto (90d), Arbol (180d), Bosque (365d). Higher stages generate more KAWSAY.
      </p>
    </div>
  ),

  // Hibernation & Staking
  hibernation: (
    <div className="space-y-1">
      <p className="font-medium text-white">Hibernation Mode</p>
      <p className="text-gray-400">
        Guardians in hibernation earn bonus KAWSAY: Bronze (+5% at 7d), Silver (+15% at 30d),
        Gold (+30% at 90d), Diamond (+50% at 365d). Cannot breed while hibernating.
      </p>
    </div>
  ),

  stakingTier: (
    <div className="space-y-1">
      <p className="font-medium text-white">Staking Tiers</p>
      <p className="text-gray-400">
        Bronze (7+ days): +5% bonus | Silver (30+ days): +15% bonus |
        Gold (90+ days): +30% bonus | Diamond (365+ days): +50% bonus.
      </p>
    </div>
  ),

  // Breeding & Genetics
  generation: (
    <div className="space-y-1">
      <p className="font-medium text-white">Generation</p>
      <p className="text-gray-400">
        Genesis Guardians are G0. Offspring start at G1, and can breed up to G7.
        Breeding costs increase exponentially with each generation.
      </p>
    </div>
  ),

  compatibility: (
    <div className="space-y-1">
      <p className="font-medium text-white">Elemental Compatibility</p>
      <p className="text-gray-400">
        Some lineage combinations have bonuses. ALTUS+IGNIS, UMBRA+LOTUS,
        and cross-element pairs create unique offspring opportunities.
      </p>
    </div>
  ),

  offspring: (
    <div className="space-y-1">
      <p className="font-medium text-white">Offspring Types</p>
      <p className="text-gray-400">
        Standard (60%), Special (25%), Rare (10%), Legendary (4%), Cursed (1%).
        Lunar phases and rituals can affect the outcome.
      </p>
    </div>
  ),

  cooldown: (
    <div className="space-y-1">
      <p className="font-medium text-white">Breeding Cooldown</p>
      <p className="text-gray-400">
        After breeding, Guardians need rest before they can breed again.
        Cooldown varies by generation and offspring type.
      </p>
    </div>
  ),

  ritual: (
    <div className="space-y-1">
      <p className="font-medium text-white">Ritual Offerings</p>
      <p className="text-gray-400">
        Spend extra KAWSAY to boost breeding outcomes. Higher offerings
        increase chances of special, rare, or legendary offspring.
      </p>
    </div>
  ),

  // Lunar & Calendar
  lunarPhase: (
    <div className="space-y-1">
      <p className="font-medium text-white">Lunar Phases</p>
      <p className="text-gray-400">
        Moon phases affect breeding: New Moon reduces gestation, Full Moon
        increases offspring quality. Special events during eclipses.
      </p>
    </div>
  ),

  // Token Economics
  dailyRate: (
    <div className="space-y-1">
      <p className="font-medium text-white">Daily KAWSAY Rate</p>
      <p className="text-gray-400">
        Each Guardian generates KAWSAY daily based on lineage and evolution stage.
        AMARU generates the most, while ALTUS generates the least.
      </p>
    </div>
  ),

  protocolFee: (
    <div className="space-y-1">
      <p className="font-medium text-white">Protocol Fee</p>
      <p className="text-gray-400">
        1% fee on all KAWSAY claims goes to the protocol treasury.
        This funds development and ecosystem rewards.
      </p>
    </div>
  ),

  decay: (
    <div className="space-y-1">
      <p className="font-medium text-white">Inactivity Decay</p>
      <p className="text-gray-400">
        Wallets inactive for 30+ days lose 1% of unclaimed KAWSAY per day.
        Claim regularly to avoid decay penalties.
      </p>
    </div>
  ),

  // Traits
  traits: (
    <div className="space-y-1">
      <p className="font-medium text-white">Guardian Traits</p>
      <p className="text-gray-400">
        Power, Wisdom, Harmony, Spirit, and Rarity are extracted from your
        Guardian&apos;s 64-byte DNA. Each trait affects different abilities.
      </p>
    </div>
  ),

  // Treasury
  treasuryStats: (
    <div className="space-y-1">
      <p className="font-medium text-white">Treasury Statistics</p>
      <p className="text-gray-400">
        Protocol-wide metrics: total KAWSAY minted, burned, staked, and
        circulating. Treasury funds ecosystem development.
      </p>
    </div>
  ),
}

export default Tooltip
