import{n as e,t}from"./index-5wt6uIOp.js";var n=864e5;function r(e){return()=>{e|=0,e=e+0x6d2b79f5|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}var i=()=>[{w:`Biology`,t:`Welcome to `+t.name,tags:[`guide`],made:1095,edit:3,pin:!0,body:t.name+` keeps your notes, tasks, files and focus time in one calm place.

## The basics

- Write in **Markdown**. Link notes with double brackets, like [[Cell respiration]].
- \`Ctrl K\` searches everything. \`Ctrl N\` captures a thought from anywhere.
- Drop a PDF onto a note to attach it. It opens in the built-in viewer.
- Start a timer from any note or task to see where your study time goes.

> This is demo content, three years of a made-up student. Clear it from Home whenever you like.`},{w:`Biology`,t:`Cell respiration`,tags:[`lecture`,`metabolism`],made:420,edit:5,body:`> [!warn] Exam favourite
> Count **net** ATP per glucose, not gross. Most lost marks come from this.

Glucose is oxidised in three linked stages. Each one feeds the next.

## Stages

1. **Glycolysis** in the cytoplasm: glucose to 2 pyruvate, net 2 ATP, 2 NADH.
2. **Link reaction + Krebs cycle** in the matrix: acetyl-CoA is oxidised, giving NADH, FADH2 and CO2.
3. **Electron transport chain** on the inner membrane: about 26 to 28 ATP per glucose.

## Remember

- Oxygen is the final electron acceptor. Without it, cells fall back to fermentation (lactate in muscle, ethanol in yeast).
- Chemiosmosis: the proton gradient drives ATP synthase. Same idea as [[Photosynthesis]] in reverse.
- Respiratory quotient: RQ = CO2 produced / O2 used. Glucose 1.0, fats about 0.7.

| Stage | Location | Net ATP |
| --- | --- | --- |
| Glycolysis | Cytoplasm | 2 |
| Krebs | Matrix | 2 |
| ETC | Inner membrane | ~26 |

Past paper trap: ΔG for ATP hydrolysis is about -30.5 kJ/mol, see [[Thermochemistry and Hess law]].`},{w:`Biology`,t:`Photosynthesis`,tags:[`lecture`,`metabolism`],made:400,edit:60,body:`Overall: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂

## Light reactions (thylakoid)

- Photosystem II splits water, releasing O₂ and electrons.
- Electrons pass down a chain to photosystem I, pumping H⁺ into the thylakoid lumen.
- ATP synthase makes ATP, NADP⁺ reductase makes NADPH.

## Calvin cycle (stroma)

1. Carbon fixation: RuBisCO attaches CO₂ to RuBP.
2. Reduction: 3-PGA to G3P using ATP and NADPH.
3. Regeneration of RuBP. Three turns give one net G3P.

Limiting factors: light, CO₂, temperature. C4 plants avoid photorespiration by separating fixation in space. Compare with [[Cell respiration]].`},{w:`Biology`,t:`Mitosis vs meiosis`,tags:[`lecture`,`genetics`],made:700,edit:150,body:`Mitosis: one division, two identical diploid cells (growth, repair).
Meiosis: two divisions, four haploid cells (gametes).

| | Mitosis | Meiosis |
| --- | --- | --- |
| Divisions | 1 | 2 |
| Daughter cells | 2, identical | 4, different |
| Crossing over | No | Prophase I |
| Chromosome number | 2n to 2n | 2n to n |

Variation comes from crossing over and independent assortment: 2²³ combinations from assortment alone in humans.

Question for office hours (answered in week 6): non-disjunction in meiosis I vs II gives different trisomy patterns.`},{w:`Biology`,t:`DNA replication`,tags:[`lecture`,`genetics`],made:690,edit:300,body:`Semi-conservative (Meselson and Stahl, ¹⁵N/¹⁴N density gradient).

- Helicase unwinds, single-strand binding proteins stabilise.
- Primase lays an RNA primer. DNA polymerase III extends 5′ to 3′.
- Leading strand is continuous, lagging strand is made as Okazaki fragments, joined by ligase.
- Polymerase I removes primers.

Error rate about 1 in 10⁹ after proofreading. Mismatch repair catches the rest. See [[Protein synthesis]] for what the code does next.`},{w:`Biology`,t:`Protein synthesis`,tags:[`lecture`,`genetics`],made:640,edit:280,body:`Transcription (nucleus): RNA polymerase reads the template strand 3′ to 5′, mRNA grows 5′ to 3′. Eukaryotes splice out introns.

Translation (ribosome): tRNA anticodon pairs with the mRNA codon. Start codon AUG, stops UAA, UAG, UGA.

- 64 codons, 20 amino acids: the code is degenerate, not ambiguous.
- Wobble at the third base explains why fewer than 61 tRNAs are enough.

Worked example: template 3′-TAC GGA-5′ gives mRNA 5′-AUG CCU-3′, Met-Pro.`},{w:`Biology`,t:`Enzyme kinetics`,tags:[`lecture`,`metabolism`],made:380,edit:90,body:`Michaelis-Menten: v = Vmax[S] / (Km + [S])

- Km is the substrate concentration at half Vmax. Low Km means high affinity.
- Lineweaver-Burk: 1/v = (Km/Vmax)(1/[S]) + 1/Vmax. Intercepts give 1/Vmax and -1/Km.

| Inhibitor | Vmax | Km |
| --- | --- | --- |
| Competitive | same | up |
| Non-competitive | down | same |
| Uncompetitive | down | down |

Temperature and pH change shape of the active site. Linked to the equilibrium ideas in [[Chemical equilibrium]].`},{w:`Physics`,t:`Kinematics basics`,tags:[`class`],made:1080,edit:700,body:`Constant acceleration:

- v = u + at
- s = ut + ½at²
- v² = u² + 2as

Projectile: horizontal velocity is constant, vertical is free fall. Range R = u² sin 2θ / g, maximum at 45°.

(First-year note. Newer version of this idea is in [[Rotational motion]].)`},{w:`Physics`,t:`Work, energy and power`,tags:[`lecture`,`mechanics`],made:560,edit:200,body:`Work-energy theorem: W_net = ΔK. For a variable force, W = ∫F·dx.

- Potential energy of a spring: ½kx²
- Gravitational near the surface: mgh
- Power P = F·v = dW/dt

Conservative force: work depends only on endpoints, F = -dU/dx.

Collisions: momentum is always conserved, kinetic energy only in elastic ones. Coefficient of restitution e = (v₂ - v₁)/(u₁ - u₂).`},{w:`Physics`,t:`Rotational motion`,tags:[`lecture`,`mechanics`],made:300,edit:6,body:`Torque is the rotational cousin of force: **τ = r × F**.

## Key results

- Newton for rotation: τ = Iα
- Rotational kinetic energy: ½Iω²
- Angular momentum: L = Iω, conserved when net external torque is zero
- Rolling without slipping: v = ωR, total KE = ½Mv²(1 + k²/R²)

| Shape | I about centre |
| --- | --- |
| Ring | MR² |
| Solid disc | ½MR² |
| Solid sphere | ⅖MR² |
| Rod (centre) | ML²/12 |

Parallel axis theorem: I = I_cm + Md². Perpendicular axis (flat bodies): I_z = I_x + I_y.

A disc beats a ring down an incline because more of its energy goes into translation. Practice in [[Mechanics problem log]]. Energy ideas from [[Work, energy and power]].`},{w:`Physics`,t:`Mechanics problem log`,tags:[`practice`,`exam`],made:280,edit:30,body:`Mistakes worth remembering.

| Topic | Mistake | Fix |
| --- | --- | --- |
| Friction | Wrong sign of f | Draw motion direction first |
| Energy | Forgot rotational KE | Add ½Iω² |
| Torque | Wrong lever arm | Use perpendicular distance |
| Collisions | Used energy in an inelastic one | Momentum only |

> [!accent] Rule of thumb
> Choose forces or energy before writing any equation. ==Never mix them mid-solution.==

- [x] Redo the inclined plane with friction
- [ ] Energy method for the pulley problem
- [ ] Rolling disc with a hanging mass, see [[Rotational motion]]`},{w:`Physics`,t:`Simple harmonic motion`,tags:[`lecture`,`waves`],made:470,edit:140,body:`Defining equation: a = -ω²x, so x = A sin(ωt + φ).

- Spring-mass: ω = √(k/m), T = 2π√(m/k)
- Simple pendulum (small angles): T = 2π√(L/g)
- Energy: E = ½kA², exchanged between KE and PE twice per cycle

Damped: amplitude falls as e^(-bt/2m). Resonance when the driving frequency equals ω₀.

Same maths shows up in [[Electromagnetic induction]] (LC circuits).`},{w:`Physics`,t:`Gravitation and orbits`,tags:[`lecture`,`mechanics`],made:430,edit:120,body:`F = Gm₁m₂/r². Field at the surface g = GM/R² ≈ 9.8 m/s².

- Orbital speed: v = √(GM/r)
- Escape speed: v = √(2GM/R) ≈ 11.2 km/s for Earth
- Kepler III: T² ∝ r³
- Energy of a circular orbit: E = -GMm/2r

Geostationary orbit: T = 24 h, r ≈ 42,200 km from Earth's centre.`},{w:`Physics`,t:`Electrostatics and Gauss law`,tags:[`lecture`,`fields`],made:350,edit:110,body:`Coulomb: F = kq₁q₂/r², k = 1/4πε₀ ≈ 9×10⁹ N·m²/C².

Gauss: ∮E·dA = Q_enc/ε₀

| Source | Field |
| --- | --- |
| Point charge | kQ/r² |
| Infinite line (λ) | λ/2πε₀r |
| Infinite sheet (σ) | σ/2ε₀ |
| Inside a conductor | 0 |

Potential V = kQ/r, E = -dV/dr. Capacitor energy U = ½CV². Dielectric multiplies C by κ.`},{w:`Physics`,t:`Electromagnetic induction`,tags:[`lecture`,`fields`],made:240,edit:45,body:`Faraday: ε = -dΦ/dt, Lenz gives the minus sign (induced current opposes the change).

- Motional emf: ε = Blv
- Self-inductance: ε = -L dI/dt, energy ½LI²
- AC: ε = ε₀ sin ωt, RMS = peak/√2

LCR series: Z = √(R² + (ωL - 1/ωC)²), resonance ω₀ = 1/√(LC). Compare [[Simple harmonic motion]].`},{w:`Physics`,t:`Thermodynamics`,tags:[`lecture`,`heat`],made:330,edit:100,body:`- Zeroth: thermal equilibrium is transitive
- First: ΔU = Q - W
- Second: entropy of an isolated system never decreases

Ideal gas: PV = nRT. Isothermal W = nRT ln(V₂/V₁). Adiabatic: PV^γ = const, γ = Cp/Cv.

Carnot efficiency η = 1 - T_c/T_h. No engine between two reservoirs beats it. Entropy links to [[Chemical equilibrium]].`},{w:`Physics`,t:`Wave optics`,tags:[`lecture`,`waves`],made:250,edit:80,body:`Young's double slit: fringe width β = λD/d. Path difference d sin θ = nλ for bright fringes.

Single slit: first minimum at a sin θ = λ. Central maximum is twice as wide as the others.

Thin film in air: constructive reflection when 2nt = (m + ½)λ. Polarisation: Malus's law I = I₀cos²θ, Brewster's angle tan θ_B = n.`},{w:`Chemistry`,t:`Mole concept`,tags:[`class`],made:1060,edit:760,body:`1 mol = 6.022×10²³ particles. n = m/M = N/N_A = V/22.4 L at STP.

Limiting reagent: divide moles by the coefficient, smaller value limits. Percentage yield = actual / theoretical × 100.

Molarity = mol/L, molality = mol/kg solvent.`},{w:`Chemistry`,t:`Periodic trends`,tags:[`summary`],made:900,edit:100,body:`Across a period: atomic radius falls, ionisation energy rises, electronegativity rises.

Down a group: the reverse.

Exceptions to remember: ionisation energy N > O (half-filled p) and Be > B (filled s).

Isoelectronic ions: more protons means smaller radius, so Mg²⁺ < Na⁺ < F⁻.`},{w:`Chemistry`,t:`SN1 vs SN2`,tags:[`lecture`,`organic`],made:220,edit:20,body:`**SN2**: one step, backside attack, inversion, rate = k[RX][Nu]. Favoured by primary carbons, strong nucleophiles and polar aprotic solvents (DMSO, acetone).

**SN1**: two steps, carbocation intermediate, racemisation, rate = k[RX]. Favoured by tertiary carbons and polar protic solvents.

| | SN1 | SN2 |
| --- | --- | --- |
| Kinetics | 1st order | 2nd order |
| Substrate | 3° > 2° | CH₃ > 1° > 2° |
| Stereo | racemic | inversion |
| Leaving group | good needed | good needed |

Competes with E1 and E2 when heated or with a bulky base. Revision: [[Exam revision plan]].`},{w:`Chemistry`,t:`Chemical equilibrium`,tags:[`lecture`,`physical`],made:520,edit:70,body:`Kc = [C]^c[D]^d / [A]^a[B]^b. Kp = Kc(RT)^Δn.

Le Chatelier: the system shifts to oppose a change.

- Add reactant: shifts right
- Raise pressure: fewer gas moles
- Raise temperature: favours the endothermic direction
- Catalyst: reaches equilibrium faster, K unchanged

ΔG° = -RT ln K. Reaction quotient Q < K means the forward reaction proceeds. See [[Thermochemistry and Hess law]].`},{w:`Chemistry`,t:`Thermochemistry and Hess law`,tags:[`lecture`,`physical`],made:510,edit:130,body:`Hess: ΔH depends only on initial and final states, so reaction enthalpies add.

ΔH°_rxn = ΣΔH_f°(products) - ΣΔH_f°(reactants)

Bond enthalpy estimate: ΔH ≈ Σ(bonds broken) - Σ(bonds formed).

ΔG = ΔH - TΔS. Spontaneous when ΔG < 0: exothermic with entropy gain is always spontaneous, the other two combinations depend on T.`},{w:`Chemistry`,t:`Electrochemistry`,tags:[`lecture`,`physical`],made:200,edit:50,body:`E°_cell = E°_cathode - E°_anode. ΔG° = -nFE°, F = 96,485 C/mol.

Nernst: E = E° - (0.0592/n) log Q at 298 K.

Faraday's law of electrolysis: m = (M·I·t)/(nF).

Concentration cell: E° = 0 but E ≠ 0 until the concentrations equalise. Ties into [[Chemical equilibrium]] through E° = (0.0592/n) log K.`},{w:`Chemistry`,t:`Buffers and pH`,tags:[`lecture`,`physical`],made:190,edit:60,body:`Henderson-Hasselbalch: pH = pKa + log([A⁻]/[HA]).

Best buffering when pH is within 1 of pKa. Buffer capacity grows with concentration.

Titration of a weak acid with a strong base: pH at half-equivalence equals pKa. Equivalence point is above 7.

Kw = 10⁻¹⁴ at 25 °C, so pKa + pKb = 14 for a conjugate pair.`},{w:`Mathematics`,t:`Limits and continuity`,tags:[`class`],made:1050,edit:800,body:`lim x→0 sin x / x = 1. lim x→∞ (1 + 1/x)^x = e.

Continuous at a if the limit exists and equals f(a). Intermediate value theorem: a continuous function on [a, b] takes every value between f(a) and f(b).`},{w:`Mathematics`,t:`Integration techniques`,tags:[`lecture`,`calculus`],made:600,edit:180,body:`- Substitution: ∫f(g(x))g'(x)dx = ∫f(u)du
- By parts: ∫u dv = uv - ∫v du (choose u by LIATE)
- Partial fractions for rational functions
- Trig substitution: √(a² - x²) → x = a sin θ

Definite integral properties: ∫₀ᵃ f(x)dx = ∫₀ᵃ f(a - x)dx. Useful for symmetric integrals.

Series link: see [[Differential equations basics]].`},{w:`Mathematics`,t:`Complex numbers`,tags:[`lecture`,`algebra`],made:580,edit:220,body:`z = a + bi = r e^{iθ}. De Moivre: (cos θ + i sin θ)ⁿ = cos nθ + i sin nθ.

Roots of unity: z^n = 1 gives z = e^{2πik/n}, spaced evenly on the unit circle and summing to 0.

Euler: e^{iπ} + 1 = 0.`},{w:`Mathematics`,t:`Probability and Bayes`,tags:[`lecture`,`statistics`],made:450,edit:160,body:`P(A|B) = P(A∩B)/P(B). Bayes: P(A|B) = P(B|A)P(A) / P(B).

Worked example: disease prevalence 1%, test sensitivity 95%, false positive rate 5%. P(disease | positive) = 0.0095 / (0.0095 + 0.0495) ≈ 16%.

Binomial: mean np, variance np(1-p). Normal approximation when np and n(1-p) are both above 10.`},{w:`Mathematics`,t:`Eigenvalues, intuition`,tags:[`lecture`,`linear-algebra`],made:210,edit:20,body:`An eigenvector is a direction a matrix only **stretches**. The eigenvalue is the stretch factor.

- Solve det(A - λI) = 0
- Trace is the sum of eigenvalues, determinant is the product
- Symmetric matrices have real eigenvalues and orthogonal eigenvectors

Example: A = [[2, 1], [1, 2]] has λ = 3 (eigenvector (1, 1)) and λ = 1 (eigenvector (1, -1)).

Related: [[Diagonalisation checklist]]`},{w:`Mathematics`,t:`Diagonalisation checklist`,tags:[`exam`,`linear-algebra`],made:205,edit:75,body:`1. Find the eigenvalues
2. Find a basis for each eigenspace
3. n independent eigenvectors? Then A = PDP⁻¹

Powers: Aᵏ = PDᵏP⁻¹. Not diagonalisable when an eigenvalue's geometric multiplicity is below its algebraic one (for example [[1, 1], [0, 1]]).

See [[Eigenvalues, intuition]].`},{w:`Mathematics`,t:`Differential equations basics`,tags:[`lecture`,`calculus`],made:160,edit:35,body:`First order linear: y' + p(x)y = q(x), integrating factor μ = e^{∫p dx}.

Separable: dy/g(y) = f(x) dx.

Second order constant coefficients: ay'' + by' + cy = 0, characteristic equation ar² + br + c = 0. Real roots give exponentials, complex roots a ± bi give e^{ax}(cos bx, sin bx). Same equation as [[Simple harmonic motion]].`},{w:`Personal`,t:`How I study`,tags:[`method`],made:800,edit:14,body:`1. **Retrieve before re-reading.** Close the notes and write what I remember.
2. **Space it.** Cards come back at 1, 3, 7, 21 days (the app does this).
3. **Interleave subjects** within a day.
4. **Log mistakes**, not just answers. See [[Error log method]].
5. Three focus blocks of 50 minutes, a real break between each.

What did not work: highlighting, rewriting notes neatly, studying past 11 pm.`},{w:`Personal`,t:`Error log method`,tags:[`method`],made:780,edit:40,body:`After every problem set or paper, one row per lost mark.

| Date | Topic | Cause | Fix |
| --- | --- | --- | --- |
| Mock 3 | Torque | Sign error | Draw axes first |
| Mock 3 | SN1 | Mixed up solvent effect | Protic stabilises ions |
| Paper 2 | Bayes | Used P(B|A) as P(A|B) | Write the tree |

Causes fall into four buckets: concept gap, careless, time, misread. Most were careless. Details in [[Mechanics problem log]].`},{w:`Personal`,t:`Semester 5 retrospective`,tags:[`retro`],made:60,edit:50,body:`Best: kept a 90-day streak, 3 blocks a day on weekdays.
Worst: skipped sleep before the Chemistry midterm and lost marks on easy questions.

Change for next semester:

- Past papers weekly from week 6, not week 10
- Hard subject first, before lunch
- One full rest day, no guilt`},{w:`Personal`,t:`Semester 3 retrospective`,tags:[`retro`],made:420,edit:410,body:`Too many subjects at once. Spent 40% of time on the one I enjoy and it showed in the other grades.

Fix: weekly time budget per subject, check it on Sunday.`},{w:`Personal`,t:`Reading list`,tags:[`personal`],made:600,edit:200,body:`- Thinking, Fast and Slow (done)
- A Mind for Numbers (done, notes in [[How I study]])
- The Pragmatic Programmer
- Feynman Lectures, vol. 1 (chapters 1 to 12)`},{w:`Biology`,t:`Exam revision plan`,tags:[`exam`,`planning`],made:18,edit:2,body:`Finals in about two weeks. Three focus blocks a day, 50 minutes each.

- [x] Week 1: metabolism ([[Cell respiration]], [[Photosynthesis]])
- [ ] Week 2: genetics problem sets ([[DNA replication]], [[Protein synthesis]])
- [ ] Past papers, timed
- [ ] Revisit the error log: [[Error log method]]

Track each block with the timer so the weekly totals are honest.`}],a=[`Problem set`,`Lab report`,`Quiz prep`,`Past paper`,`Flashcards`,`Reading`,`Worksheet`],o={Physics:[`Kinematics`,`Dynamics`,`Rotational motion`,`Gravitation`,`SHM`,`Electrostatics`,`Thermodynamics`,`Optics`],Chemistry:[`Mole concept`,`Equilibrium`,`Thermochemistry`,`Organic reactions`,`Electrochemistry`,`Periodic table`],Biology:[`Cell respiration`,`Genetics`,`Enzymes`,`Photosynthesis`,`Ecology`],Mathematics:[`Integration`,`Linear algebra`,`Probability`,`Complex numbers`,`Series`]},s=[`Hard session but the idea clicked near the end.`,`Distracted early, better after a walk.`,`Slow progress. Need to redo this chapter tomorrow.`,`Past paper timing was tight, finished with two minutes left.`,`Good focus. Phone in the other room helped.`,`Errors were all careless. Slow down on signs.`,`Explained it out loud to myself and found the gap.`,`Short day, exams next week.`,`Tired, kept it to two blocks.`,`Cards felt easy today, intervals are working.`];async function c(t){let c=Date.now(),l=r(20260101),u=(e,t=9)=>{let r=new Date(c+e*n);return r.setHours(t,0,0,0),r.getTime()},d=[[`Biology`,`#6f8ccf`],[`Mathematics`,`#5fa3a0`],[`Physics`,`#9a88c4`],[`Chemistry`,`#c9795f`],[`Personal`,`#b59a5e`]],f={};for(let[e,n]of d)f[e]=(await t.wings.create(e,n)).id;let p=(t,n)=>({id:e(),name:t,color:n,updatedAt:c,deletedAt:null}),m=p(`School`,`#7892cc`),h=p(`Tuition`,`#9a88c4`),g=p(`Exams`,`#c9695a`),_=p(`Personal`,`#6fa593`);await t.db.cals.bulkAdd([m,h,g,_]);let v=(()=>{let e=new Date(c);return e.setHours(0,0,0,0),e.getTime()-e.getDay()*n})(),y=[],b=(t,n,r,i,a=!1)=>y.push({id:`sample-`+e(),title:t,start:n,end:n+r*6e4,allDay:a,calId:i.id,updatedAt:c,deletedAt:null});for(let e=-12;e<=3;e++){let t=v+e*7*n;for(let e of[1,2,3,4,5])b(`Physics lecture`,t+e*n+(e%2?9:10)*36e5,60,m),b(e%2?`Chemistry lab`:`Maths class`,t+e*n+468e5,90,m);b(`Maths tuition`,t+2*n+648e5,90,h),b(`Physics tuition`,t+4*n+648e5,90,h),b(`Gym`,t+1*n+252e5,60,_),b(`Gym`,t+3*n+252e5,60,_),b(`Family dinner`,t+6*n+702e5,120,_),e<0&&b(`Weekly review`,t+0+72e6,45,_)}b(`Sunday mock test`,v+0+36e6,180,g),b(`Chapter test: Mechanics`,v+3*n+558e5,60,g);let x=[`Physics`,`Chemistry`,`Biology`,`Mathematics`];for(let[e,t]of[[1020,`Midterm`],[950,`Final`],[840,`Midterm`],[770,`Final`],[660,`Midterm`],[590,`Final`],[480,`Midterm`],[405,`Final`],[300,`Midterm`],[225,`Final`],[120,`Midterm`],[48,`Final`]])x.forEach((n,r)=>b(`${t}: ${n}`,u(-e+r*2,10),180,g));x.forEach((e,t)=>b(`Final: ${e}`,u(12+t*2,10),180,g)),b(`Results day`,u(-40,0),1440,g,!0),await t.db.events.bulkAdd(y);let S=[],C=(t,r,i,a,o,s)=>{let l=c-o*n,u=c-s*n;S.push({id:e(),wingId:f[i],type:t,title:r,body:``,data:{sample:!0},tags:[],status:`open`,pinned:!1,dueAt:null,parentId:null,createdAt:l,updatedAt:u,deletedAt:null,...a})};for(let e of i())C(`note`,e.t,e.w,{body:e.body,tags:e.tags,pinned:!!e.pin},e.made,e.edit);let w=Object.keys(o),T=new Set([0,1,2,3,4,6,9]);for(let e=10;e<1090;e+=3+Math.floor(l()*7))T.add(e);for(let e of T){let t=new Date(c-e*n),r=new Date(t.getTime()-t.getTimezoneOffset()*6e4).toISOString().slice(0,10),i=w[Math.floor(l()*w.length)],u=o[i][Math.floor(l()*o[i].length)],d=`## Plan\n- ${a[Math.floor(l()*a.length)]}: ${i}, ${u}\n- One block of ${w[Math.floor(l()*w.length)]}\n\n## Notes\n${s[Math.floor(l()*s.length)]}`;C(`note`,t.toLocaleDateString(`en-US`,{weekday:`long`,month:`long`,day:`numeric`})+(e>330?`, `+t.getFullYear():``),`Personal`,{tags:[`daily`],body:d,data:{sample:!0,daily:r}},e,e)}let E=e=>{let t=w[e%w.length],n=o[t][Math.floor(l()*o[t].length)],r=a[Math.floor(l()*a.length)];return r===`Past paper`?`Past paper: ${t}, ${2022+Math.floor(l()*4)} paper ${1+Math.floor(l()*2)} (${55+Math.floor(l()*40)}%)`:r===`Problem set`?`Problem set ${1+Math.floor(l()*12)}: ${n}`:r===`Lab report`?`Lab report: ${n}`:`${r}: ${n}`};for(let e=0;e<200;e++){let t=3+Math.floor(e/200*1085)+Math.floor(l()*4),r=w[e%w.length];C(`task`,E(e),r,{status:`done`,dueAt:c-t*n,tags:[t>600?`class`:t>300?`homework`:`practice`]},t+4,t)}for(let[e,t,n,r]of[[`Solve 20 rotation problems`,`Physics`,0,[`practice`]],[`Finish lab report draft`,`Biology`,0,[`lab`]],[`Flashcards: periodic trends`,`Chemistry`,0,[`cards`]],[`Revise SN1/SN2 reagents`,`Chemistry`,1,[`organic`]],[`Review lecture 12 slides`,`Biology`,1,[`lecture`]],[`Book library study room`,`Personal`,1,[]],[`Print formula sheet`,`Personal`,2,[]],[`Email professor about office hours`,`Biology`,2,[]],[`Physics mock test`,`Physics`,3,[`exam`]],[`Past paper: Genetics, timed`,`Biology`,4,[`exam`]],[`Submit problem set 4`,`Mathematics`,-1,[`homework`]]])C(`task`,e,t,{dueAt:u(n,n===0?20:17),tags:r},9,2);[[`Biology`,`Biology unit plan`,[[`Cell biology`,[`Membranes and transport`,`Cell respiration`,`Photosynthesis`,`Enzymes`]],[`Genetics`,[`DNA replication`,`Protein synthesis`,`Inheritance patterns`,`Mutations`]],[`Ecology`,[`Energy flow`,`Population dynamics`,`Nutrient cycles`]]]],[`Physics`,`Physics course outline`,[[`Mechanics`,[`Kinematics`,`Dynamics`,`Rotational motion`,`Gravitation`]],[`Waves and optics`,[`SHM`,`Wave properties`,`Optics`]],[`Fields`,[`Electrostatics`,`Magnetism`]]]]].forEach(([e,t,n],r)=>C(`goal`,t,e,{data:{sample:!0,kind:`syllabus`,sections:n.map(([e,t],n)=>({id:`s${r}${n}`,name:e,topics:t.map((e,t)=>({id:`t${r}${n}${t}`,t:e,s:(n+t+r)%3==0?2:(n+t)%3==1?1:n===0&&t<2?2:0}))}))}},40,3)),[[`Mock test 1`,`Physics`,-56,`Mock test`,[[`Physics`,54,100],[`Chemistry`,61,100],[`Maths`,48,100]]],[`Mock test 2`,`Physics`,-42,`Mock test`,[[`Physics`,58,100],[`Chemistry`,66,100],[`Maths`,55,100]]],[`Unit test: Thermodynamics`,`Physics`,-30,`Unit test`,[[`Physics`,31,40]]],[`Mock test 3`,`Physics`,-21,`Mock test`,[[`Physics`,63,100],[`Chemistry`,64,100],[`Maths`,62,100]],`Lost marks on rotation questions.`],[`Mock test 4`,`Physics`,-9,`Mock test`,[[`Physics`,71,100],[`Chemistry`,69,100],[`Maths`,66,100]]],[`Mock test 5`,`Physics`,6,`Mock test`,[]],[`Chemistry unit test`,`Chemistry`,12,`Unit test`,[[`Chemistry`,null,50]]]].forEach(([e,t,n,r,i,a])=>C(`goal`,e,t,{data:{sample:!0,kind:`paper`,date:u(n,9),type:r,subjects:i.map(([e,t,n])=>({name:e,score:t,max:n})),notes:a}},Math.max(1,-n),Math.max(0,-n-1))),await t.db.items.bulkAdd(S);let D=e=>S.filter(t=>t.type===`note`&&t.wingId===f[e]&&!t.data.daily),O=[],k=[[900,886],[735,722],[560,552],[410,398],[262,255],[150,142]];for(let e=1095;e>=0;e--){if(k.some(([t,n])=>e<=t&&e>=n))continue;let t=new Date(c-e*n),r=t.getDay(),i=t.getMonth(),a=[2,4,10,11].includes(i)?1.5:[5,6,0].includes(i)?.65:1,o=.6+.4*(1-e/1095),s=(r===0?.55:r===6?.7:.92)*Math.min(1,a*o+ +(e<94));if(l()>s&&e>0&&e>=94)continue;let u=Math.max(1,Math.round((r===0||r===6?2.2:2.8)*a*o+(l()-.5)*1.6));for(let r=0;r<u;r++){let i=D(d[Math.floor(l()*4)][0]).filter(t=>t.createdAt<=c-e*n),a=i.length?i[Math.floor(l()*i.length)]:S[0],o=[8,11,15,19,21][r%5]+l()*.5,s=25+Math.floor(l()*70),u=new Date(t);u.setHours(0,0,0,0);let f=u.getTime()+o*36e5;f+s*6e4>c||O.push({id:`sample-`+e+`-`+r,itemId:a.id,wingId:a.wingId,label:a.title,start:f,end:f+s*6e4,updatedAt:f})}}await t.db.time.bulkAdd(O)}export{c as buildDemo};