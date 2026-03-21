'use client'

import { useState, useMemo, useEffect } from 'react'
import { Header, Container } from '@/components/layout'
import { Logo } from '@/components/ui'
import { useIsMounted } from '@/hooks/useIsMounted'
import {
  getLunarPhaseInfo,
  getLunarAge,
  getLunarIllumination,
  getNextFullMoon,
  getNextNewMoon,
  getAndeanMoon,
  getDaysRemainingInMoon,
  getSeason,
  getSpecialDay,
  getUpcomingEvents,
  getTzolkinDay,
  isTzolkinSacredDay,
  ANDEAN_MOONS,
  type AndeanMoon,
} from '@/lib/astronomy'

// Generate calendar days for a month
function generateCalendarDays(month: number, year: number) {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startDay = firstDay.getDay()

  const days: (number | null)[] = []

  for (let i = 0; i < startDay; i++) {
    days.push(null)
  }

  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i)
  }

  return days
}

// Format date for display
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function CalendarPage() {
  const isMounted = useIsMounted()

  const [currentMonth, setCurrentMonth] = useState(0)
  const [currentYear, setCurrentYear] = useState(2024)
  const [clientDate, setClientDate] = useState<Date | null>(null)
  const [selectedMoon, setSelectedMoon] = useState<AndeanMoon | null>(null)

  // Set actual date values only on client after mount
  useEffect(() => {
    const now = new Date()
    setCurrentMonth(now.getMonth())
    setCurrentYear(now.getFullYear())
    setClientDate(now)
  }, [])

  // Real astronomical data
  const lunarPhase = clientDate ? getLunarPhaseInfo(clientDate) : null
  const lunarAge = clientDate ? Math.round(getLunarAge(clientDate) * 10) / 10 : 0
  const illumination = clientDate ? getLunarIllumination(clientDate) : 0
  const nextFullMoon = clientDate ? getNextFullMoon(clientDate) : null
  const nextNewMoon = clientDate ? getNextNewMoon(clientDate) : null
  const currentAndeanMoon = clientDate ? getAndeanMoon(clientDate) : ANDEAN_MOONS[0]
  const daysRemaining = clientDate ? getDaysRemainingInMoon(clientDate) : 0
  const season = clientDate ? getSeason(clientDate) : null
  const specialDay = clientDate ? getSpecialDay(clientDate) : null
  const upcomingEvents = clientDate ? getUpcomingEvents(clientDate, 30) : []
  const tzolkinDay = clientDate ? getTzolkinDay(clientDate) : 1
  const isSacredDay = clientDate ? isTzolkinSacredDay(clientDate) : false

  const days = useMemo(
    () => generateCalendarDays(currentMonth, currentYear),
    [currentMonth, currentYear]
  )

  const today = clientDate?.getDate() ?? 0
  const isCurrentMonth = clientDate
    ? currentMonth === clientDate.getMonth() && currentYear === clientDate.getFullYear()
    : false

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(currentYear - 1)
    } else {
      setCurrentMonth(currentMonth - 1)
    }
  }

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(currentYear + 1)
    } else {
      setCurrentMonth(currentMonth + 1)
    }
  }

  // Get Andean moon for a specific day in current calendar view
  const getMoonForDay = (day: number): AndeanMoon => {
    const date = new Date(currentYear, currentMonth, day)
    return getAndeanMoon(date)
  }

  if (!isMounted) {
    return (
      <div className="w-full min-h-screen flex flex-col relative">
        <div className="crt-overlay" />
        <Header />
        <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl mb-4 pixel-pulse">🌙</div>
            <p className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)] uppercase">
              Loading Calendar...
            </p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="w-full min-h-screen flex flex-col relative">
      <div className="crt-overlay" />
      <Header />

      <main className="w-full flex-1 pt-20 sm:pt-24 pb-16 sm:pb-20 dither-checker">
        <Container>
          {/* Header */}
          <div className="text-center mb-6 sm:mb-10">
            <div className="inline-block nes-container !p-3 sm:!p-4 mb-3 sm:mb-4">
              <h1 className="arcade-title font-[var(--font-pixel)] text-[14px] sm:text-[18px] md:text-[28px] uppercase tracking-wider text-[var(--oro-sun)]">
                {specialDay ? `${specialDay.emoji} ${specialDay.name.toUpperCase()}!` : 'SACRED CALENDAR'}
              </h1>
            </div>
            <p className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--esmeralda-bright)] uppercase hard-blink">
              Real Astronomical Data - 13 Andean Moons - Tzolkin Day {tzolkinDay}
              {isSacredDay && ' - SACRED DAY!'}
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Main Calendar */}
            <div className="lg:col-span-2">
              <div className="nes-container !p-3 sm:!p-6">
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 sm:pb-4 border-b-2 sm:border-b-4 border-[var(--ui-slate)]">
                  <button
                    onClick={prevMonth}
                    className="px-2 sm:px-4 py-1.5 sm:py-2 bg-[var(--ui-night)] border-2 sm:border-4 border-[var(--ui-slate)] font-[var(--font-pixel)] text-[8px] sm:text-[12px] text-[var(--ui-bone)] shadow-[2px_2px_0_0_var(--ui-void)] sm:shadow-[4px_4px_0_0_var(--ui-void)] hover:border-[var(--esmeralda-sacred)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none"
                  >
                    ◀
                  </button>

                  <div className="text-center flex-1 px-2">
                    <div className="font-[var(--font-pixel)] text-[10px] sm:text-[14px] md:text-[16px] uppercase tracking-wider text-[var(--oro-sun)] text-shadow-deep">
                      {monthNames[currentMonth]} {currentYear}
                    </div>
                    <div className="font-[var(--font-pixel)] text-[6px] sm:text-[10px] uppercase mt-1 sm:mt-2 phosphor-glow" style={{ color: currentAndeanMoon.color }}>
                      {currentAndeanMoon.emoji} {currentAndeanMoon.name} - {daysRemaining} days left
                    </div>
                  </div>

                  <button
                    onClick={nextMonth}
                    className="px-2 sm:px-4 py-1.5 sm:py-2 bg-[var(--ui-night)] border-2 sm:border-4 border-[var(--ui-slate)] font-[var(--font-pixel)] text-[8px] sm:text-[12px] text-[var(--ui-bone)] shadow-[2px_2px_0_0_var(--ui-void)] sm:shadow-[4px_4px_0_0_var(--ui-void)] hover:border-[var(--esmeralda-sacred)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-none"
                  >
                    ▶
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 sm:mb-3">
                  {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, i) => (
                    <div
                      key={`${day}-${i}`}
                      className={`
                        text-center font-[var(--font-pixel)] text-[6px] sm:text-[8px] py-1 sm:py-2 border-b-2 sm:border-b-4
                        ${i === 0 ? 'text-[var(--nes-red)] border-[var(--nes-red-dark)]' : 'text-[var(--ui-bone)] border-[var(--ui-slate)]'}
                      `}
                    >
                      <span className="hidden sm:inline">{day}</span>
                      <span className="sm:hidden">{day[0]}</span>
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {days.map((day, i) => {
                    const isToday = isCurrentMonth && day === today
                    const isSunday = i % 7 === 0
                    const moonForDay = day ? getMoonForDay(day) : null
                    const dayDate = day ? new Date(currentYear, currentMonth, day) : null
                    const daySpecial = dayDate ? getSpecialDay(dayDate) : null

                    return (
                      <div
                        key={i}
                        className={`
                          aspect-square relative
                          border-2 sm:border-4
                          ${day ? 'cursor-pointer hover-stepped' : ''}
                          ${isToday
                            ? 'bg-[var(--esmeralda-sacred)] border-[var(--esmeralda-bright)] text-[var(--ui-void)] shadow-[2px_2px_0_0_var(--esmeralda-dark)] sm:shadow-[4px_4px_0_0_var(--esmeralda-dark)]'
                            : day
                              ? `bg-[var(--ui-night)] border-[var(--ui-slate)] ${isSunday ? 'text-[var(--nes-red)]' : 'text-[var(--ui-bone)]'} hover:border-[var(--esmeralda-sacred)]`
                              : 'bg-[var(--ui-void)] border-[var(--ui-void)] opacity-30'
                          }
                          transition-none
                        `}
                        style={moonForDay ? { borderLeftColor: moonForDay.color, borderLeftWidth: '4px' } : undefined}
                        onClick={() => moonForDay && setSelectedMoon(moonForDay)}
                      >
                        {day && (
                          <>
                            <span className={`absolute top-0.5 left-1 sm:top-1 sm:left-2 font-[var(--font-pixel)] text-[7px] sm:text-[10px] ${isToday ? 'hard-blink' : ''}`}>
                              {day}
                            </span>
                            {daySpecial && (
                              <div className="absolute bottom-0.5 right-0.5 sm:bottom-1 sm:right-1 text-[8px] sm:text-[12px]" title={daySpecial.name}>
                                {daySpecial.emoji}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Legend */}
                <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t-2 sm:border-t-4 border-[var(--ui-slate)]">
                  <div className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] uppercase text-[var(--oro-sun)] mb-3">
                    Season: {season?.emoji} {season?.name} - {season?.effect}
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4 sm:space-y-6">
              {/* Real Lunar Phase */}
              <div className="nes-container !p-3 sm:!p-6 text-center dither-gold">
                <div className="text-4xl sm:text-6xl mb-2 sm:mb-4 sprite-bounce">{lunarPhase?.emoji}</div>
                <div className="font-[var(--font-pixel)] text-[12px] sm:text-[14px] uppercase tracking-wider text-[var(--oro-sun)] text-shadow-deep">
                  {lunarPhase?.name}
                </div>
                <div className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] text-[var(--ui-bone)] mt-1 sm:mt-2">
                  {lunarPhase?.nameEs}
                </div>

                {/* Real Lunar Data */}
                <div className="mt-4 space-y-2 text-left">
                  <div className="flex justify-between font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
                    <span>Lunar Age:</span>
                    <span className="text-[var(--esmeralda-bright)]">{lunarAge} days</span>
                  </div>
                  <div className="flex justify-between font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
                    <span>Illumination:</span>
                    <span className="text-[var(--oro-sun)]">{illumination}%</span>
                  </div>
                </div>

                {/* Illumination bar */}
                <div className="mt-4">
                  <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] uppercase mb-2">
                    Illumination
                  </div>
                  <div className="h-4 bg-[var(--ui-void)] border-2 border-[var(--ui-slate)] relative">
                    <div
                      className="h-full bg-[var(--oro-sun)] transition-all"
                      style={{ width: `${illumination}%` }}
                    />
                  </div>
                </div>

                {/* Next events */}
                <div className="mt-4 pt-4 border-t-2 border-[var(--ui-slate)] text-left space-y-2">
                  <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
                    <span>Next Full Moon:</span>
                    <div className="text-[var(--oro-sun)]">🌕 {nextFullMoon ? formatDate(nextFullMoon) : '---'}</div>
                  </div>
                  <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)]">
                    <span>Next New Moon:</span>
                    <div className="text-[var(--ui-bone)]">🌑 {nextNewMoon ? formatDate(nextNewMoon) : '---'}</div>
                  </div>
                </div>

                {/* Effect */}
                <div className="mt-4 pt-4 border-t-2 border-[var(--ui-slate)]">
                  <div className="font-[var(--font-pixel)] text-[8px] text-[var(--esmeralda-bright)]">
                    {lunarPhase?.effect}
                  </div>
                </div>
              </div>

              {/* Andean Moon */}
              <div className="nes-container !p-3 sm:!p-6 text-center" style={{ borderColor: currentAndeanMoon.color }}>
                <div className="text-3xl sm:text-4xl mb-2">{currentAndeanMoon.emoji}</div>
                <div className="font-[var(--font-pixel)] text-[10px] sm:text-[12px] uppercase" style={{ color: currentAndeanMoon.color }}>
                  {currentAndeanMoon.name}
                </div>
                <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-ash)] mt-1">
                  {currentAndeanMoon.nameQuechua}
                </div>
                <div className="font-[var(--font-pixel)] text-[8px] text-[var(--ui-bone)] mt-2">
                  {currentAndeanMoon.startDate} to {currentAndeanMoon.endDate}
                </div>
                <div className="font-[var(--font-pixel)] text-[8px] text-[var(--esmeralda-bright)] mt-2">
                  {currentAndeanMoon.effect}
                </div>
                {currentAndeanMoon.lineageBonus && (
                  <div className="font-[var(--font-pixel)] text-[8px] text-[var(--oro-sun)] mt-1">
                    Lineage Bonus: {currentAndeanMoon.lineageBonus}
                  </div>
                )}
              </div>

              {/* Upcoming Events */}
              <div className="nes-container !p-3 sm:!p-4">
                <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--esmeralda-bright)] mb-4 text-shadow-deep">
                  Upcoming Events
                </div>
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {upcomingEvents.slice(0, 5).map((event, i) => (
                    <div
                      key={i}
                      className="p-2 border-2 border-[var(--ui-slate)] bg-[var(--ui-night)]"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span>{event.emoji}</span>
                        <span className="font-[var(--font-pixel)] text-[8px] text-[var(--oro-sun)]">
                          {event.name}
                        </span>
                      </div>
                      <div className="font-[var(--font-pixel)] text-[7px] text-[var(--ui-ash)]">
                        {formatDate(event.date)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 13 Moons Grid */}
              <div className="nes-container !p-3 sm:!p-4">
                <div className="font-[var(--font-pixel)] text-[10px] uppercase text-[var(--lineage-umbra)] mb-4 text-shadow-deep">
                  13 Sacred Moons
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {ANDEAN_MOONS.map((moon) => {
                    const isActive = moon.id === currentAndeanMoon.id
                    return (
                      <div
                        key={moon.id}
                        className={`
                          text-center p-2 border-2 cursor-pointer
                          ${isActive
                            ? 'border-[var(--esmeralda-bright)] bg-[var(--esmeralda-sacred)]'
                            : 'border-[var(--ui-slate)] bg-[var(--ui-night)] hover:border-[var(--ui-ash)]'
                          }
                          transition-none
                        `}
                        onClick={() => setSelectedMoon(moon)}
                        title={`${moon.name} (${moon.startDate} - ${moon.endDate})`}
                      >
                        <div className={`text-lg ${isActive ? 'sprite-bounce' : ''}`}>{moon.emoji}</div>
                        <div
                          className="font-[var(--font-pixel)] text-[5px] uppercase truncate mt-1"
                          style={{ color: isActive ? 'var(--ui-void)' : moon.color }}
                        >
                          {moon.id}
                        </div>
                      </div>
                    )
                  })}
                  {/* Cycle indicator */}
                  <div className="text-center p-2 border-2 border-[var(--oro-inca)] bg-[var(--ui-night)]">
                    <div className="text-lg hard-blink">🌀</div>
                    <div className="font-[var(--font-pixel)] text-[5px] uppercase text-[var(--oro-sun)] mt-1">
                      CYCLE
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </main>

      {/* Moon Detail Modal */}
      {selectedMoon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ui-void)]/80" onClick={() => setSelectedMoon(null)}>
          <div className="nes-container !p-6 max-w-md w-full" onClick={e => e.stopPropagation()} style={{ borderColor: selectedMoon.color }}>
            <div className="text-center mb-4">
              <div className="text-5xl mb-2">{selectedMoon.emoji}</div>
              <div className="font-[var(--font-pixel)] text-[14px] uppercase" style={{ color: selectedMoon.color }}>
                {selectedMoon.name}
              </div>
              <div className="font-[var(--font-pixel)] text-[10px] text-[var(--ui-ash)]">
                {selectedMoon.nameQuechua}
              </div>
            </div>

            <div className="space-y-3 font-[var(--font-pixel)] text-[10px]">
              <div className="flex justify-between">
                <span className="text-[var(--ui-ash)]">Dates:</span>
                <span className="text-[var(--ui-bone)]">{selectedMoon.startDate} to {selectedMoon.endDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ui-ash)]">Element:</span>
                <span style={{ color: selectedMoon.color }}>{selectedMoon.element}</span>
              </div>
              {selectedMoon.lineageBonus && (
                <div className="flex justify-between">
                  <span className="text-[var(--ui-ash)]">Lineage Bonus:</span>
                  <span className="text-[var(--oro-sun)]">{selectedMoon.lineageBonus}</span>
                </div>
              )}
              <div className="pt-3 border-t-2 border-[var(--ui-slate)]">
                <span className="text-[var(--esmeralda-bright)]">{selectedMoon.effect}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedMoon(null)}
              className="mt-6 w-full py-2 bg-[var(--ui-night)] border-4 border-[var(--ui-slate)] font-[var(--font-pixel)] text-[10px] uppercase text-[var(--ui-bone)] hover:border-[var(--esmeralda-sacred)]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full border-t-4 sm:border-t-8 border-[var(--ui-slate)] py-4 sm:py-8 dither-checker">
        <Container className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Logo size="sm" />
            <span className="font-[var(--font-pixel)] text-[8px] sm:text-[10px] uppercase tracking-wider text-[var(--ui-bone)]">
              PACHAMAMA PROTOCOL
            </span>
          </div>
          <div className="font-[var(--font-pixel)] text-[6px] sm:text-[8px] text-[var(--ui-ash)] uppercase tracking-wider text-center">
            Real Astronomical Data - Updated Live
          </div>
        </Container>
      </footer>
    </div>
  )
}
