'use client'

import { Header, Container } from '@/components/layout'
import { Logo } from '@/components/ui'
import { useScrollSpy } from '@/hooks/useScrollSpy'
import { CONTRACTS, COLLECTION, LINEAGES, type LineageId } from '@/config'
import { cn } from '@/lib/utils'

// Extended lineage info for docs
const LINEAGE_DOCS: Record<LineageId, { element: string; probability: number; baseKawsay: number }> = {
  ALTUS: { element: 'Air', probability: 30, baseKawsay: 10 },
  UMBRA: { element: 'Shadow', probability: 24, baseKawsay: 12 },
  IGNIS: { element: 'Fire', probability: 20, baseKawsay: 14 },
  LOTUS: { element: 'Heart', probability: 16, baseKawsay: 16 },
  AMARU: { element: 'Water', probability: 10, baseKawsay: 20 },
}

// Section IDs for navigation
const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'guardians', label: 'Guardians & DNA' },
  { id: 'lineages', label: 'The Five Lineages' },
  { id: 'kawsay', label: 'KAWSAY Token' },
  { id: 'tinkuy', label: 'Tinkuy Breeding' },
  { id: 'evolution', label: 'Evolution System' },
  { id: 'hibernation', label: 'Hibernation' },
  { id: 'developers', label: 'For Developers' },
  { id: 'faq', label: 'FAQ' },
]

export function DocsContent() {
  const sectionIds = SECTIONS.map((s) => s.id)
  const { activeSection, scrollToSection } = useScrollSpy(sectionIds, 100)

  return (
    <div className="w-full min-h-screen flex flex-col">
      <Header />

      <main className="w-full flex-1 pt-24 pb-20">
        <Container maxWidth="6xl">
          <div className="flex gap-8">
            {/* Sidebar Navigation - Desktop */}
            <aside className="hidden lg:block w-56 flex-shrink-0">
              <nav className="sticky top-24 space-y-1">
                <div className="text-sm font-bold text-gray-400 mb-4">DOCUMENTATION</div>
                {SECTIONS.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => scrollToSection(section.id)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                      activeSection === section.id
                        ? 'bg-emerald-400/10 text-emerald-400 font-medium'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    )}
                  >
                    {section.label}
                  </button>
                ))}
              </nav>
            </aside>

            {/* Mobile Navigation */}
            <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40">
              <select
                value={activeSection}
                onChange={(e) => scrollToSection(e.target.value)}
                className="w-full px-4 py-3 bg-[#1a1a24] border border-white/10 rounded-xl text-white appearance-none cursor-pointer"
              >
                {SECTIONS.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0 space-y-16">
              {/* Hero */}
              <div className="text-center pb-8 border-b border-white/10">
                <div className="flex justify-center mb-4">
                  <Logo size="xl" />
                </div>
                <h1 className="text-4xl md:text-5xl font-bold mb-4">Pachamama Protocol</h1>
                <p className="text-xl text-gray-400 max-w-2xl mx-auto">
                  Complete guide to the Genesis Guardian collection on SUI Network
                </p>
              </div>

              {/* Overview Section */}
              <section id="overview" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">Overview</h2>
                <div className="prose prose-invert max-w-none">
                  <p className="text-lg text-gray-300 mb-6">
                    Pachamama Protocol is a next-generation NFT ecosystem on the SUI blockchain,
                    inspired by Andean cosmology and sacred traditions. Our Genesis collection
                    features {COLLECTION.MAX_SUPPLY.toLocaleString()} unique Guardians, each with
                    64 bytes of on-chain DNA that determines their traits, abilities, and destiny.
                  </p>

                  <div className="grid md:grid-cols-3 gap-4 mb-8">
                    <FeatureCard
                      icon="🧬"
                      title="On-Chain DNA"
                      description="64 bytes of unique genetic data stored directly on the blockchain"
                    />
                    <FeatureCard
                      icon="🌱"
                      title="Living NFTs"
                      description="Guardians evolve over time, generating $KAWSAY life force"
                    />
                    <FeatureCard
                      icon="🥚"
                      title="Breeding System"
                      description="Create offspring through the sacred Tinkuy ritual"
                    />
                  </div>

                  <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6">
                    <h3 className="text-xl font-bold mb-3">Key Features</h3>
                    <ul className="space-y-2 text-gray-300">
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">✓</span>
                        <span>5 sacred lineages with unique traits and generation rates</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">✓</span>
                        <span>Passive $KAWSAY token generation from your Guardians</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">✓</span>
                        <span>Evolution system with 6 stages over 365 days</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">✓</span>
                        <span>Breeding with elemental compatibility and lunar effects</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">✓</span>
                        <span>Hibernation staking for up to +50% KAWSAY bonus</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* Guardians & DNA Section */}
              <section id="guardians" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">Guardians & DNA</h2>
                <div className="prose prose-invert max-w-none">
                  <p className="text-lg text-gray-300 mb-6">
                    Each Guardian is a unique digital being with 64 bytes of on-chain DNA. This DNA
                    is generated using SUI&apos;s secure randomness module at the moment of minting,
                    making each Guardian truly one-of-a-kind.
                  </p>

                  <h3 className="text-xl font-bold mb-4">DNA Structure</h3>
                  <div className="bg-[#12121a] border border-white/10 rounded-xl p-5 font-mono text-sm mb-6 overflow-x-auto">
                    <div className="text-gray-400 mb-2">// 64 bytes = 512 bits of unique data</div>
                    <div className="text-emerald-400">
                      0x7a4f...b3e2 (lineage) | 0x91c8...f4a1 (traits) | 0x2d6e...8c9f (visual)
                    </div>
                  </div>

                  <h3 className="text-xl font-bold mb-4">Extracted Traits</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-[#1a1a24] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl mb-2">⚡</div>
                      <h4 className="font-bold mb-1">Power</h4>
                      <p className="text-sm text-gray-400">Combat strength and offensive capabilities</p>
                    </div>
                    <div className="bg-[#1a1a24] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl mb-2">🧠</div>
                      <h4 className="font-bold mb-1">Wisdom</h4>
                      <p className="text-sm text-gray-400">Intelligence and problem-solving ability</p>
                    </div>
                    <div className="bg-[#1a1a24] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl mb-2">☯️</div>
                      <h4 className="font-bold mb-1">Harmony</h4>
                      <p className="text-sm text-gray-400">Balance and elemental affinity</p>
                    </div>
                    <div className="bg-[#1a1a24] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl mb-2">✨</div>
                      <h4 className="font-bold mb-1">Spirit</h4>
                      <p className="text-sm text-gray-400">Connection to KAWSAY and the cosmos</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Lineages Section */}
              <section id="lineages" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">The Five Lineages</h2>
                <p className="text-lg text-gray-300 mb-6">
                  Guardians belong to one of five sacred lineages, each with unique characteristics,
                  KAWSAY generation rates, and elemental affinities.
                </p>

                <div className="space-y-4">
                  {Object.entries(LINEAGES).map(([id, lineage]) => {
                    const docs = LINEAGE_DOCS[id as LineageId]
                    return (
                      <div
                        key={id}
                        className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6"
                        style={{ borderColor: `${lineage.color}30` }}
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl flex-shrink-0"
                            style={{ backgroundColor: `${lineage.color}20` }}
                          >
                            {lineage.icon}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-xl font-bold" style={{ color: lineage.color }}>
                                {lineage.name}
                              </h3>
                              <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-400">
                                {docs.probability}% chance
                              </span>
                            </div>
                            <p className="text-gray-400 mb-3">{lineage.description}</p>
                            <div className="flex flex-wrap gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Element:</span>{' '}
                                <span className="text-white">{docs.element}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Base KAWSAY:</span>{' '}
                                <span className="text-emerald-400">{docs.baseKawsay}/day</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* KAWSAY Token Section */}
              <section id="kawsay" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">KAWSAY Token</h2>
                <p className="text-lg text-gray-300 mb-6">
                  KAWSAY (Quechua for &quot;life force&quot;) is the native utility token of Pachamama Protocol.
                  Your Guardians generate KAWSAY passively over time, which can be used for breeding,
                  evolution, rituals, and more.
                </p>

                <div className="grid md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6">
                    <h3 className="text-xl font-bold mb-4">Generation</h3>
                    <ul className="space-y-3 text-gray-300">
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>Each Guardian generates KAWSAY daily</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>Rate depends on lineage and evolution stage</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>AMARU generates the most, ALTUS the least</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400">•</span>
                        <span>Higher evolution = higher generation rate</span>
                      </li>
                    </ul>
                  </div>

                  <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6">
                    <h3 className="text-xl font-bold mb-4">Uses</h3>
                    <ul className="space-y-3 text-gray-300">
                      <li className="flex items-start gap-2">
                        <span className="text-purple-400">🥚</span>
                        <span>Tinkuy Breeding (100-3200 KAWSAY)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-purple-400">🌙</span>
                        <span>Ritual Offerings (50-500 KAWSAY)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-purple-400">✏️</span>
                        <span>Rename Guardian (25 KAWSAY)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-purple-400">⬆️</span>
                        <span>Accelerated Evolution (varies)</span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-6">
                  <h3 className="text-xl font-bold mb-3 text-yellow-400">Tokenomics</h3>
                  <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Protocol Fee:</span>{' '}
                      <span className="text-white">1% on all claims</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Inactivity Decay:</span>{' '}
                      <span className="text-white">1%/day after 30 days inactive</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Tinkuy Breeding Section */}
              <section id="tinkuy" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">Tinkuy Breeding</h2>
                <p className="text-lg text-gray-300 mb-6">
                  Tinkuy (Quechua for &quot;encounter&quot; or &quot;meeting&quot;) is the sacred breeding ritual
                  where two Guardians unite to create offspring. The result depends on lineage
                  compatibility, lunar phases, and ritual offerings.
                </p>

                <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6 mb-6">
                  <h3 className="text-xl font-bold mb-4">Requirements</h3>
                  <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400">✓</span>
                      <span>Both Guardians at Level 3 or higher</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400">✓</span>
                      <span>Both Guardians at least 30 days old</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400">✓</span>
                      <span>Neither Guardian hibernating</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400">✓</span>
                      <span>Generation less than 7</span>
                    </div>
                  </div>
                </div>

                <h3 className="text-xl font-bold mb-4">Offspring Types</h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                  {[
                    { type: 'Standard', icon: '👶', chance: '60%', color: 'text-gray-400' },
                    { type: 'Special', icon: '✨', chance: '25%', color: 'text-blue-400' },
                    { type: 'Rare', icon: '💎', chance: '10%', color: 'text-purple-400' },
                    { type: 'Legendary', icon: '👑', chance: '4%', color: 'text-yellow-400' },
                    { type: 'Cursed', icon: '💀', chance: '1%', color: 'text-red-400' },
                  ].map((o) => (
                    <div key={o.type} className="bg-[#1a1a24] border border-white/10 rounded-xl p-4 text-center">
                      <div className="text-2xl mb-1">{o.icon}</div>
                      <div className="font-medium">{o.type}</div>
                      <div className={`text-sm ${o.color}`}>{o.chance}</div>
                    </div>
                  ))}
                </div>

                <h3 className="text-xl font-bold mb-4">Breeding Costs by Generation</h3>
                <div className="bg-[#1a1a24] border border-white/10 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-left px-4 py-3 text-gray-400">Generation</th>
                        <th className="text-right px-4 py-3 text-gray-400">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { gen: 'G0 (Genesis)', cost: '100 KAWSAY' },
                        { gen: 'G1', cost: '200 KAWSAY' },
                        { gen: 'G2', cost: '400 KAWSAY' },
                        { gen: 'G3', cost: '800 KAWSAY' },
                        { gen: 'G4', cost: '1,600 KAWSAY' },
                        { gen: 'G5', cost: '3,200 KAWSAY' },
                        { gen: 'G6', cost: '6,400 KAWSAY' },
                      ].map((row) => (
                        <tr key={row.gen} className="border-b border-white/5 last:border-0">
                          <td className="px-4 py-3">{row.gen}</td>
                          <td className="px-4 py-3 text-right text-emerald-400">{row.cost}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Evolution Section */}
              <section id="evolution" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">Evolution System</h2>
                <p className="text-lg text-gray-300 mb-6">
                  Guardians evolve through 6 stages over time. Higher evolution stages generate
                  more KAWSAY and unlock additional abilities.
                </p>

                <div className="space-y-4">
                  {[
                    { stage: 1, name: 'Semilla', days: 0, multiplier: '1.0x', icon: '🌰' },
                    { stage: 2, name: 'Brote', days: 7, multiplier: '1.2x', icon: '🌱' },
                    { stage: 3, name: 'Flor', days: 30, multiplier: '1.5x', icon: '🌸' },
                    { stage: 4, name: 'Fruto', days: 90, multiplier: '2.0x', icon: '🍎' },
                    { stage: 5, name: 'Arbol', days: 180, multiplier: '3.0x', icon: '🌳' },
                    { stage: 6, name: 'Bosque', days: 365, multiplier: '5.0x', icon: '🌲' },
                  ].map((s) => (
                    <div
                      key={s.stage}
                      className="flex items-center gap-4 bg-[#1a1a24] border border-white/10 rounded-xl p-4"
                    >
                      <div className="w-12 h-12 rounded-lg bg-emerald-400/10 flex items-center justify-center text-2xl">
                        {s.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">Stage {s.stage}: {s.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-400">
                            {s.multiplier} KAWSAY
                          </span>
                        </div>
                        <div className="text-sm text-gray-400">
                          {s.days === 0 ? 'Starting stage' : `After ${s.days} days`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Hibernation Section */}
              <section id="hibernation" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">Hibernation</h2>
                <p className="text-lg text-gray-300 mb-6">
                  Put your Guardians into hibernation mode to earn bonus KAWSAY. The longer they
                  hibernate, the greater the bonus. However, hibernating Guardians cannot breed.
                </p>

                <div className="grid md:grid-cols-4 gap-4">
                  {[
                    { tier: 'Bronze', days: 7, bonus: '+5%', color: '#cd7f32' },
                    { tier: 'Silver', days: 30, bonus: '+15%', color: '#c0c0c0' },
                    { tier: 'Gold', days: 90, bonus: '+30%', color: '#ffd700' },
                    { tier: 'Diamond', days: 365, bonus: '+50%', color: '#b9f2ff' },
                  ].map((t) => (
                    <div
                      key={t.tier}
                      className="bg-[#1a1a24] border border-white/10 rounded-2xl p-6 text-center"
                      style={{ borderColor: `${t.color}40` }}
                    >
                      <div
                        className="text-3xl font-bold mb-2"
                        style={{ color: t.color }}
                      >
                        {t.bonus}
                      </div>
                      <div className="font-bold text-white mb-1">{t.tier}</div>
                      <div className="text-sm text-gray-400">{t.days}+ days</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* For Developers Section */}
              <section id="developers" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">For Developers</h2>
                <p className="text-lg text-gray-300 mb-6">
                  Build on top of Pachamama Protocol using our smart contracts and APIs.
                </p>

                <div className="bg-[#12121a] border border-white/10 rounded-2xl p-6 mb-6">
                  <h3 className="text-xl font-bold mb-4">Contract Addresses (Testnet)</h3>
                  <div className="space-y-3 font-mono text-sm">
                    <div>
                      <div className="text-gray-400 mb-1">Package ID:</div>
                      <div className="text-emerald-400 break-all">{CONTRACTS.PACKAGE_ID}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">Collection:</div>
                      <div className="text-emerald-400 break-all">{CONTRACTS.COLLECTION_ID}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">Mint Tracker:</div>
                      <div className="text-emerald-400 break-all">{CONTRACTS.MINT_TRACKER_ID}</div>
                    </div>
                  </div>
                </div>

                <h3 className="text-xl font-bold mb-4">Move Modules</h3>
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {[
                    { module: 'guardian', description: 'Core NFT logic, DNA, lineages' },
                    { module: 'kawsay', description: 'Token generation, staking, decay' },
                    { module: 'breeding', description: 'Tinkuy reproduction system' },
                    { module: 'calendar', description: 'Lunar phases, seasons' },
                    { module: 'numbers', description: 'Sacred numbers, Fibonacci' },
                    { module: 'affirmations', description: 'Codex Kawsay wisdom' },
                  ].map((m) => (
                    <div key={m.module} className="bg-[#1a1a24] border border-white/10 rounded-xl p-4">
                      <div className="font-mono text-emerald-400 mb-1">{m.module}.move</div>
                      <div className="text-sm text-gray-400">{m.description}</div>
                    </div>
                  ))}
                </div>

                <h3 className="text-xl font-bold mb-4">API Endpoints</h3>
                <div className="bg-[#12121a] border border-white/10 rounded-xl p-4 font-mono text-sm">
                  <div className="text-gray-400">GET /api/guardian/[id]</div>
                  <div className="text-gray-500 mt-1">Returns Guardian data including traits, lineage, and KAWSAY info</div>
                </div>
              </section>

              {/* FAQ Section */}
              <section id="faq" className="scroll-mt-24">
                <h2 className="text-3xl font-bold mb-6 text-emerald-400">FAQ</h2>

                <div className="space-y-4">
                  {[
                    {
                      q: 'How do I mint a Guardian?',
                      a: 'Connect your SUI wallet, go to the Mint page, enter an optional name, and click "Mint Random Guardian". You\'ll need at least 1 SUI plus gas fees.',
                    },
                    {
                      q: 'What wallet do I need?',
                      a: 'Any SUI-compatible wallet works, including Sui Wallet, Suiet, Ethos, and Martian.',
                    },
                    {
                      q: 'Can I trade my Guardian?',
                      a: 'Yes! Guardians are standard SUI NFTs and can be traded on any SUI marketplace.',
                    },
                    {
                      q: 'How do I claim KAWSAY?',
                      a: 'Go to the KAWSAY page, find your Guardian in the "My Guardians" tab, and click "Claim". KAWSAY accumulates automatically.',
                    },
                    {
                      q: 'What happens if I don\'t claim for a long time?',
                      a: 'After 30 days of inactivity, unclaimed KAWSAY starts to decay at 1% per day. Claim regularly to avoid this.',
                    },
                    {
                      q: 'Can my Guardian die?',
                      a: 'No, Guardians are immortal. However, they can be "cursed" through breeding, which gives them unique (sometimes negative) traits.',
                    },
                    {
                      q: 'How many Guardians can I own?',
                      a: 'There\'s no limit! You can own as many Guardians as you want. Each one generates KAWSAY independently.',
                    },
                  ].map((faq, i) => (
                    <div key={i} className="bg-[#1a1a24] border border-white/10 rounded-xl p-5">
                      <h3 className="font-bold mb-2">{faq.q}</h3>
                      <p className="text-gray-400">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Footer */}
              <div className="pt-8 border-t border-white/10 text-center text-gray-500 text-sm">
                <p>Pachamama Protocol © 2025 - Built on SUI Network</p>
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  )
}

// Helper component
function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="bg-[#1a1a24] border border-white/10 rounded-xl p-5 text-center">
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="font-bold mb-1">{title}</h3>
      <p className="text-sm text-gray-400">{description}</p>
    </div>
  )
}
