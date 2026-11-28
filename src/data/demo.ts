import type { Repos } from './repo'
import type { Item, Cal, CalEvent } from '../shared/types'
import { uid } from '../shared/types'
import { BRAND } from '../brand'

const DAY = 86400000
function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

type N = { w: string; t: string; tags: string[]; made: number; edit: number; body: string; pin?: boolean }
// made / edit = days ago
const NOTES = (): N[] => [
  { w: 'Biology', t: 'Welcome to ' + BRAND.name, tags: ['guide'], made: 1095, edit: 3, pin: true, body: BRAND.name + ' keeps your notes, tasks, files and focus time in one calm place.\n\n## The basics\n\n- Write in **Markdown**. Link notes with double brackets, like [[Cell respiration]].\n- `Ctrl K` searches everything. `Ctrl N` captures a thought from anywhere.\n- Drop a PDF onto a note to attach it. It opens in the built-in viewer.\n- Start a timer from any note or task to see where your study time goes.\n\n> This is demo content, three years of a made-up student. Clear it from Home whenever you like.' },
  { w: 'Biology', t: 'Cell respiration', tags: ['lecture', 'metabolism'], made: 420, edit: 5, body: '> [!warn] Exam favourite\n> Count **net** ATP per glucose, not gross. Most lost marks come from this.\n\nGlucose is oxidised in three linked stages. Each one feeds the next.\n\n## Stages\n\n1. **Glycolysis** in the cytoplasm: glucose to 2 pyruvate, net 2 ATP, 2 NADH.\n2. **Link reaction + Krebs cycle** in the matrix: acetyl-CoA is oxidised, giving NADH, FADH2 and CO2.\n3. **Electron transport chain** on the inner membrane: about 26 to 28 ATP per glucose.\n\n## Remember\n\n- Oxygen is the final electron acceptor. Without it, cells fall back to fermentation (lactate in muscle, ethanol in yeast).\n- Chemiosmosis: the proton gradient drives ATP synthase. Same idea as [[Photosynthesis]] in reverse.\n- Respiratory quotient: RQ = CO2 produced / O2 used. Glucose 1.0, fats about 0.7.\n\n| Stage | Location | Net ATP |\n| --- | --- | --- |\n| Glycolysis | Cytoplasm | 2 |\n| Krebs | Matrix | 2 |\n| ETC | Inner membrane | ~26 |\n\nPast paper trap: ΔG for ATP hydrolysis is about -30.5 kJ/mol, see [[Thermochemistry and Hess law]].' },
  { w: 'Biology', t: 'Photosynthesis', tags: ['lecture', 'metabolism'], made: 400, edit: 60, body: 'Overall: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂\n\n## Light reactions (thylakoid)\n\n- Photosystem II splits water, releasing O₂ and electrons.\n- Electrons pass down a chain to photosystem I, pumping H⁺ into the thylakoid lumen.\n- ATP synthase makes ATP, NADP⁺ reductase makes NADPH.\n\n## Calvin cycle (stroma)\n\n1. Carbon fixation: RuBisCO attaches CO₂ to RuBP.\n2. Reduction: 3-PGA to G3P using ATP and NADPH.\n3. Regeneration of RuBP. Three turns give one net G3P.\n\nLimiting factors: light, CO₂, temperature. C4 plants avoid photorespiration by separating fixation in space. Compare with [[Cell respiration]].' },
  { w: 'Biology', t: 'Mitosis vs meiosis', tags: ['lecture', 'genetics'], made: 700, edit: 150, body: 'Mitosis: one division, two identical diploid cells (growth, repair).\nMeiosis: two divisions, four haploid cells (gametes).\n\n| | Mitosis | Meiosis |\n| --- | --- | --- |\n| Divisions | 1 | 2 |\n| Daughter cells | 2, identical | 4, different |\n| Crossing over | No | Prophase I |\n| Chromosome number | 2n to 2n | 2n to n |\n\nVariation comes from crossing over and independent assortment: 2²³ combinations from assortment alone in humans.\n\nQuestion for office hours (answered in week 6): non-disjunction in meiosis I vs II gives different trisomy patterns.' },
  { w: 'Biology', t: 'DNA replication', tags: ['lecture', 'genetics'], made: 690, edit: 300, body: 'Semi-conservative (Meselson and Stahl, ¹⁵N/¹⁴N density gradient).\n\n- Helicase unwinds, single-strand binding proteins stabilise.\n- Primase lays an RNA primer. DNA polymerase III extends 5′ to 3′.\n- Leading strand is continuous, lagging strand is made as Okazaki fragments, joined by ligase.\n- Polymerase I removes primers.\n\nError rate about 1 in 10⁹ after proofreading. Mismatch repair catches the rest. See [[Protein synthesis]] for what the code does next.' },
  { w: 'Biology', t: 'Protein synthesis', tags: ['lecture', 'genetics'], made: 640, edit: 280, body: 'Transcription (nucleus): RNA polymerase reads the template strand 3′ to 5′, mRNA grows 5′ to 3′. Eukaryotes splice out introns.\n\nTranslation (ribosome): tRNA anticodon pairs with the mRNA codon. Start codon AUG, stops UAA, UAG, UGA.\n\n- 64 codons, 20 amino acids: the code is degenerate, not ambiguous.\n- Wobble at the third base explains why fewer than 61 tRNAs are enough.\n\nWorked example: template 3′-TAC GGA-5′ gives mRNA 5′-AUG CCU-3′, Met-Pro.' },
  { w: 'Biology', t: 'Enzyme kinetics', tags: ['lecture', 'metabolism'], made: 380, edit: 90, body: 'Michaelis-Menten: v = Vmax[S] / (Km + [S])\n\n- Km is the substrate concentration at half Vmax. Low Km means high affinity.\n- Lineweaver-Burk: 1/v = (Km/Vmax)(1/[S]) + 1/Vmax. Intercepts give 1/Vmax and -1/Km.\n\n| Inhibitor | Vmax | Km |\n| --- | --- | --- |\n| Competitive | same | up |\n| Non-competitive | down | same |\n| Uncompetitive | down | down |\n\nTemperature and pH change shape of the active site. Linked to the equilibrium ideas in [[Chemical equilibrium]].' },
  { w: 'Physics', t: 'Kinematics basics', tags: ['class'], made: 1080, edit: 700, body: 'Constant acceleration:\n\n- v = u + at\n- s = ut + ½at²\n- v² = u² + 2as\n\nProjectile: horizontal velocity is constant, vertical is free fall. Range R = u² sin 2θ / g, maximum at 45°.\n\n(First-year note. Newer version of this idea is in [[Rotational motion]].)' },
  { w: 'Physics', t: 'Work, energy and power', tags: ['lecture', 'mechanics'], made: 560, edit: 200, body: 'Work-energy theorem: W_net = ΔK. For a variable force, W = ∫F·dx.\n\n- Potential energy of a spring: ½kx²\n- Gravitational near the surface: mgh\n- Power P = F·v = dW/dt\n\nConservative force: work depends only on endpoints, F = -dU/dx.\n\nCollisions: momentum is always conserved, kinetic energy only in elastic ones. Coefficient of restitution e = (v₂ - v₁)/(u₁ - u₂).' },
  { w: 'Physics', t: 'Rotational motion', tags: ['lecture', 'mechanics'], made: 300, edit: 6, body: 'Torque is the rotational cousin of force: **τ = r × F**.\n\n## Key results\n\n- Newton for rotation: τ = Iα\n- Rotational kinetic energy: ½Iω²\n- Angular momentum: L = Iω, conserved when net external torque is zero\n- Rolling without slipping: v = ωR, total KE = ½Mv²(1 + k²/R²)\n\n| Shape | I about centre |\n| --- | --- |\n| Ring | MR² |\n| Solid disc | ½MR² |\n| Solid sphere | ⅖MR² |\n| Rod (centre) | ML²/12 |\n\nParallel axis theorem: I = I_cm + Md². Perpendicular axis (flat bodies): I_z = I_x + I_y.\n\nA disc beats a ring down an incline because more of its energy goes into translation. Practice in [[Mechanics problem log]]. Energy ideas from [[Work, energy and power]].' },
  { w: 'Physics', t: 'Mechanics problem log', tags: ['practice', 'exam'], made: 280, edit: 30, body: 'Mistakes worth remembering.\n\n| Topic | Mistake | Fix |\n| --- | --- | --- |\n| Friction | Wrong sign of f | Draw motion direction first |\n| Energy | Forgot rotational KE | Add ½Iω² |\n| Torque | Wrong lever arm | Use perpendicular distance |\n| Collisions | Used energy in an inelastic one | Momentum only |\n\n> [!accent] Rule of thumb\n> Choose forces or energy before writing any equation. ==Never mix them mid-solution.==\n\n- [x] Redo the inclined plane with friction\n- [ ] Energy method for the pulley problem\n- [ ] Rolling disc with a hanging mass, see [[Rotational motion]]' },
  { w: 'Physics', t: 'Simple harmonic motion', tags: ['lecture', 'waves'], made: 470, edit: 140, body: 'Defining equation: a = -ω²x, so x = A sin(ωt + φ).\n\n- Spring-mass: ω = √(k/m), T = 2π√(m/k)\n- Simple pendulum (small angles): T = 2π√(L/g)\n- Energy: E = ½kA², exchanged between KE and PE twice per cycle\n\nDamped: amplitude falls as e^(-bt/2m). Resonance when the driving frequency equals ω₀.\n\nSame maths shows up in [[Electromagnetic induction]] (LC circuits).' },
  { w: 'Physics', t: 'Gravitation and orbits', tags: ['lecture', 'mechanics'], made: 430, edit: 120, body: 'F = Gm₁m₂/r². Field at the surface g = GM/R² ≈ 9.8 m/s².\n\n- Orbital speed: v = √(GM/r)\n- Escape speed: v = √(2GM/R) ≈ 11.2 km/s for Earth\n- Kepler III: T² ∝ r³\n- Energy of a circular orbit: E = -GMm/2r\n\nGeostationary orbit: T = 24 h, r ≈ 42,200 km from Earth\'s centre.' },
  { w: 'Physics', t: 'Electrostatics and Gauss law', tags: ['lecture', 'fields'], made: 350, edit: 110, body: 'Coulomb: F = kq₁q₂/r², k = 1/4πε₀ ≈ 9×10⁹ N·m²/C².\n\nGauss: ∮E·dA = Q_enc/ε₀\n\n| Source | Field |\n| --- | --- |\n| Point charge | kQ/r² |\n| Infinite line (λ) | λ/2πε₀r |\n| Infinite sheet (σ) | σ/2ε₀ |\n| Inside a conductor | 0 |\n\nPotential V = kQ/r, E = -dV/dr. Capacitor energy U = ½CV². Dielectric multiplies C by κ.' },
  { w: 'Physics', t: 'Electromagnetic induction', tags: ['lecture', 'fields'], made: 240, edit: 45, body: 'Faraday: ε = -dΦ/dt, Lenz gives the minus sign (induced current opposes the change).\n\n- Motional emf: ε = Blv\n- Self-inductance: ε = -L dI/dt, energy ½LI²\n- AC: ε = ε₀ sin ωt, RMS = peak/√2\n\nLCR series: Z = √(R² + (ωL - 1/ωC)²), resonance ω₀ = 1/√(LC). Compare [[Simple harmonic motion]].' },
  { w: 'Physics', t: 'Thermodynamics', tags: ['lecture', 'heat'], made: 330, edit: 100, body: '- Zeroth: thermal equilibrium is transitive\n- First: ΔU = Q - W\n- Second: entropy of an isolated system never decreases\n\nIdeal gas: PV = nRT. Isothermal W = nRT ln(V₂/V₁). Adiabatic: PV^γ = const, γ = Cp/Cv.\n\nCarnot efficiency η = 1 - T_c/T_h. No engine between two reservoirs beats it. Entropy links to [[Chemical equilibrium]].' },
  { w: 'Physics', t: 'Wave optics', tags: ['lecture', 'waves'], made: 250, edit: 80, body: 'Young\'s double slit: fringe width β = λD/d. Path difference d sin θ = nλ for bright fringes.\n\nSingle slit: first minimum at a sin θ = λ. Central maximum is twice as wide as the others.\n\nThin film in air: constructive reflection when 2nt = (m + ½)λ. Polarisation: Malus\'s law I = I₀cos²θ, Brewster\'s angle tan θ_B = n.' },
  { w: 'Chemistry', t: 'Mole concept', tags: ['class'], made: 1060, edit: 760, body: '1 mol = 6.022×10²³ particles. n = m/M = N/N_A = V/22.4 L at STP.\n\nLimiting reagent: divide moles by the coefficient, smaller value limits. Percentage yield = actual / theoretical × 100.\n\nMolarity = mol/L, molality = mol/kg solvent.' },
  { w: 'Chemistry', t: 'Periodic trends', tags: ['summary'], made: 900, edit: 100, body: 'Across a period: atomic radius falls, ionisation energy rises, electronegativity rises.\n\nDown a group: the reverse.\n\nExceptions to remember: ionisation energy N > O (half-filled p) and Be > B (filled s).\n\nIsoelectronic ions: more protons means smaller radius, so Mg²⁺ < Na⁺ < F⁻.' },
  { w: 'Chemistry', t: 'SN1 vs SN2', tags: ['lecture', 'organic'], made: 220, edit: 20, body: '**SN2**: one step, backside attack, inversion, rate = k[RX][Nu]. Favoured by primary carbons, strong nucleophiles and polar aprotic solvents (DMSO, acetone).\n\n**SN1**: two steps, carbocation intermediate, racemisation, rate = k[RX]. Favoured by tertiary carbons and polar protic solvents.\n\n| | SN1 | SN2 |\n| --- | --- | --- |\n| Kinetics | 1st order | 2nd order |\n| Substrate | 3° > 2° | CH₃ > 1° > 2° |\n| Stereo | racemic | inversion |\n| Leaving group | good needed | good needed |\n\nCompetes with E1 and E2 when heated or with a bulky base. Revision: [[Exam revision plan]].' },
  { w: 'Chemistry', t: 'Chemical equilibrium', tags: ['lecture', 'physical'], made: 520, edit: 70, body: 'Kc = [C]^c[D]^d / [A]^a[B]^b. Kp = Kc(RT)^Δn.\n\nLe Chatelier: the system shifts to oppose a change.\n\n- Add reactant: shifts right\n- Raise pressure: fewer gas moles\n- Raise temperature: favours the endothermic direction\n- Catalyst: reaches equilibrium faster, K unchanged\n\nΔG° = -RT ln K. Reaction quotient Q < K means the forward reaction proceeds. See [[Thermochemistry and Hess law]].' },
  { w: 'Chemistry', t: 'Thermochemistry and Hess law', tags: ['lecture', 'physical'], made: 510, edit: 130, body: 'Hess: ΔH depends only on initial and final states, so reaction enthalpies add.\n\nΔH°_rxn = ΣΔH_f°(products) - ΣΔH_f°(reactants)\n\nBond enthalpy estimate: ΔH ≈ Σ(bonds broken) - Σ(bonds formed).\n\nΔG = ΔH - TΔS. Spontaneous when ΔG < 0: exothermic with entropy gain is always spontaneous, the other two combinations depend on T.' },
  { w: 'Chemistry', t: 'Electrochemistry', tags: ['lecture', 'physical'], made: 200, edit: 50, body: 'E°_cell = E°_cathode - E°_anode. ΔG° = -nFE°, F = 96,485 C/mol.\n\nNernst: E = E° - (0.0592/n) log Q at 298 K.\n\nFaraday\'s law of electrolysis: m = (M·I·t)/(nF).\n\nConcentration cell: E° = 0 but E ≠ 0 until the concentrations equalise. Ties into [[Chemical equilibrium]] through E° = (0.0592/n) log K.' },
  { w: 'Chemistry', t: 'Buffers and pH', tags: ['lecture', 'physical'], made: 190, edit: 60, body: 'Henderson-Hasselbalch: pH = pKa + log([A⁻]/[HA]).\n\nBest buffering when pH is within 1 of pKa. Buffer capacity grows with concentration.\n\nTitration of a weak acid with a strong base: pH at half-equivalence equals pKa. Equivalence point is above 7.\n\nKw = 10⁻¹⁴ at 25 °C, so pKa + pKb = 14 for a conjugate pair.' },
  { w: 'Mathematics', t: 'Limits and continuity', tags: ['class'], made: 1050, edit: 800, body: 'lim x→0 sin x / x = 1. lim x→∞ (1 + 1/x)^x = e.\n\nContinuous at a if the limit exists and equals f(a). Intermediate value theorem: a continuous function on [a, b] takes every value between f(a) and f(b).' },
  { w: 'Mathematics', t: 'Integration techniques', tags: ['lecture', 'calculus'], made: 600, edit: 180, body: '- Substitution: ∫f(g(x))g\'(x)dx = ∫f(u)du\n- By parts: ∫u dv = uv - ∫v du (choose u by LIATE)\n- Partial fractions for rational functions\n- Trig substitution: √(a² - x²) → x = a sin θ\n\nDefinite integral properties: ∫₀ᵃ f(x)dx = ∫₀ᵃ f(a - x)dx. Useful for symmetric integrals.\n\nSeries link: see [[Differential equations basics]].' },
  { w: 'Mathematics', t: 'Complex numbers', tags: ['lecture', 'algebra'], made: 580, edit: 220, body: 'z = a + bi = r e^{iθ}. De Moivre: (cos θ + i sin θ)ⁿ = cos nθ + i sin nθ.\n\nRoots of unity: z^n = 1 gives z = e^{2πik/n}, spaced evenly on the unit circle and summing to 0.\n\nEuler: e^{iπ} + 1 = 0.' },
  { w: 'Mathematics', t: 'Probability and Bayes', tags: ['lecture', 'statistics'], made: 450, edit: 160, body: 'P(A|B) = P(A∩B)/P(B). Bayes: P(A|B) = P(B|A)P(A) / P(B).\n\nWorked example: disease prevalence 1%, test sensitivity 95%, false positive rate 5%. P(disease | positive) = 0.0095 / (0.0095 + 0.0495) ≈ 16%.\n\nBinomial: mean np, variance np(1-p). Normal approximation when np and n(1-p) are both above 10.' },
  { w: 'Mathematics', t: 'Eigenvalues, intuition', tags: ['lecture', 'linear-algebra'], made: 210, edit: 20, body: 'An eigenvector is a direction a matrix only **stretches**. The eigenvalue is the stretch factor.\n\n- Solve det(A - λI) = 0\n- Trace is the sum of eigenvalues, determinant is the product\n- Symmetric matrices have real eigenvalues and orthogonal eigenvectors\n\nExample: A = [[2, 1], [1, 2]] has λ = 3 (eigenvector (1, 1)) and λ = 1 (eigenvector (1, -1)).\n\nRelated: [[Diagonalisation checklist]]' },
  { w: 'Mathematics', t: 'Diagonalisation checklist', tags: ['exam', 'linear-algebra'], made: 205, edit: 75, body: '1. Find the eigenvalues\n2. Find a basis for each eigenspace\n3. n independent eigenvectors? Then A = PDP⁻¹\n\nPowers: Aᵏ = PDᵏP⁻¹. Not diagonalisable when an eigenvalue\'s geometric multiplicity is below its algebraic one (for example [[1, 1], [0, 1]]).\n\nSee [[Eigenvalues, intuition]].' },
  { w: 'Mathematics', t: 'Differential equations basics', tags: ['lecture', 'calculus'], made: 160, edit: 35, body: 'First order linear: y\' + p(x)y = q(x), integrating factor μ = e^{∫p dx}.\n\nSeparable: dy/g(y) = f(x) dx.\n\nSecond order constant coefficients: ay\'\' + by\' + cy = 0, characteristic equation ar² + br + c = 0. Real roots give exponentials, complex roots a ± bi give e^{ax}(cos bx, sin bx). Same equation as [[Simple harmonic motion]].' },
  { w: 'Personal', t: 'How I study', tags: ['method'], made: 800, edit: 14, body: '1. **Retrieve before re-reading.** Close the notes and write what I remember.\n2. **Space it.** Cards come back at 1, 3, 7, 21 days (the app does this).\n3. **Interleave subjects** within a day.\n4. **Log mistakes**, not just answers. See [[Error log method]].\n5. Three focus blocks of 50 minutes, a real break between each.\n\nWhat did not work: highlighting, rewriting notes neatly, studying past 11 pm.' },
  { w: 'Personal', t: 'Error log method', tags: ['method'], made: 780, edit: 40, body: 'After every problem set or paper, one row per lost mark.\n\n| Date | Topic | Cause | Fix |\n| --- | --- | --- | --- |\n| Mock 3 | Torque | Sign error | Draw axes first |\n| Mock 3 | SN1 | Mixed up solvent effect | Protic stabilises ions |\n| Paper 2 | Bayes | Used P(B|A) as P(A|B) | Write the tree |\n\nCauses fall into four buckets: concept gap, careless, time, misread. Most were careless. Details in [[Mechanics problem log]].' },
  { w: 'Personal', t: 'Semester 5 retrospective', tags: ['retro'], made: 60, edit: 50, body: 'Best: kept a 90-day streak, 3 blocks a day on weekdays.\nWorst: skipped sleep before the Chemistry midterm and lost marks on easy questions.\n\nChange for next semester:\n\n- Past papers weekly from week 6, not week 10\n- Hard subject first, before lunch\n- One full rest day, no guilt' },
  { w: 'Personal', t: 'Semester 3 retrospective', tags: ['retro'], made: 420, edit: 410, body: 'Too many subjects at once. Spent 40% of time on the one I enjoy and it showed in the other grades.\n\nFix: weekly time budget per subject, check it on Sunday.' },
  { w: 'Personal', t: 'Reading list', tags: ['personal'], made: 600, edit: 200, body: '- Thinking, Fast and Slow (done)\n- A Mind for Numbers (done, notes in [[How I study]])\n- The Pragmatic Programmer\n- Feynman Lectures, vol. 1 (chapters 1 to 12)' },
  { w: 'Biology', t: 'Exam revision plan', tags: ['exam', 'planning'], made: 18, edit: 2, body: 'Finals in about two weeks. Three focus blocks a day, 50 minutes each.\n\n- [x] Week 1: metabolism ([[Cell respiration]], [[Photosynthesis]])\n- [ ] Week 2: genetics problem sets ([[DNA replication]], [[Protein synthesis]])\n- [ ] Past papers, timed\n- [ ] Revisit the error log: [[Error log method]]\n\nTrack each block with the timer so the weekly totals are honest.' },
]

const FIRST = ['Problem set', 'Lab report', 'Quiz prep', 'Past paper', 'Flashcards', 'Reading', 'Worksheet']
const SUBJ: Record<string, string[]> = {
  Physics: ['Kinematics', 'Dynamics', 'Rotational motion', 'Gravitation', 'SHM', 'Electrostatics', 'Thermodynamics', 'Optics'],
  Chemistry: ['Mole concept', 'Equilibrium', 'Thermochemistry', 'Organic reactions', 'Electrochemistry', 'Periodic table'],
  Biology: ['Cell respiration', 'Genetics', 'Enzymes', 'Photosynthesis', 'Ecology'],
  Mathematics: ['Integration', 'Linear algebra', 'Probability', 'Complex numbers', 'Series'],
}
const REFLECT = [
  'Hard session but the idea clicked near the end.', 'Distracted early, better after a walk.', 'Slow progress. Need to redo this chapter tomorrow.',
  'Past paper timing was tight, finished with two minutes left.', 'Good focus. Phone in the other room helped.', 'Errors were all careless. Slow down on signs.',
  'Explained it out loud to myself and found the gap.', 'Short day, exams next week.', 'Tired, kept it to two blocks.', 'Cards felt easy today, intervals are working.',
]

export async function buildDemo(r: Repos) {
  const now = Date.now(), R = rng(20260101)
  const at = (d: number, h = 9) => { const t = new Date(now + d * DAY); t.setHours(h, 0, 0, 0); return t.getTime() }
  const wingDefs: [string, string][] = [['Biology', '#6f8ccf'], ['Mathematics', '#5fa3a0'], ['Physics', '#9a88c4'], ['Chemistry', '#c9795f'], ['Personal', '#b59a5e']]
  const wings: Record<string, string> = {}
  for (const [n, c] of wingDefs) wings[n] = (await r.wings.create(n, c)).id
  const mkCal = (name: string, color: string): Cal => ({ id: uid(), name, color, updatedAt: now, deletedAt: null })
  const cS = mkCal('School', '#7892cc'), cT = mkCal('Tuition', '#9a88c4'), cE = mkCal('Exams', '#c9695a'), cP = mkCal('Personal', '#6fa593')
  await r.db.cals.bulkAdd([cS, cT, cE, cP])

  // events: timetable for 12 past weeks and 3 coming, past exams for six semesters, an exam ahead
  const wk0 = (() => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime() - d.getDay() * DAY })()
  const evs: CalEvent[] = []
  const ev = (title: string, start: number, mins: number, c: Cal, allDay = false) => evs.push({ id: 'sample-' + uid(), title, start, end: start + mins * 60000, allDay, calId: c.id, updatedAt: now, deletedAt: null })
  for (let w = -12; w <= 3; w++) {
    const base = wk0 + w * 7 * DAY
    for (const d of [1, 2, 3, 4, 5]) {
      ev('Physics lecture', base + d * DAY + (d % 2 ? 9 : 10) * 3600000, 60, cS)
      ev(d % 2 ? 'Chemistry lab' : 'Maths class', base + d * DAY + 13 * 3600000, 90, cS)
    }
    ev('Maths tuition', base + 2 * DAY + 18 * 3600000, 90, cT); ev('Physics tuition', base + 4 * DAY + 18 * 3600000, 90, cT)
    ev('Gym', base + 1 * DAY + 7 * 3600000, 60, cP); ev('Gym', base + 3 * DAY + 7 * 3600000, 60, cP); ev('Family dinner', base + 6 * DAY + 19.5 * 3600000, 120, cP)
    if (w < 0) ev('Weekly review', base + 0 * DAY + 20 * 3600000, 45, cP)
  }
  ev('Sunday mock test', wk0 + 0 * DAY + 10 * 3600000, 180, cE); ev('Chapter test: Mechanics', wk0 + 3 * DAY + 15.5 * 3600000, 60, cE)
  const examNames = ['Physics', 'Chemistry', 'Biology', 'Mathematics']
  for (const [ago, tag] of [[1020, 'Midterm'], [950, 'Final'], [840, 'Midterm'], [770, 'Final'], [660, 'Midterm'], [590, 'Final'], [480, 'Midterm'], [405, 'Final'], [300, 'Midterm'], [225, 'Final'], [120, 'Midterm'], [48, 'Final']] as [number, string][]) {
    examNames.forEach((n, i) => ev(`${tag}: ${n}`, at(-ago + i * 2, 10), 180, cE))
  }
  examNames.forEach((n, i) => ev(`Final: ${n}`, at(12 + i * 2, 10), 180, cE))
  ev('Results day', at(-40, 0), 1440, cE, true)
  await r.db.events.bulkAdd(evs)

  // notes
  const items: Item[] = []
  const put = (type: 'note' | 'task' | 'goal', title: string, w: string, o: Partial<Item>, made: number, edit: number) => {
    const createdAt = now - made * DAY, updatedAt = now - edit * DAY
    items.push({ id: uid(), wingId: wings[w], type, title, body: '', data: { sample: true }, tags: [], status: 'open', pinned: false, dueAt: null, parentId: null, createdAt, updatedAt, deletedAt: null, ...o })
  }
  for (const n of NOTES()) put('note', n.t, n.w, { body: n.body, tags: n.tags, pinned: !!n.pin }, n.made, n.edit)

  // daily notes across three years, about one every week, plus the latest few days
  const topics = Object.keys(SUBJ)
  const days = new Set<number>([0, 1, 2, 3, 4, 6, 9])
  for (let d = 10; d < 1090; d += 3 + Math.floor(R() * 7)) days.add(d)
  for (const d of days) {
    const dt = new Date(now - d * DAY), key = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    const sub = topics[Math.floor(R() * topics.length)], chap = SUBJ[sub][Math.floor(R() * SUBJ[sub].length)], f = FIRST[Math.floor(R() * FIRST.length)]
    const body = `## Plan\n- ${f}: ${sub}, ${chap}\n- One block of ${topics[Math.floor(R() * topics.length)]}\n\n## Notes\n${REFLECT[Math.floor(R() * REFLECT.length)]}`
    put('note', dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + (d > 330 ? ', ' + dt.getFullYear() : ''), 'Personal', { tags: ['daily'], body, data: { sample: true, daily: key } }, d, d)
  }

  // task history: about 200 done over three years, a handful open now
  const doneTitle = (i: number) => {
    const sub = topics[i % topics.length], chap = SUBJ[sub][Math.floor(R() * SUBJ[sub].length)], f = FIRST[Math.floor(R() * FIRST.length)]
    if (f === 'Past paper') return `Past paper: ${sub}, ${2022 + Math.floor(R() * 4)} paper ${1 + Math.floor(R() * 2)} (${55 + Math.floor(R() * 40)}%)`
    if (f === 'Problem set') return `Problem set ${1 + Math.floor(R() * 12)}: ${chap}`
    if (f === 'Lab report') return `Lab report: ${chap}`
    return `${f}: ${chap}`
  }
  for (let i = 0; i < 200; i++) {
    const d = 3 + Math.floor((i / 200) * 1085) + Math.floor(R() * 4)
    const sub = topics[i % topics.length]
    put('task', doneTitle(i), sub, { status: 'done', dueAt: now - d * DAY, tags: [d > 600 ? 'class' : (d > 300 ? 'homework' : 'practice')] }, d + 4, d)
  }
  const open: [string, string, number, string[]][] = [
    ['Solve 20 rotation problems', 'Physics', 0, ['practice']], ['Finish lab report draft', 'Biology', 0, ['lab']], ['Flashcards: periodic trends', 'Chemistry', 0, ['cards']],
    ['Revise SN1/SN2 reagents', 'Chemistry', 1, ['organic']], ['Review lecture 12 slides', 'Biology', 1, ['lecture']], ['Book library study room', 'Personal', 1, []],
    ['Print formula sheet', 'Personal', 2, []], ['Email professor about office hours', 'Biology', 2, []], ['Physics mock test', 'Physics', 3, ['exam']],
    ['Past paper: Genetics, timed', 'Biology', 4, ['exam']], ['Submit problem set 4', 'Mathematics', -1, ['homework']],
  ]
  for (const [t, w, d, tags] of open) put('task', t, w, { dueAt: at(d, d === 0 ? 20 : 17), tags }, 9, 2)
  const SYL: [string, string, [string, string[]][]][] = [
    ['Biology', 'Biology unit plan', [['Cell biology', ['Membranes and transport', 'Cell respiration', 'Photosynthesis', 'Enzymes']], ['Genetics', ['DNA replication', 'Protein synthesis', 'Inheritance patterns', 'Mutations']], ['Ecology', ['Energy flow', 'Population dynamics', 'Nutrient cycles']]]],
    ['Physics', 'Physics course outline', [['Mechanics', ['Kinematics', 'Dynamics', 'Rotational motion', 'Gravitation']], ['Waves and optics', ['SHM', 'Wave properties', 'Optics']], ['Fields', ['Electrostatics', 'Magnetism']]]],
  ]
  SYL.forEach(([w, title, secs], si) => put('goal', title, w, { data: { sample: true, kind: 'syllabus', sections: secs.map(([name, ts], i) => ({ id: `s${si}${i}`, name, topics: ts.map((t, j) => ({ id: `t${si}${i}${j}`, t, s: ((i + j + si) % 3 === 0 ? 2 : (i + j) % 3 === 1 ? 1 : (i === 0 && j < 2 ? 2 : 0)) })) })) } }, 40, 3))
  const PAPERS: [string, string, number, string, [string, number, number][], string?][] = [
    ['Mock test 1', 'Physics', -56, 'Mock test', [['Physics', 54, 100], ['Chemistry', 61, 100], ['Maths', 48, 100]]],
    ['Mock test 2', 'Physics', -42, 'Mock test', [['Physics', 58, 100], ['Chemistry', 66, 100], ['Maths', 55, 100]]],
    ['Unit test: Thermodynamics', 'Physics', -30, 'Unit test', [['Physics', 31, 40]]],
    ['Mock test 3', 'Physics', -21, 'Mock test', [['Physics', 63, 100], ['Chemistry', 64, 100], ['Maths', 62, 100]], 'Lost marks on rotation questions.'],
    ['Mock test 4', 'Physics', -9, 'Mock test', [['Physics', 71, 100], ['Chemistry', 69, 100], ['Maths', 66, 100]]],
    ['Mock test 5', 'Physics', 6, 'Mock test', []], ['Chemistry unit test', 'Chemistry', 12, 'Unit test', [['Chemistry', null as any, 50]]],
  ]
  PAPERS.forEach(([title, w, d, type, subs, note]) => put('goal', title, w, { data: { sample: true, kind: 'paper', date: at(d, 9), type, subjects: subs.map(([name, score, max]) => ({ name, score, max })), notes: note } }, Math.max(1, -d), Math.max(0, -d - 1)))
  await r.db.items.bulkAdd(items)

  // focus history: three years, long streaks, exam-season swells, a few breaks
  const byWing = (w: string) => items.filter(i => i.type === 'note' && i.wingId === wings[w] && !i.data.daily)
  const entries: any[] = []
  const gaps: [number, number][] = [[900, 886], [735, 722], [560, 552], [410, 398], [262, 255], [150, 142]] // holidays
  for (let d = 1095; d >= 0; d--) {
    if (gaps.some(([a, b]) => d <= a && d >= b)) continue
    const date = new Date(now - d * DAY), dow = date.getDay(), mon = date.getMonth()
    const season = [2, 4, 10, 11].includes(mon) ? 1.5 : [5, 6, 0].includes(mon) ? 0.65 : 1
    const grow = 0.6 + 0.4 * (1 - d / 1095) // more consistent over time
    const p = (dow === 0 ? 0.55 : dow === 6 ? 0.7 : 0.92) * Math.min(1, season * grow + (d < 94 ? 1 : 0))
    if (R() > p && d > 0 && d >= 94) continue
    const n = Math.max(1, Math.round((dow === 0 || dow === 6 ? 2.2 : 2.8) * season * grow + (R() - .5) * 1.6))
    for (let k = 0; k < n; k++) {
      const pool = byWing(wingDefs[Math.floor(R() * 4)][0]).filter(i => i.createdAt <= now - d * DAY)
      const it = pool.length ? pool[Math.floor(R() * pool.length)] : items[0]
      const startH = [8, 11, 15, 19, 21][k % 5] + R() * 0.5, mins = 25 + Math.floor(R() * 70)
      const start = new Date(date); start.setHours(0, 0, 0, 0)
      const s = start.getTime() + startH * 3600000
      if (s + mins * 60000 > now) continue
      entries.push({ id: 'sample-' + d + '-' + k, itemId: it.id, wingId: it.wingId, label: it.title, start: s, end: s + mins * 60000, updatedAt: s })
    }
  }
  await r.db.time.bulkAdd(entries)
}
