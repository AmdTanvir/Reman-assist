// REMAN Assist – prototype data (illustrative, Reman Challenge 2026, Team 15)
// All VINs, references, serials and measured values are fictional examples.

export const PRICES = {
  trade: 490,          // average garage trade price (40% Toyota at 460, 60% Zoe/Leaf at 510), ex VAT
  distributorBuy: 394, // average distributor purchase price (370 / 410), ex VAT
  proSessions: 12,     // expert sessions included in Pro per site per year
  deposit: 170,        // refundable core deposit
  session: 39,         // expert video session, no fix no fee
  pro: 590,            // REMAN Assist Pro, per site per year
  vat: 0.20,
};

// Prices by vehicle family: Toyota hybrids 460 (distributor buys at 370), Renault Zoe and Nissan Leaf 510 (410)
export const tradeOf = (v) => (v && v.make === 'Toyota' ? 460 : 510);
export const buyOf = (v) => (v && v.make === 'Toyota' ? 370 : 410);

export const VEHICLES = [
  {
    vin: 'JTDKN36U101234567', plate: 'AB-123-CD', make: 'Toyota', model: 'Prius 1.8 HEV', year: 2014,
    oe: '88370-47033', ref: 'RA-TY-0047', supported: true, coding: 'plug',
    newTrade: 780, hours: 4.0, voltage: 'HV, as OE', protocol: 'LIN', refrigerant: 'As OE',
    stock: 4, serial: 'RA27-000184', insulation: 312,
  },
  {
    vin: 'VF1AG000X60123456', plate: 'FG-456-HJ', make: 'Renault', model: 'Zoe R110', year: 2018,
    oe: '92600-XXXXX (example)', ref: 'RA-RN-0012', supported: true, coding: 'init',
    newTrade: 820, hours: 4.0, voltage: 'HV, as OE', protocol: 'CAN', refrigerant: 'As OE',
    stock: 3, serial: 'RA27-000207', insulation: 284,
  },
  {
    vin: 'SJNFAAZE0U6012345', plate: 'KL-789-MN', make: 'Nissan', model: 'Leaf (ZE0)', year: 2012,
    oe: '92600-3NG0A', ref: 'RA-NI-0021', supported: true, coding: 'plug',
    newTrade: 800, hours: 3.5, voltage: 'HV, as OE', protocol: 'CAN', refrigerant: 'As OE',
    stock: 2, serial: 'RA27-000231', insulation: 335,
  },
  {
    vin: 'VNKKD3D3X0A123456', plate: 'PR-246-ST', make: 'Toyota', model: 'Yaris Hybrid', year: 2017,
    oe: '88370-XXXXX (example)', ref: 'RA-TY-0052', supported: true, coding: 'plug',
    newTrade: 760, hours: 4.5, voltage: 'HV, as OE', protocol: 'LIN', refrigerant: 'As OE',
    stock: 0, serial: 'RA27-000246', insulation: 298,
  },
  {
    vin: '5YJ3E7EB0LF123456', plate: 'TV-135-WX', make: 'Tesla', model: 'Model 3', year: 2020,
    oe: '—', ref: null, supported: false, coding: 'locked',
    newTrade: 950, hours: 3.5,
  },
];

export const CODING = {
  plug: { label: 'Plug and play', cls: 'ok', text: 'No coding needed after fitting. Use a diagnostic tool to clear A/C fault codes and run the function test.' },
  init: { label: 'Initialisation may be needed', cls: 'warn', text: 'Run the initialisation routine with your diagnostic tool if required, or book a partner remote session.' },
  code: { label: 'Coding needed', cls: 'warn', text: 'Coding needs an OEM-compatible tool. Use your own or a partner remote coding session.' },
  locked: { label: 'Not supported yet', cls: 'bad', text: 'Software access is locked to the OEM network for this model. We refer you to a partner specialist.' },
};

// Fault check in carmaker order (logic of Hyundai TSB 20-HA-001H, which supersedes TSB 19-HA-001H)
export const FAULT_STEPS = [
  { id: 'codes', label: 'Battery-system fault codes cleared', type: 'bool', hint: 'Resolve any battery-system codes first.' },
  { id: 'fuse', label: 'HV fuse (30 A) intact', type: 'bool', hint: 'Replace the fuse and find why it blew.' },
  { id: 'can', label: 'CAN resistance', type: 'num', unit: 'Ω', min: 110, max: 130, target: '≈ 120 Ω', hint: 'Check the CAN wiring and terminating resistors.' },
  { id: 'interlock', label: 'HV interlock resistance', type: 'num', unit: 'Ω', min: 0, max: 1, target: '< 1 Ω', hint: 'Check the HV interlock circuit and connector.' },
  { id: 'connector', label: 'HV connector condition', type: 'bool', hint: 'Repair or replace the HV connector.' },
  { id: 'suction', label: 'Suction port: burnt contamination visible?', type: 'suction' },
];

export const DISTRIBUTORS = [
  { id: 'd1', name: 'Your distributor · Grenoble Sud branch', eta: 'Today 16:00 run', km: 6 },
  { id: 'd2', name: 'Your distributor · Grenoble Nord branch', eta: 'Tomorrow 10:00 run', km: 11 },
];

export const INSTALL_STEPS = [
  { id: 'hv', label: 'HV system off, wait time respected, 0 V confirmed', photo: true },
  { id: 'recover', label: 'Refrigerant recovered with a POE-only or hybrid-certified machine' },
  { id: 'flush', label: 'System flushed; no PAG oil or PAG-based dye used' },
  { id: 'parts', label: 'Filter-drier, expansion valve and seals from the kit fitted', photo: true },
  { id: 'oil', label: 'Oil balance checked against the label table' },
  { id: 'charge', label: 'Evacuated and charged by weight' },
];

export const LESSONS = [
  { id: 1, title: 'How an e-compressor works', mins: 20, format: 'Videos',
    points: ['Scroll compressor driven by a brushless motor with a built-in inverter', 'Controlled by the climate ECU over LIN or CAN', 'The motor windings sit in the oil, so the oil must insulate: POE, never PAG'] },
  { id: 2, title: 'Why they fail and how to check before ordering', mins: 30, format: 'Videos and interactive case',
    points: ['Leaks, a blocked drier or a wrong charge often look like a dead compressor', 'About 1% PAG oil can drop insulation from over 10 MΩ to under 1 MΩ', 'Follow the carmaker order: codes, fuse, CAN, interlock, connector, suction port'] },
  { id: 3, title: 'Safe removal and fitting', mins: 30, format: 'Videos and checklist',
    points: ['Only an HV-qualified person (FR B1VL/B2VL · DE 2S · UK TechSafe) works on the unit', 'Recover refrigerant with an attested person and a suitable machine', 'Flush, fit the new drier, valve and seals, charge by weight'] },
  { id: 4, title: 'Coding, validation, logging and core return', mins: 20, format: 'App walkthrough',
    points: ['Check the coding flag before ordering', 'Log insulation, leak and function tests to earn the third warranty year', 'Return the old unit in the same box with the caps on'] },
];

export const QUIZ = [
  { q: 'Which oil goes into an electric A/C compressor system?', a: ['PAG oil, as in conventional cars', 'POE oil, because it is electrically insulating', 'Any oil, if the quantity is right'], ok: 1 },
  { q: 'The HV fuse is blown. What do you do first?', a: ['Order a new compressor', 'Replace the fuse and find out why it blew', 'Top up the refrigerant'], ok: 1 },
  { q: 'CAN resistance reads 60 Ω. What does that suggest?', a: ['The compressor has failed', 'A wiring or terminating-resistor problem', 'Everything is normal'], ok: 1 },
  { q: 'Who may remove and fit the compressor?', a: ['Any technician with gloves', 'Only an HV-qualified person', 'The parts distributor'], ok: 1 },
  { q: 'How do you earn the third year of warranty?', a: ['Log the installation with photos and test values', 'Pay an extra fee', 'Fit the unit within 30 days'], ok: 0 },
];

export const FAILURE_CAUSES = [
  'PAG contamination from a shared A/C service machine',
  'Winding insulation breakdown after moisture ingress',
  'Inverter power-module failure',
  'Bearing wear after refrigerant loss from a leak',
];
