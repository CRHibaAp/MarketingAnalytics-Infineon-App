import { useState, useEffect, useRef } from 'react';
import {
    Cpu,
    LayoutDashboard,
    Compass,
    Mic,
    Sword,
    BookOpen,
    CheckCircle,
    Zap,
    BarChart3,
    PlayCircle,
    StopCircle,
    AlertCircle,
    DollarSign,
    UserPlus,
    AlertTriangle,
    HelpCircle,
    Target,
    Activity,
    Search,
    ArrowRight,
    X,
    Filter,
    ArrowLeft,
    Loader,
    ExternalLink,
    Eye,
    Info,
    Users
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import LeadGenSuggestions from './LeadGenSuggestions';
import './LeadGenAssistant.css';

const products = [
    {
        id: 'aurix',
        name: 'AURIX™ TriCore Microcontroller',
        category: 'MCU',
        description: 'Safety-focused multi-core microcontroller family for automotive domain controllers and ADAS.',
        fitTags: ['automotive', 'ASIL-D', 'ADAS', 'real-time'],
        benefits: 'Designed for safety-critical systems with lockstep cores and comprehensive toolchain support.',
        price: '$$$',
        url: 'https://www.infineon.com/cms/en/product/microcontroller/aurix/'
    },
    {
        id: 'xmc4000',
        name: 'XMC4000 Series',
        category: 'MCU',
        description: '32-bit ARM Cortex-M microcontrollers optimized for industrial control and motor management.',
        fitTags: ['industrial', 'motor-control', 'power-electronics'],
        benefits: 'High efficiency for motor drives and industrial automation applications.',
        price: '$$',
        url: 'https://www.infineon.com/cms/en/product/microcontroller/32-bit-microcontroller/'
    },
    {
        id: 'coolmos',
        name: 'CoolMOS™ MOSFET',
        category: 'Power',
        description: 'High-efficiency superjunction MOSFET technology for power supplies and converters.',
        fitTags: ['smps', 'power-supply', 'ev-charger'],
        benefits: 'Lower switching loss and improved thermal performance for compact power designs.',
        price: '$$',
        url: 'https://www.infineon.com/cms/en/product/power/mosfet/'
    },
    {
        id: 'igbt7',
        name: 'IGBT7',
        category: 'Power',
        description: 'Next-generation IGBT family for EV traction inverters and industrial drives.',
        fitTags: ['ev', 'traction', 'high-voltage'],
        benefits: 'Improved conduction and switching characteristics for high-power systems.',
        price: '$$$$',
        url: 'https://www.infineon.com/cms/en/product/power/igbt/'
    },
    {
        id: 'sic-modules',
        name: 'SiC Power Modules',
        category: 'Power',
        description: 'Silicon Carbide (SiC) MOSFET modules for high-efficiency chargers and inverters.',
        fitTags: ['sic', 'ev', 'charging', 'high-efficiency'],
        benefits: 'Higher switching frequencies and lower losses for compact and efficient topologies.',
        price: '$$$$',
        url: 'https://www.infineon.com/cms/en/product/power/sic/'
    },
    {
        id: 'optiga-tpm',
        name: 'OPTIGA™ Trust & TPM',
        category: 'Security',
        description: 'Trusted Platform Modules and secure elements for device identity and lifecycle management.',
        fitTags: ['security', 'iot', 'provisioning'],
        benefits: 'Hardware-rooted trust and secure provisioning for connected devices.',
        price: '$$',
        url: 'https://www.infineon.com/cms/en/product/security/'
    },
    {
        id: 'sensors',
        name: 'MEMS & Magnetic Sensors',
        category: 'Sensors',
        description: 'High-performance sensors for automotive and industrial sensing tasks.',
        fitTags: ['sensing', 'position', 'brake-systems'],
        benefits: 'Accurate and robust sensing solutions for demanding environments.',
        price: '$$',
        url: 'https://www.infineon.com/cms/en/product/sensor/'
    },
    {
        id: 'power-modules-dc',
        name: 'Power Modules for Data Centers',
        category: 'Power',
        description: 'High-efficiency power conversion modules tailored for datacenter infrastructure.',
        fitTags: ['datacenter', 'efficiency', 'power-conversion'],
        benefits: 'Improved energy efficiency and power density for hyperscale deployments.',
        price: '$$$',
        url: '#'
    },
    {
        id: 'wireless',
        name: 'Connectivity & Wireless Solutions',
        category: 'Connectivity',
        description: 'Embedded wireless and connectivity components for IoT endpoints.',
        fitTags: ['iot', 'connectivity', 'bluetooth'],
        benefits: 'Low-power connectivity building blocks for smart devices.',
        price: '$$',
        url: '#'
    }
];

const battlecards = [
    {
        id: 'nxp-mcu',
        competitor: 'NXP',
        topic: 'Automotive MCU',
        claim: '"We already standardized on NXP S32 family for our controllers."',
        rebuttal_points: [
            { title: 'Automotive Safety Credentials', text: 'AURIX targets ASIL-D and is proven in numerous production ECUs.' },
            { title: 'Toolchain & Integration', text: 'Infineon offers reference designs, AUTOSAR support, and partner ecosystems for faster integration.' },
        ],
        pricing_intel: 'NXP may offer volume discounts; compare complete system TCO including verification & porting.',
        stakeholder_focus: 'Safety Architects, System Integrators, Head of R&D',
        trap_questions: [
            { question: "Is NXP cheaper at volume?", response: "Volume matters, but rework and verification for safety-critical software can outweigh initial savings." }
        ],
        pivot_questions: [
            "How much of your BOM needs ASIL-D certification?",
            "What is your target time-to-market for the vehicle program?"
        ],
        win_theme: 'Safety-First Domain Control',
        proof_point: 'AURIX widely used across EV traction and powertrain domain controllers.'
    },
    {
        id: 'renesas',
        competitor: 'Renesas',
        topic: 'Mixed-signal MCU & Analog Integration',
        claim: '"Renesas provides integrated analog + MCU options that simplify our board design."',
        rebuttal_points: [
            { title: 'System-Level Efficiency', text: 'Infineon\'s power devices can enable simpler analog front-ends, reducing BOM and thermal complexity.' },
            { title: 'Automotive Roadmap', text: 'Infineon invests in automotive-grade programs and long-term supply commitments.' }
        ],
        pricing_intel: 'Renesas bundles analog IP; evaluate system-level savings vs. performance trade-offs.',
        stakeholder_focus: 'Powertrain Leads, Electronics Architects',
        trap_questions: [
            { question: "Does Infineon have comparable analog integration?", response: "We provide optimized system reference designs to reduce analog complexity." }
        ],
        pivot_questions: [
            "Which part of your system is most sensitive to thermal constraints?",
            "Do you have in-house analog expertise for integration?"
        ],
        win_theme: 'System-Level Efficiency',
        proof_point: 'Multiple OEMs reduced board complexity using Infineon MCUs with integrated power solutions.'
    },
    {
        id: 'st-power',
        competitor: 'STMicroelectronics',
        topic: 'Power & Discrete Devices',
        claim: '"ST has a broad discrete portfolio and global supply chain."',
        rebuttal_points: [
            { title: 'Technology Leadership', text: 'Infineon CoolMOS and SiC modules demonstrate measurable efficiency gains in benchmark topologies.' },
            { title: 'EV & Charger Focus', text: 'Infineon prioritizes SiC & module roadmaps tailored for EV and fast-charging applications.' }
        ],
        pricing_intel: 'ST is competitive on some legacy parts; validate efficiency and module-level benefits for your design.',
        stakeholder_focus: 'Power Electronics Engineers, CTO',
        trap_questions: [
            { question: "Is ST's SiC similar?", response: "Compare system-level loss and module thermal characteristics — small device advantages can scale to system savings." }
        ],
        pivot_questions: [
            "What efficiency target are you trying to reach?",
            "Are you targeting vehicle traction or ultra-fast charging?"
        ],
        win_theme: 'Higher Power Density',
        proof_point: 'Infineon SiC modules adopted by leading EV charger manufacturers.'
    },
    {
        id: 'ti',
        competitor: 'Texas Instruments',
        topic: 'Industrial & Analog',
        claim: '"TI has robust analog and industrial MCUs for motor control."',
        rebuttal_points: [
            { title: 'Performance & Ecosystem', text: 'XMC and AURIX families offer deterministic control and strong partner tooling for motor and drive applications.' },
            { title: 'Power Device Synergy', text: 'Infineon\'s power semiconductors pair tightly with our MCUs for optimized motor drive solutions.' }
        ],
        pricing_intel: 'TI has strong pricing on mixed-signal MCU combos; focus on system-level integration benefits.',
        stakeholder_focus: 'Motor Control Engineers, System Architects',
        trap_questions: [
            { question: "Why choose Infineon over TI for motor control?", response: "Infineon provides combined MCU + power reference designs to minimize board-level tradeoffs." }
        ],
        pivot_questions: [
            "How critical is deterministic real-time performance for your application?",
            "What are your requirements for thermal and EMI performance?"
        ],
        win_theme: 'Deterministic Motor Control',
        proof_point: 'Industrial customers simplified drive stacks using Infineon MCUs plus power modules.'
    },
    {
        id: 'microchip',
        competitor: 'Microchip',
        topic: 'Security & TPM',
        claim: '"Microchip TPMs are widely used and priced competitively."',
        rebuttal_points: [
            { title: 'Lifecycle & Provisioning', text: 'OPTIGA provides lifecycle services and provisioning support tailored for automotive and industrial deployments.' },
            { title: 'Certification & Support', text: 'Infineon emphasizes certification and long-term security services for critical applications.' }
        ],
        pricing_intel: 'Microchip can be cheaper for simple TPM use; enterprise deployments need lifecycle and provisioning services.',
        stakeholder_focus: 'Security Architects, Supply Chain Leads',
        trap_questions: [
            { question: "Why pay more for OPTIGA?", response: "You pay for certified supply-chain security, provisioning services, and long-term support." }
        ],
        pivot_questions: [
            "Do you require secure provisioning and lifecycle management?",
            "Are you operating in air-gapped or safety-critical environments?"
        ],
        win_theme: 'Hardware-rooted Trust',
        proof_point: 'OPTIGA used in industrial gateways and automotive security solutions.'
    }
];

const playbooks = {
    'MCU': {
        questions: [
            {
                id: 'design_goal',
                text: 'Primary constraint for your controller?',
                options: [
                    { label: 'Safety (ASIL-D)', value: 'ASIL-D' },
                    { label: 'Real-time determinism', value: 'real-time' },
                    { label: 'Low power', value: 'low-power' },
                    { label: 'Sensor integration', value: 'sensor-integration' }
                ]
            },
            {
                id: 'target_domain',
                text: 'Target domain for this controller?',
                options: [
                    { label: 'Powertrain / Electric Drive', value: 'powertrain' },
                    { label: 'ADAS / Autonomous', value: 'adas' },
                    { label: 'Industrial Motor Control', value: 'industrial' }
                ]
            }
        ]
    },
    'Power': {
        questions: [
            {
                id: 'power_goal',
                text: 'Primary power design objective?',
                options: [
                    { label: 'EV traction efficiency', value: 'ev-traction' },
                    { label: 'Fast charging', value: 'fast-charging' },
                    { label: 'Datacenter efficiency', value: 'datacenter' }
                ]
            },
            {
                id: 'voltage_level',
                text: 'Voltage domain?',
                options: [
                    { label: 'Up to 48V', value: '48v' },
                    { label: '400V - 800V', value: 'high-voltage' },
                    { label: '1kV+', value: 'ultra-high' }
                ]
            }
        ]
    },
    'Security': {
        questions: [
            {
                id: 'security_focus',
                text: 'Main security concern?',
                options: [
                    { label: 'Secure boot & firmware', value: 'secure-boot' },
                    { label: 'Device identity & provisioning', value: 'provisioning' },
                    { label: 'Runtime integrity', value: 'runtime' }
                ]
            }
        ]
    },
    'Connectivity': {
        questions: [
            {
                id: 'connect_goal',
                text: 'Primary connectivity need?',
                options: [
                    { label: 'Low-power wireless', value: 'low-power' },
                    { label: 'High-throughput', value: 'high-throughput' },
                    { label: 'Edge analytics', value: 'edge-analytics' }
                ]
            }
        ]
    }
};

const cuesBattlecards = {
    'PAIN POINT: EFFICIENCY': {
        title: 'Efficiency & Thermal Management',
        products: ['SiC Power Modules', 'IGBT7'],
        challenge: 'Customer is focused on improving efficiency and reducing thermal footprint in their EV traction inverter.',
        solution_points: [
            {
                title: 'SiC Modules for Higher Efficiency',
                text: 'Silicon Carbide modules enable higher switching frequencies and lower losses, directly addressing thermal concerns while improving overall system efficiency by 2-5%.'
            },
            {
                title: 'Optimized Gate Drivers',
                text: 'Pairing SiC or IGBT7 with our optimized gate driver ICs reduces switching losses and EMI, simplifying thermal design.'
            },
            {
                title: 'System-Level Benefits',
                text: 'Smaller heatsinks, reduced cooling requirements, and higher power density enable more compact inverter designs.'
            }
        ],
        key_questions: [
            'What efficiency target are you trying to reach?',
            'What are your current thermal constraints?',
            'Are you considering 800V architecture?'
        ],
        competitive_angle: 'Infineon leads in SiC adoption for EV traction with proven track record at leading OEMs.',
        next_steps: 'Offer efficiency benchmarking, thermal simulation support, and evaluation modules.'
    },
    'OPPORTUNITY: AURIX': {
        title: 'AURIX for Safety-Critical Controllers',
        products: ['AURIX TriCore Microcontroller'],
        challenge: 'Customer has ASIL-B requirements now with plans to move to ASIL-D for next-generation controllers.',
        solution_points: [
            {
                title: 'ASIL-D Capable Architecture',
                text: 'AURIX is specifically designed for ASIL-D applications with lockstep cores, ECC memory, and comprehensive safety mechanisms built-in.'
            },
            {
                title: 'Future-Proof Investment',
                text: 'Start with ASIL-B now on the same platform you\'ll use for ASIL-D, reducing porting effort and accelerating future program timelines.'
            },
            {
                title: 'Proven Ecosystem',
                text: 'Industry-leading AUTOSAR support, reference designs, and tool partnerships reduce integration risk and time-to-market.'
            }
        ],
        key_questions: [
            'What is your timeline for ASIL-D certification?',
            'Are you planning to consolidate multiple ECUs into domain controllers?',
            'What are your real-time performance requirements?'
        ],
        competitive_angle: 'AURIX is the most widely adopted MCU family for automotive safety-critical applications globally.',
        next_steps: 'Provide ASIL-D migration guide, reference designs, and connect to automotive FAE team.'
    },
    'CROSS-SELL: OPTIGA': {
        title: 'OPTIGA for Secure Provisioning',
        products: ['OPTIGA Trust & TPM'],
        challenge: 'Customer requires secure provisioning and lifecycle management for OTA updates.',
        solution_points: [
            {
                title: 'Hardware-Rooted Security',
                text: 'OPTIGA provides secure boot, device identity, and cryptographic acceleration with isolated secure element architecture.'
            },
            {
                title: 'Lifecycle Management',
                text: 'Built-in provisioning services and certificate management support secure manufacturing and field updates throughout vehicle lifetime.'
            },
            {
                title: 'Automotive-Grade Certification',
                text: 'Pre-certified for automotive security standards, reducing your certification burden and accelerating deployment.'
            }
        ],
        key_questions: [
            'How are you currently managing device provisioning?',
            'Do you need secure storage for cryptographic keys?',
            'What is your OTA update architecture?'
        ],
        competitive_angle: 'Infineon is the market leader in automotive security ICs with proven deployment at scale.',
        next_steps: 'Offer security architecture review, provisioning service demo, and evaluation samples.'
    }
};

const mockConversation = [
    { speaker: 'Seller', text: "Thanks for taking the time. Are you evaluating new components for your EV traction inverter?" },
    { speaker: 'Customer', text: "Yes — we're focused on improving efficiency and reducing thermal footprint." },
    { speaker: 'AI', type: 'cue', title: 'PAIN POINT: EFFICIENCY', content: 'Recommend SiC modules + IGBT7: "Combine SiC modules with optimized gate drivers for higher system efficiency."' },
    { speaker: 'Seller', text: "Do you have ASIL requirements for the controller?" },
    { speaker: 'Customer', text: "Yes, ASIL-B now with plans to move to ASIL-D for next-gen." },
    { speaker: 'AI', type: 'cue', title: 'OPPORTUNITY: AURIX', content: 'Suggest AURIX: "AURIX supports ASIL-D targeted designs and provides deterministic real-time performance."' },
    { speaker: 'Seller', text: "Are you concerned about secure provisioning for OTA updates?" },
    { speaker: 'Customer', text: "Yes — secure provisioning and lifecycle management are must-haves." },
    { speaker: 'AI', type: 'cue', title: 'CROSS-SELL: OPTIGA', content: 'Recommend OPTIGA: "Hardware-rooted trust and provisioning services reduce long-term security risk."' }
];

const NavButton = ({ active, onClick, icon: Icon, label }) => (
    <button onClick={onClick} className={`nav-button ${active ? 'active' : ''}`}>
        <Icon size={20} />
        <span>{label}</span>
    </button>
);

const StatCard = ({ title, value, subtext, icon: Icon }) => (
    <div className="stat-card">
        <div className="stat-card-icon">
            <Icon size={24} />
        </div>
        <div className="stat-card-content">
            <div className="stat-card-title">{title}</div>
            <div className="stat-card-value">{value}</div>
            <div className="stat-card-subtext">{subtext}</div>
        </div>
    </div>
);

const ActionItem = ({ priority, text, type }) => (
    <div className="action-item">
        <div className="action-item-left">
            <div className={`priority-dot priority-${priority.toLowerCase()}`} />
            <span className="action-item-text">{text}</span>
        </div>
        <span className="action-item-badge">{type}</span>
    </div>
);

const Dashboard = () => (
    <div className="sales-dashboard">
        <div className="stats-grid">
            <StatCard title="Pipeline Velocity" value="+18%" subtext="Deals moving faster vs last Q" icon={Zap} />
            <StatCard title="Playbook Usage" value="76%" subtext="Team adherence to guided flows" icon={CheckCircle} />
            <StatCard title="Win Rate" value="41%" subtext="Top products: AURIX" icon={BarChart3} />
        </div>

        <div className="dashboard-grid">
            <div className="dashboard-card actions-card">
                <h3>Recommended Actions (AI Driven)</h3>
                <div className="actions-list">
                    <ActionItem priority="High" text="Send 'EV Traction Case Study' to OEM - Deal Stalled 3 Days" type="Content" />
                    <ActionItem priority="Medium" text="Schedule Power Electronics Deep Dive with Engineering" type="Meeting" />
                    <ActionItem priority="Low" text="Update Q4 Forecast for SiC modules" type="Admin" />
                </div>
            </div>

            <div className="dashboard-card">
                <h3>Recent Wins</h3>
                <div className="wins-list">
                    <div className="win-item">
                        <div className="win-avatar">T</div>
                        <div className="win-details">
                            <div className="win-name">Tier-1 Automotive</div>
                            <div className="win-product">AURIX • $2.1M</div>
                        </div>
                    </div>
                    <div className="win-item">
                        <div className="win-avatar">S</div>
                        <div className="win-details">
                            <div className="win-name">Charger OEM</div>
                            <div className="win-product">SiC Module • $1.4M</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const GuidedSellingWizard = ({ currentDeal, setCurrentDeal, onSuggestionClick }) => {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    const resetFlow = () => {
        setStep(1);
        setCurrentDeal({ segment: null, answers: {}, recommendations: [] });
    };

    const handleSegmentSelect = (segment) => {
        setCurrentDeal({ ...currentDeal, segment, answers: {} });
        setStep(2);
    };

    const handleAnswer = (questionId, value) => {
        const currentAnswers = currentDeal.answers[questionId] || [];
        let newAnswers;
        if (currentAnswers.includes(value)) {
            newAnswers = currentAnswers.filter(item => item !== value);
        } else {
            newAnswers = [...currentAnswers, value];
        }
        const updatedAnswers = { ...currentDeal.answers, [questionId]: newAnswers };
        setCurrentDeal({ ...currentDeal, answers: updatedAnswers });
    };

    const generateRecommendations = () => {
        setLoading(true);
        setTimeout(() => {
            const allSelectedTags = Object.values(currentDeal.answers).flat().map(v => v.toString().toLowerCase());
            const recs = products.filter(p =>
                p.category === currentDeal.segment &&
                p.fitTags.some(tag => allSelectedTags.includes(tag.toString().toLowerCase()))
            );
            const finalRecs = recs.length > 0 ? recs : products.filter(p => p.category === currentDeal.segment).slice(0, 2);
            setCurrentDeal(prev => ({ ...prev, recommendations: finalRecs }));
            setLoading(false);
            setStep(3);
        }, 900);
    };

    const isQuestionAnswered = (questionId) => currentDeal.answers[questionId] && currentDeal.answers[questionId].length > 0;

    const allQuestionsAnswered = () => {
        if (!currentDeal.segment) return false;
        const requiredQuestions = playbooks[currentDeal.segment].questions;
        return requiredQuestions.every(q => isQuestionAnswered(q.id));
    };

    return (
        <div className="wizard-container">
            <LeadGenSuggestions module="guided-sell" onSuggestionClick={onSuggestionClick} />

            <div className="wizard-steps">
                {[1, 2, 3].map((s) => (
                    <div key={s} className="wizard-step-wrapper">
                        <div className={`wizard-step ${step >= s ? 'active' : ''}`}>{s}</div>
                        <span className="wizard-step-label">{s === 1 ? 'Context' : s === 2 ? 'Discovery' : 'Solution'}</span>
                    </div>
                ))}
            </div>

            <div className="wizard-card">
                {step === 1 && (
                    <div className="wizard-content">
                        <h2>Who are you speaking with?</h2>
                        <p className="wizard-subtitle">Select the prospect's primary domain to load the correct Infineon playbook.</p>

                        <div className="segment-grid">
                            {[
                                { id: 'MCU', desc: 'Microcontrollers for automotive & industrial' },
                                { id: 'Power', desc: 'Power semiconductors & modules' },
                                { id: 'Security', desc: 'Device security & provisioning' },
                                { id: 'Connectivity', desc: 'IoT connectivity & wireless' }
                            ].map(option => (
                                <button key={option.id} onClick={() => handleSegmentSelect(option.id)} className="segment-card">
                                    <div className="segment-icon"><Cpu size={32} /></div>
                                    <h3>{option.id}</h3>
                                    <p>{option.desc}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {step === 2 && currentDeal.segment && (
                    <div className="wizard-content">
                        <div className="wizard-badge">{currentDeal.segment} Track</div>
                        <h2>Discovery & Needs Analysis</h2>

                        <div className="questions-list">
                            {playbooks[currentDeal.segment].questions.map(q => (
                                <div key={q.id} className="question-block">
                                    <label className="question-label">{q.text} <span className="question-hint">(Multi-select)</span></label>
                                    <div className="options-grid">
                                        {q.options.map(opt => {
                                            const isSelected = currentDeal.answers[q.id]?.includes(opt.value);
                                            return (
                                                <button
                                                    key={opt.value}
                                                    onClick={() => handleAnswer(q.id, opt.value)}
                                                    className={`option-button ${isSelected ? 'selected' : ''}`}
                                                >
                                                    {isSelected && <CheckCircle size={14} />}
                                                    {opt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="wizard-actions">
                            <button onClick={() => setStep(1)} className="btn-secondary">
                                <ArrowLeft size={18} />
                                Back
                            </button>
                            <button onClick={generateRecommendations} disabled={!allQuestionsAnswered()} className="btn-primary">
                                Generate Solution
                                <ArrowRight size={18} />
                            </button>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="wizard-loading">
                        <div className="spinner"></div>
                        <p>Analyzing inputs against Infineon portfolio...</p>
                    </div>
                )}

                {step === 3 && !loading && (
                    <div className="wizard-results">
                        <div className="results-header">
                            <div>
                                <h2>Recommended Solution Strategy</h2>
                                <p className="results-subtitle">Based on needs: {Object.values(currentDeal.answers).flat().map(a => a.toString().replace('_', ' ')).join(', ')}</p>
                            </div>
                            <button onClick={resetFlow} className="btn-reset">Start Over</button>
                        </div>

                        <div className="results-content">
                            <h3 className="results-section-title">Primary Product Fit</h3>
                            <div className="products-grid">
                                {currentDeal.recommendations.map(prod => (
                                    <div key={prod.id} className="product-card">
                                        <div className="product-icon">
                                            <Cpu size={32} />
                                        </div>
                                        <div className="product-details">
                                            <div className="product-header">
                                                <div>
                                                    <h3>{prod.name}</h3>
                                                    <span className="product-category">{prod.category}</span>
                                                </div>
                                                <span className="product-price">{prod.price}</span>
                                            </div>
                                            <p className="product-description">{prod.description}</p>

                                            <div className="product-benefits">
                                                <div className="benefits-header">
                                                    <CheckCircle size={14} />
                                                    <span>Why this wins</span>
                                                </div>
                                                <p>{prod.benefits}</p>
                                            </div>

                                            <a href={prod.url} target="_blank" rel="noopener noreferrer" className="product-link">
                                                View Official Spec Sheet <ArrowRight size={14} />
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="cross-sell-section">
                                <h3 className="results-section-title">Cross-Sell Opportunity</h3>
                                <div className="cross-sell-card">
                                    <div>
                                        <h4>Add SiC Module?</h4>
                                        <p>Many traction customers evaluating IGBT also qualify SiC modules for higher efficiency.</p>
                                    </div>
                                    <button className="btn-secondary">Add to Quote</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const LiveAssistModule = ({ onSuggestionClick }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [conversationIndex, setConversationIndex] = useState(0);
    const [selectedBattlecard, setSelectedBattlecard] = useState(null);
    const transcriptEndRef = useRef(null);

    useEffect(() => {
        let interval;
        if (isRecording && conversationIndex < mockConversation.length) {
            interval = setInterval(() => {
                const nextItem = mockConversation[conversationIndex];
                if (nextItem.type === 'cue') {
                    setSuggestions(prev => [nextItem, ...prev]);
                } else {
                    setTranscript(prev => [...prev, nextItem]);
                }
                setConversationIndex(prev => prev + 1);
            }, 2000);
        }
        return () => clearInterval(interval);
    }, [isRecording, conversationIndex]);

    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    const toggleRecording = () => {
        if (!isRecording && conversationIndex === mockConversation.length) {
            setTranscript([]);
            setSuggestions([]);
            setConversationIndex(0);
        }
        setIsRecording(!isRecording);
    };

    return (
        <>
            <LeadGenSuggestions module="live-assist" onSuggestionClick={onSuggestionClick} />

            <div className="live-assist-grid">
                <div className="transcript-panel">
                    <div className="panel-header">
                        <div className="panel-header-left">
                            <div className={`recording-indicator ${isRecording ? 'active' : ''}`} />
                            <h3>Live Transcript</h3>
                        </div>
                        <button onClick={toggleRecording} className={`btn-recording ${isRecording ? 'recording' : ''}`}>
                            {isRecording ? <><StopCircle size={18} /> Stop Listening</> : <><PlayCircle size={18} /> Start Call</>}
                        </button>
                    </div>

                    <div className="transcript-content">
                        {transcript.length === 0 && (
                            <div className="transcript-empty">
                                <Mic size={48} />
                                <p>Ready to transcribe. Click "Start Call" to begin simulation.</p>
                            </div>
                        )}

                        {transcript.map((line, idx) => (
                            <div key={idx} className={`transcript-line ${line.speaker === 'Seller' ? 'seller' : 'customer'}`}>
                                <div className="transcript-avatar">
                                    {line.speaker === 'Seller' ? 'YOU' : 'CUST'}
                                </div>
                                <div className="transcript-bubble">
                                    {line.text}
                                </div>
                            </div>
                        ))}

                        <div ref={transcriptEndRef} />
                    </div>
                </div>

                <div className="cues-panel">
                    <div className="panel-header">
                        <Activity size={18} />
                        <h3>Real-time Cues</h3>
                    </div>

                    <div className="cues-content">
                        {suggestions.length === 0 ? (
                            <div className="cues-empty">
                                <p>Listening for keywords...</p>
                                <p className="cues-hint">Infineon product suggestions and battlecards will appear here.</p>
                            </div>
                        ) : (
                            suggestions.map((cue, idx) => (
                                <div key={idx} className="cue-card">
                                    <div className="cue-header">
                                        <span className="cue-title">{cue.title}</span>
                                        <button className="cue-close" onClick={() => setSuggestions(suggestions.filter((_, i) => i !== idx))}>
                                            <X size={14} />
                                        </button>
                                    </div>
                                    <p className="cue-content">{cue.content}</p>
                                    <button
                                        className="btn-cue-action"
                                        onClick={() => setSelectedBattlecard(cuesBattlecards[cue.title])}
                                    >
                                        View Full Battlecard
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {selectedBattlecard && (
                <div className="battlecard-modal-overlay" onClick={() => setSelectedBattlecard(null)}>
                    <div className="battlecard-modal" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setSelectedBattlecard(null)}>
                            <X size={24} />
                        </button>

                        <div className="battlecard-modal-header">
                            <div className="battlecard-modal-icon">
                                <Target size={28} />
                            </div>
                            <div>
                                <h2>{selectedBattlecard.title}</h2>
                                <div className="battlecard-modal-products">
                                    {selectedBattlecard.products.map((prod, idx) => (
                                        <span key={idx} className="product-badge">{prod}</span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="battlecard-modal-content">
                            <div className="challenge-section">
                                <div className="challenge-header">
                                    <AlertCircle size={18} />
                                    <h4>Customer Challenge</h4>
                                </div>
                                <p>{selectedBattlecard.challenge}</p>
                            </div>

                            <div className="solution-section">
                                <h4 className="section-title">Your Solution Approach</h4>
                                <div className="solution-points">
                                    {selectedBattlecard.solution_points.map((point, idx) => (
                                        <div key={idx} className="solution-point">
                                            <div className="solution-number">{idx + 1}</div>
                                            <div>
                                                <h5>{point.title}</h5>
                                                <p>{point.text}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="questions-section">
                                <h4 className="section-title">Key Questions to Ask</h4>
                                <div className="questions-list">
                                    {selectedBattlecard.key_questions.map((q, idx) => (
                                        <div key={idx} className="question-card">
                                            <HelpCircle size={18} />
                                            <p>"{q}"</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="intel-section">
                                <div className="intel-item">
                                    <div className="intel-header">
                                        <Zap size={16} />
                                        <h5>Competitive Angle</h5>
                                    </div>
                                    <p>{selectedBattlecard.competitive_angle}</p>
                                </div>

                                <div className="intel-item">
                                    <div className="intel-header">
                                        <CheckCircle size={16} />
                                        <h5>Next Steps</h5>
                                    </div>
                                    <p>{selectedBattlecard.next_steps}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

const BattlecardsModule = ({ onSuggestionClick }) => {
    const [selectedCard, setSelectedCard] = useState(null);

    return (
        <>
            <LeadGenSuggestions module="battlecards" onSuggestionClick={onSuggestionClick} />

            <div className="battlecards-grid">
                <div className="battlecards-list">
                    <div className="panel-header">
                        <h3>Competitors</h3>
                    </div>
                    <div className="battlecards-scroll">
                        {battlecards.map((card, idx) => (
                            <div
                                key={idx}
                                onClick={() => setSelectedCard(card)}
                                className={`battlecard-item ${selectedCard === card ? 'active' : ''}`}
                            >
                                <div className="battlecard-item-header">
                                    <span className="battlecard-competitor">{card.competitor}</span>
                                    <span className="battlecard-topic">{card.topic}</span>
                                </div>
                                <p className="battlecard-claim">"{card.claim}"</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="battlecard-detail">
                    {selectedCard ? (
                        <>
                            <div className="battlecard-detail-header">
                                <div className="battlecard-detail-icon">
                                    <Sword size={24} />
                                </div>
                                <div>
                                    <h2>Defending against {selectedCard.competitor}</h2>
                                    <div className="battlecard-detail-meta">
                                        <span className="battlecard-badge">{selectedCard.topic}</span>
                                        <span className="battlecard-theme">Win Theme: <b>{selectedCard.win_theme}</b></span>
                                    </div>
                                </div>
                            </div>

                            <div className="battlecard-detail-content">
                                <div className="competitor-claim">
                                    <div className="claim-header">
                                        <AlertCircle size={18} />
                                        <h4>Competitor Claim</h4>
                                    </div>
                                    <p className="claim-text">"{selectedCard.claim}"</p>
                                </div>

                                <div className="rebuttal-section">
                                    <h4 className="section-title">Your Winning Rebuttal</h4>
                                    <div className="rebuttal-points">
                                        {selectedCard.rebuttal_points.map((point, idx) => (
                                            <div key={idx} className="rebuttal-point">
                                                <div className="rebuttal-number">{idx + 1}</div>
                                                <div>
                                                    <h5>{point.title}</h5>
                                                    <p>{point.text}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="intel-grid">
                                    <div className="intel-card pricing">
                                        <div className="intel-header">
                                            <DollarSign size={16} />
                                            <h5>Pricing Intel</h5>
                                        </div>
                                        <p>{selectedCard.pricing_intel}</p>
                                    </div>

                                    <div className="intel-card stakeholder">
                                        <div className="intel-header">
                                            <UserPlus size={16} />
                                            <h5>Stakeholder Focus</h5>
                                        </div>
                                        <p>{selectedCard.stakeholder_focus}</p>
                                    </div>
                                </div>

                                <div className="questions-grid">
                                    <div>
                                        <h4 className="section-title">Pivot Questions (Ask This)</h4>
                                        <div className="questions-list">
                                            {selectedCard.pivot_questions.map((q, idx) => (
                                                <div key={idx} className="question-card pivot">
                                                    <HelpCircle size={18} />
                                                    <p>"{q}"</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="section-title">Trap Questions (Avoid This)</h4>
                                        <div className="questions-list">
                                            {selectedCard.trap_questions.map((item, idx) => (
                                                <div key={idx} className="question-card trap">
                                                    <div className="trap-header">
                                                        <AlertTriangle size={14} />
                                                        <span>Competitor Trap</span>
                                                    </div>
                                                    <p className="trap-question">"{item.question}"</p>
                                                    <p className="trap-tip">Tip: {item.response}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="proof-point">
                                    <div className="proof-header">
                                        <Target size={16} />
                                        <span>Proof Point</span>
                                    </div>
                                    <p>{selectedCard.proof_point}</p>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="battlecard-empty">
                            <Sword size={48} />
                            <p>Select a competitor scenario to view comprehensive battlecards</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

const LeadScoutModule = ({ onSuggestionClick }) => {
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubcategory, setSelectedSubcategory] = useState(null);
    const [campaignProducts, setCampaignProducts] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState('');
    const [allCampaignData, setAllCampaignData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [searchingLeads, setSearchingLeads] = useState(false);
    const [leads, setLeads] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadCategories();
        loadAllCampaignData();
    }, []);

    useEffect(() => {
        if (selectedCategory) {
            loadSubcategories(selectedCategory.id);
        }
    }, [selectedCategory]);

    useEffect(() => {
        if (selectedCategory && selectedSubcategory && allCampaignData.length > 0) {
            try {
                const extractedProducts = extractCampaignsFromData(
                    allCampaignData,
                    selectedCategory.code,
                    selectedSubcategory.name
                );
                setCampaignProducts(extractedProducts);
                if (extractedProducts.length > 0 && !selectedProduct) {
                    setSelectedProduct(extractedProducts[0].id);
                }
            } catch (err) {
                console.error('Error extracting campaigns:', err);
                setError('Failed to extract campaign data');
                setCampaignProducts([]);
            }
        } else {
            setCampaignProducts([]);
            setSelectedProduct('');
        }
    }, [selectedCategory, selectedSubcategory, allCampaignData]);

    const extractCampaignsFromData = (allData, categoryCode, subcategoryName) => {
        const campaignsMap = new Map();
        allData.forEach(row => {
            let campaign = row.Campaign || row.campaign || '';
            if (!campaign || campaign === '--') return;
            campaign = String(campaign).trim();
            if (!campaign) return;
            const parts = campaign.split('_');
            if (parts.length < 2) return;
            const prefix = parts[0];
            const prefixParts = prefix.split('-');
            if (prefixParts.length < 2) return;
            const division = prefixParts[1];
            const productInfo = parts.slice(1).join('_');
            const productLine = productInfo.split('.')[0];
            if (division.toLowerCase() === categoryCode.toLowerCase() &&
                productLine.toLowerCase() === subcategoryName.toLowerCase()) {
                if (!campaignsMap.has(campaign)) {
                    const id = campaign.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                    campaignsMap.set(campaign, {
                        id,
                        name: campaign,
                        description: `Infineon ${productLine} campaign`,
                        metrics: { division, productLine }
                    });
                }
            }
        });
        return Array.from(campaignsMap.values()).slice(0, 50);
    };

    const loadCategories = async () => {
        setLoadingCategories(true);
        try {
            const { data, error } = await supabase
                .from('product_categories')
                .select('*')
                .order('name');
            if (error) throw error;
            setCategories(data || []);
        } catch (err) {
            console.error('Error loading categories:', err);
            setError('Failed to load categories');
        } finally {
            setLoadingCategories(false);
        }
    };

    const loadSubcategories = async (categoryId) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('product_subcategories')
                .select('*')
                .eq('category_id', categoryId)
                .order('name');
            if (error) throw error;
            setSubcategories(data || []);
            if (data && data.length > 0) {
                setSelectedSubcategory(data[0]);
            }
        } catch (err) {
            console.error('Error loading subcategories:', err);
            setError('Failed to load subcategories');
        } finally {
            setLoading(false);
        }
    };

    const loadAllCampaignData = async () => {
        setLoading(true);
        try {
            const allData = [];
            const dataTypes = ['Ad', 'Campaign', 'Keyword', 'Location'];
            const files = ['ROAS.csv'];
            for (const dataType of dataTypes) {
                for (const file of files) {
                    try {
                        const filePath = `/data/${dataType}/${file}`;
                        const response = await fetch(filePath);
                        if (response.ok) {
                            const csvText = await response.text();
                            const data = parseCSV(csvText);
                            allData.push(...data);
                        }
                    } catch (err) {
                        console.log(`Could not load ${dataType}/${file}:`, err.message);
                    }
                }
            }
            setAllCampaignData(allData);
        } catch (err) {
            console.error('Error loading campaign data:', err);
        } finally {
            setLoading(false);
        }
    };

    const parseCSV = (csvText) => {
        const lines = csvText.trim().split('\n');
        if (lines.length === 0) return [];
        const headers = lines[0].split(',').map(h => h.trim());
        const data = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            const row = {};
            headers.forEach((header, index) => {
                const value = values[index];
                if (header === 'Campaign' || header === 'campaign') {
                    row[header] = value;
                } else {
                    row[header] = isNaN(value) || value === '' ? value : parseFloat(value);
                }
            });
            data.push(row);
        }
        return data;
    };

    const getSelectedProductData = () => {
        return campaignProducts.find(p => p.id === selectedProduct);
    };

    const handleFindLeads = async () => {
        if (!selectedProduct || campaignProducts.length === 0) {
            setError('Please select a campaign first.');
            return;
        }
        setSearchingLeads(true);
        setError(null);
        setLeads([]);
        try {
            const productData = getSelectedProductData();
            if (!productData) {
                throw new Error('Product data not found');
            }
            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/serper-lead-search`;
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                    category: selectedCategory?.name || '',
                    subcategory: selectedSubcategory?.name || '',
                    productName: productData.name,
                    productDescription: productData.description
                })
            });
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `API error: ${response.status}`);
            }
            const result = await response.json();
            if (result.success) {
                setLeads(result.leads || []);
            } else {
                throw new Error(result.error || 'Failed to search for leads');
            }
        } catch (err) {
            console.error('Error finding leads:', err);
            setError(err.message);
        } finally {
            setSearchingLeads(false);
        }
    };

    const getPlatformIcon = (platform) => {
        switch (platform) {
            case 'LinkedIn':
                return '💼';
            case 'Reddit':
                return '🤖';
            case 'Quora':
                return '🔍';
            default:
                return '🌐';
        }
    };

    const handleClearResults = () => {
        setLeads([]);
        setError(null);
    };

    return (
        <>
            <LeadGenSuggestions module="lead-scout" onSuggestionClick={onSuggestionClick} />

            <div className="lead-scout-container">
                <div className="lead-scout-panel">
                    <h3>Select Campaign Data Source</h3>
                    <div className="lead-scout-grid">
                        <div className="lead-scout-field">
                            <label className="lead-scout-label">Division</label>
                            <select
                                value={selectedCategory?.id || ''}
                                onChange={(e) => {
                                    const categoryId = e.target.value;
                                    const category = categories.find(c => c.id === categoryId);
                                    setSelectedCategory(category || null);
                                    setSelectedSubcategory(null);
                                    setSubcategories([]);
                                    setCampaignProducts([]);
                                    setSelectedProduct('');
                                    setLeads([]);
                                }}
                                disabled={loadingCategories}
                                className="lead-scout-select"
                            >
                                <option value="">Select a division...</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name} ({cat.code.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="lead-scout-field">
                            <label className="lead-scout-label">Product Line</label>
                            <select
                                value={selectedSubcategory?.id || ''}
                                onChange={(e) => {
                                    const subcategoryId = e.target.value;
                                    const subcategory = subcategories.find(s => s.id === subcategoryId);
                                    setSelectedSubcategory(subcategory || null);
                                    setCampaignProducts([]);
                                    setSelectedProduct('');
                                    setLeads([]);
                                }}
                                disabled={!selectedCategory || loading}
                                className="lead-scout-select"
                            >
                                <option value="">Select a product line...</option>
                                {subcategories.map(sub => (
                                    <option key={sub.id} value={sub.id}>
                                        {sub.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="lead-scout-field">
                            <label className="lead-scout-label">Campaign</label>
                            <select
                                value={selectedProduct}
                                onChange={(e) => setSelectedProduct(e.target.value)}
                                disabled={!selectedCategory || !selectedSubcategory || campaignProducts.length === 0}
                                className="lead-scout-select"
                            >
                                {!selectedCategory || !selectedSubcategory ? (
                                    <option value="">Select division and product line first...</option>
                                ) : campaignProducts.length === 0 ? (
                                    <option value="">No campaigns found...</option>
                                ) : (
                                    <>
                                        <option value="">Select a campaign...</option>
                                        {campaignProducts.map(product => (
                                            <option key={product.id} value={product.id}>{product.name}</option>
                                        ))}
                                    </>
                                )}
                            </select>
                        </div>
                    </div>

                    <div className="lead-scout-actions">
                        <button
                            onClick={handleFindLeads}
                            disabled={loading || searchingLeads || !selectedProduct || campaignProducts.length === 0}
                            className="lead-scout-button"
                        >
                            {searchingLeads ? <Loader size={16} className="spin" /> : <Users size={16} />}
                            {searchingLeads ? 'Searching...' : 'Find Leads'}
                        </button>

                        {leads.length > 0 && (
                            <button
                                onClick={handleClearResults}
                                className="lead-scout-button-secondary"
                            >
                                <X size={16} />
                                Clear Results
                            </button>
                        )}
                    </div>

                    {selectedCategory && selectedSubcategory && (
                        <div className="lead-scout-info">
                            Selected: <strong>{selectedCategory.name}</strong> / <strong>{selectedSubcategory.name}</strong>
                            {campaignProducts.length > 0 && ` (${campaignProducts.length} campaigns available)`}
                        </div>
                    )}
                </div>

                {error && (
                    <div className="lead-scout-error">
                        {error}
                    </div>
                )}

                {leads.length > 0 && (
                    <div className="lead-scout-results">
                        <div className="lead-scout-results-header">
                            <Target size={24} color="#10b981" />
                            <div>
                                <h3>Qualified Prospects Found</h3>
                                <p>{leads.length} potential leads with contact information</p>
                            </div>
                        </div>

                        <div className="lead-scout-table-wrapper">
                            <table className="lead-scout-table">
                                <thead>
                                    <tr>
                                        <th>Platform</th>
                                        <th>Name</th>
                                        <th>Title</th>
                                        <th>Company</th>
                                        <th>Intent</th>
                                        <th>Context</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leads.map((lead, index) => (
                                        <tr key={index}>
                                            <td>
                                                <div className="lead-platform">
                                                    <span className="lead-platform-emoji">{getPlatformIcon(lead.platform)}</span>
                                                    <span className="lead-platform-name">{lead.platform}</span>
                                                </div>
                                            </td>
                                            <td className="lead-name">{lead.name}</td>
                                            <td>{lead.title || '-'}</td>
                                            <td>{lead.company || '-'}</td>
                                            <td>
                                                <span className={`lead-intent-badge ${lead.intent_score >= 7 ? 'lead-intent-high' :
                                                        lead.intent_score >= 5 ? 'lead-intent-medium' :
                                                            'lead-intent-low'
                                                    }`}>
                                                    {lead.intent_score}/10
                                                </span>
                                            </td>
                                            <td className="lead-snippet">{lead.snippet}</td>
                                            <td>
                                                <a
                                                    href={lead.discussion_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="lead-action-link"
                                                >
                                                    <ExternalLink size={14} />
                                                    View
                                                </a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

const ProductCatalog = ({ searchTerm, onSuggestionClick }) => {
    const [activeFilter, setActiveFilter] = useState('All');
    const categories = ['All', ...new Set(products.map(p => p.category))];

    const filteredProducts = products.filter(product => {
        const searchLower = (searchTerm || '').toLowerCase();
        const matchesSearch =
            product.name.toLowerCase().includes(searchLower) ||
            product.description.toLowerCase().includes(searchLower) ||
            product.fitTags.some(tag => tag.toLowerCase().includes(searchLower));
        const matchesCategory = activeFilter === 'All' || product.category === activeFilter;
        return matchesSearch && matchesCategory;
    });

    return (
        <>
            <LeadGenSuggestions module="catalog" onSuggestionClick={onSuggestionClick} />

            <div className="catalog-container">
                <div className="catalog-filters">
                    <Filter size={20} />
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setActiveFilter(cat)}
                            className={`filter-button ${activeFilter === cat ? 'active' : ''}`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <div className="products-catalog-grid">
                    {filteredProducts.length > 0 ? (
                        filteredProducts.map(prod => (
                            <div key={prod.id} className="catalog-product-card">
                                <div className="catalog-product-header">
                                    <div className="catalog-product-icon">
                                        <Cpu size={20} />
                                    </div>
                                    <span className="catalog-product-badge">{prod.category}</span>
                                </div>
                                <h3>{prod.name}</h3>
                                <p className="catalog-product-desc">{prod.description}</p>
                                <div className="catalog-product-tags">
                                    {prod.fitTags.slice(0, 3).map(tag => (
                                        <span key={tag} className="catalog-tag">{tag}</span>
                                    ))}
                                </div>
                                <a href={prod.url} target="_blank" rel="noopener noreferrer" className="catalog-product-link">
                                    View Spec Sheet
                                </a>
                            </div>
                        ))
                    ) : (
                        <div className="catalog-empty">
                            <Search size={48} />
                            <p className="catalog-empty-title">No products found</p>
                            <p className="catalog-empty-text">Try adjusting your search or filter</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

function LeadGenAssistant({ onBackToLexora }) {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentDeal, setCurrentDeal] = useState({ segment: null, answers: {}, recommendations: [] });

    useEffect(() => {
        if (activeTab !== 'catalog') setSearchTerm('');
    }, [activeTab]);

    const handleSuggestionClick = (suggestion) => {
        alert(`Smart Suggestion:\n\n"${suggestion}"\n\nThis would typically open in a help panel or guide you through the process.`);
    };

    return (
        <div className="sales-assistant">
            <div className="sales-top-bar">
                <button onClick={onBackToLexora} className="back-to-main-app">
                    <ArrowLeft size={16} />
                    <span>Back to Main App</span>
                </button>
            </div>

            <nav className="sales-navbar">
                <div className="navbar-left">
                    <div className="sales-logo">
                        <div className="sales-logo-icon">IF</div>
                        <div className="sales-logo-text">
                            <span className="sales-logo-name">Infineon</span>
                            <span className="sales-subtitle">Lead Gen Assistant</span>
                        </div>
                    </div>
                </div>

                <div className="navbar-center">
                    <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={LayoutDashboard} label="Dashboard" />
                    <NavButton active={activeTab === 'guided-sell'} onClick={() => setActiveTab('guided-sell')} icon={Compass} label="Guided Sell" />
                    <NavButton active={activeTab === 'live-assist'} onClick={() => setActiveTab('live-assist')} icon={Mic} label="Live Assist" />
                    <NavButton active={activeTab === 'battlecards'} onClick={() => setActiveTab('battlecards')} icon={Sword} label="Battlecards" />
                    <NavButton active={activeTab === 'lead-scout'} onClick={() => setActiveTab('lead-scout')} icon={Users} label="Lead Scout" />
                    <NavButton active={activeTab === 'catalog'} onClick={() => setActiveTab('catalog')} icon={BookOpen} label="Catalog" />
                </div>

                <div className="navbar-right">
                    {activeTab === 'catalog' && (
                        <div className="search-box">
                            <Search size={16} />
                            <input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search products..."
                            />
                        </div>
                    )}
                    <div className="sales-user-profile">
                        <div className="sales-user-avatar">
                            <span>IF</span>
                        </div>
                        <span className="user-name">Infineon Lead Gen</span>
                    </div>
                </div>
            </nav>

            <div className="sales-main">
                <div className="page-header">
                    <h1>
                        {activeTab === 'dashboard' && 'Territory Overview'}
                        {activeTab === 'guided-sell' && 'Guided Sell'}
                        {activeTab === 'live-assist' && 'Live Assist'}
                        {activeTab === 'battlecards' && 'Battlecards'}
                        {activeTab === 'lead-scout' && 'Lead Scout'}
                        {activeTab === 'catalog' && 'Product Catalog'}
                    </h1>
                    <p className="page-subtitle">
                        {activeTab === 'dashboard' && 'Real-time insights into your sales performance'}
                        {activeTab === 'guided-sell' && 'AI-powered product recommendations for your deals'}
                        {activeTab === 'live-assist' && 'Real-time conversation intelligence'}
                        {activeTab === 'battlecards' && 'Win against your top competitors'}
                        {activeTab === 'lead-scout' && 'Find qualified prospects on social platforms'}
                        {activeTab === 'catalog' && 'Browse the complete Infineon product portfolio'}
                    </p>
                </div>

                <main className="sales-content">
                    {activeTab === 'dashboard' && <Dashboard />}
                    {activeTab === 'guided-sell' && <GuidedSellingWizard currentDeal={currentDeal} setCurrentDeal={setCurrentDeal} onSuggestionClick={handleSuggestionClick} />}
                    {activeTab === 'live-assist' && <LiveAssistModule onSuggestionClick={handleSuggestionClick} />}
                    {activeTab === 'battlecards' && <BattlecardsModule onSuggestionClick={handleSuggestionClick} />}
                    {activeTab === 'lead-scout' && <LeadScoutModule onSuggestionClick={handleSuggestionClick} />}
                    {activeTab === 'catalog' && <ProductCatalog searchTerm={searchTerm} onSuggestionClick={handleSuggestionClick} />}
                </main>
            </div>
        </div>
    );
}

export default LeadGenAssistant;
