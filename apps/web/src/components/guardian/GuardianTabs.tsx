'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

export interface TabConfig {
  id: string
  label: string
  icon: string
  disabled?: boolean
}

interface GuardianTabsProps {
  tabs: TabConfig[]
  activeTab: string
  onTabChange: (tabId: string) => void
  className?: string
}

export function GuardianTabs({ tabs, activeTab, onTabChange, className }: GuardianTabsProps) {
  return (
    <div className={cn('flex gap-1 p-1 bg-[var(--ui-night)] rounded-lg border border-[var(--ui-slate)]', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => !tab.disabled && onTabChange(tab.id)}
          disabled={tab.disabled}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all',
            activeTab === tab.id
              ? 'bg-[var(--esmeralda-sacred)] text-[var(--ui-void)]'
              : 'text-[var(--ui-ash)] hover:text-[var(--ui-bone)] hover:bg-[var(--ui-stone)]',
            tab.disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <span>{tab.icon}</span>
          <span className="hidden sm:inline">{tab.label}</span>
        </button>
      ))}
    </div>
  )
}

interface TabPanelProps {
  isActive: boolean
  children: React.ReactNode
  className?: string
}

export function TabPanel({ isActive, children, className }: TabPanelProps) {
  if (!isActive) return null
  return <div className={cn('animate-in fade-in-50 duration-200', className)}>{children}</div>
}
