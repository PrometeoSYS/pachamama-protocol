'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { TransactionStatus } from '@/components/ui/TransactionStatus'
import { HelpTooltip } from '@/components/ui/Tooltip'
import { useStaking, getHibernationTierInfo, getTierColor } from '@/hooks/useStaking'
import { formatKawsay, KAWSAY_COSTS } from '@/hooks/useKawsay'
import type { Guardian } from '@/types/guardian'

interface HibernationCardProps {
  guardian: Guardian
  onStateChange?: () => void
}

export function HibernationCard({ guardian, onStateChange }: HibernationCardProps) {
  const [showModal, setShowModal] = useState(false)
  const { state, error, result, startHibernation, endHibernation, reset } = useStaking({
    onSuccess: () => {
      onStateChange?.()
      // Keep modal open to show success state
    },
  })

  const isHibernating = guardian.isStaked

  // Calculate days staked (rough estimate)
  const now = Date.now()
  const lastClaimTime = guardian.lastClaimTime * 1000 // Convert to ms if needed
  const daysStaked = isHibernating ? Math.floor((now - lastClaimTime) / (1000 * 60 * 60 * 24)) : 0
  const tierInfo = getHibernationTierInfo(daysStaked)
  const tierColor = getTierColor(tierInfo.tier)

  const handleToggle = async () => {
    if (isHibernating) {
      await endHibernation(guardian.objectId)
    } else {
      await startHibernation(guardian.objectId)
    }
  }

  const handleClose = () => {
    setShowModal(false)
    reset()
  }

  return (
    <>
      {/* Status Card */}
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm text-gray-400 flex items-center gap-1.5">
            Hibernation Status
            <HelpTooltip content="Hibernating Guardians earn bonus KAWSAY. Longer hibernation = bigger bonuses." />
          </h3>
          <div
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              isHibernating
                ? 'bg-emerald-400/20 text-emerald-400'
                : 'bg-white/10 text-gray-400'
            }`}
          >
            {isHibernating ? 'Hibernating' : 'Awake'}
          </div>
        </div>

        {isHibernating ? (
          <div className="space-y-4">
            {/* Tier Progress */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">Current Tier</span>
                <span className="font-bold" style={{ color: tierColor }}>
                  {tierInfo.name}
                </span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Days Hibernating</span>
                <span className="font-medium">{daysStaked} days</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Current Bonus</span>
                <span className="font-medium text-emerald-400">+{tierInfo.bonus}%</span>
              </div>
              {tierInfo.nextTier && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Next Tier ({tierInfo.nextTier})</span>
                  <span className="text-sm text-gray-500">{tierInfo.daysToNext} days</span>
                </div>
              )}
            </div>

            {/* Progress Bar */}
            {tierInfo.nextTier && (
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, (daysStaked / (daysStaked + tierInfo.daysToNext)) * 100)}%`,
                    backgroundColor: tierColor,
                  }}
                />
              </div>
            )}

            {/* Awaken Button */}
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setShowModal(true)}
              leftIcon={<span>☀️</span>}
            >
              Awaken Guardian
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-400">
              Put your Guardian into hibernation to earn bonus KAWSAY. The longer they sleep, the bigger the rewards.
            </p>

            {/* Tier Preview */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { days: 7, bonus: 5, name: 'Bronze' },
                { days: 30, bonus: 15, name: 'Silver' },
                { days: 90, bonus: 30, name: 'Gold' },
                { days: 365, bonus: 50, name: 'Diamond' },
              ].map((tier) => (
                <div key={tier.name} className="bg-[#12121a] rounded-lg p-2">
                  <div className="text-xs text-emerald-400">+{tier.bonus}%</div>
                  <div className="text-[10px] text-gray-500">{tier.days}d</div>
                </div>
              ))}
            </div>

            {/* Hibernate Button */}
            <Button
              variant="primary"
              fullWidth
              onClick={() => setShowModal(true)}
              leftIcon={<span>🌙</span>}
            >
              Start Hibernation
            </Button>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={showModal}
        onClose={handleClose}
        title={isHibernating ? 'Awaken Guardian' : 'Start Hibernation'}
        description={
          isHibernating
            ? 'Wake your Guardian from their slumber'
            : 'Put your Guardian into a deep sleep to earn bonus KAWSAY'
        }
      >
        <div className="space-y-6">
          {state === 'idle' || state === 'confirming' ? (
            <>
              {isHibernating ? (
                <>
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <span className="text-xl">⚠️</span>
                      <div>
                        <h4 className="font-medium text-yellow-400 mb-1">Warning</h4>
                        <p className="text-sm text-gray-400">
                          Awakening your Guardian will end their hibernation bonus progress.
                          Current bonus: <span className="text-emerald-400">+{tierInfo.bonus}%</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {tierInfo.tier > 0 && tierInfo.nextTier && (
                    <div className="text-sm text-gray-400 text-center">
                      Only <span className="text-white font-medium">{tierInfo.daysToNext} more days</span> until{' '}
                      <span style={{ color: getTierColor(tierInfo.tier + 1) }}>{tierInfo.nextTier}</span> tier!
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                    <h4 className="font-medium text-emerald-400 mb-2">Hibernation Benefits</h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                      <li>• Earn up to +50% bonus KAWSAY</li>
                      <li>• Bonus increases with duration</li>
                      <li>• Can be awakened any time</li>
                      <li>• Guardian cannot be used for breeding while hibernating</li>
                    </ul>
                  </div>

                  <div className="text-sm text-gray-500 text-center">
                    Your Guardian will start earning bonus KAWSAY immediately.
                  </div>
                </>
              )}

              <div className="flex gap-3">
                <Button variant="secondary" fullWidth onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  variant={isHibernating ? 'secondary' : 'primary'}
                  fullWidth
                  onClick={handleToggle}
                >
                  {isHibernating ? 'Awaken' : 'Hibernate'}
                </Button>
              </div>
            </>
          ) : (
            <>
              <TransactionStatus
                state={state}
                digest={result?.digest ?? undefined}
                error={error ?? undefined}
              />

              {(state === 'success' || state === 'error') && (
                <Button variant="secondary" fullWidth onClick={handleClose}>
                  Close
                </Button>
              )}
            </>
          )}
        </div>
      </Modal>
    </>
  )
}

interface HibernationBadgeProps {
  isHibernating: boolean
  daysStaked?: number
  size?: 'sm' | 'md'
}

export function HibernationBadge({ isHibernating, daysStaked = 0, size = 'sm' }: HibernationBadgeProps) {
  if (!isHibernating) return null

  const tierInfo = getHibernationTierInfo(daysStaked)
  const tierColor = getTierColor(tierInfo.tier)

  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1'

  return (
    <span
      className={`rounded-full font-medium ${sizeClasses}`}
      style={{
        backgroundColor: `${tierColor}20`,
        color: tierColor,
      }}
    >
      {tierInfo.tier > 0 ? tierInfo.name : 'Hibernating'} +{tierInfo.bonus}%
    </span>
  )
}
