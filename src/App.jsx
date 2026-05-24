import { useState, useCallback, useMemo, useEffect, useRef } from 'react'

// ─── helpers ──────────────────────────────────────────────────────────────────

const fmt = (n) =>
  typeof n === 'number' && isFinite(n)
    ? `£${Math.abs(n).toFixed(2)}`
    : '—'

const num = (v) => {
  const n = parseFloat(v)
  return isNaN(n) ? 0 : n
}

let _id = 0
const uid = () => ++_id

// ─── calculations ─────────────────────────────────────────────────────────────

function calcVehicle(v, g) {
  const listPrice = num(v.listPrice)
  const monthlyLease = num(v.monthlyLease)
  const bikRate = num(g.bikRate) / 100
  const incomeTaxRate = num(g.incomeTaxRate) / 100
  const niRate = num(g.niRate) / 100
  const companyMonthlyContrib = num(g.companyMonthlyContrib)
  const companyInitialContrib = num(g.companyInitialContrib)
  const upfrontMonths = num(g.upfrontMonths)

  const initialRentalTotal = upfrontMonths * monthlyLease
  const youPayUpfront = initialRentalTotal - companyInitialContrib
  const grossMonthlyCost = monthlyLease - companyMonthlyContrib
  const bikMonthlyTax = (listPrice * bikRate * incomeTaxRate) / 12
  const trueMonthlyCost = grossMonthlyCost + bikMonthlyTax
  const monthlyTaxSaving = grossMonthlyCost * incomeTaxRate
  const monthlyNISaving = grossMonthlyCost * niRate
  const totalMonthlySaving = monthlyTaxSaving + monthlyNISaving
  const netMonthlyCost = trueMonthlyCost - totalMonthlySaving

  return {
    initialRentalTotal,
    youPayUpfront,
    grossMonthlyCost,
    bikMonthlyTax,
    trueMonthlyCost,
    monthlyTaxSaving,
    monthlyNISaving,
    totalMonthlySaving,
    netMonthlyCost,
  }
}

// ─── default data ─────────────────────────────────────────────────────────────

const defaultGlobals = {
  bikRate: '4',
  incomeTaxRate: '20',
  niRate: '8',
  companyMonthlyContrib: '100',
  companyInitialContrib: '1200',
  upfrontMonths: '6',
}

const defaultVehicles = []

// ─── icons ────────────────────────────────────────────────────────────────────

const IconPencil = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 1.5l2 2-7 7H2.5v-2l7-7z"/>
  </svg>
)

const IconTrash = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3.5h9M4.5 3.5V2.5h4v1M5 6v3.5M8 6v3.5M3 3.5l.5 7h6l.5-7H3z"/>
  </svg>
)

const IconPlus = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6 1v10M1 6h10"/>
  </svg>
)

const IconSettings = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="7" cy="7" r="2.5"/>
    <path d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13M2.8 2.8l1.1 1.1M10.1 10.1l1.1 1.1M2.8 11.2l1.1-1.1M10.1 3.9l1.1-1.1"/>
  </svg>
)

const IconChevron = ({ open }) => (
  <svg
    width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
    style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
  >
    <path d="M2 4l4 4 4-4"/>
  </svg>
)

// ─── VehicleModal ─────────────────────────────────────────────────────────────

const EMPTY_FORM = { name: '', listPrice: '', monthlyLease: '', term: '36', mileage: '10000' }

function VehicleModal({ initialData, mode, onSave, onClose }) {
  const [form, setForm] = useState(initialData ?? EMPTY_FORM)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(form)
  }

  const fields = [
    { key: 'name',         label: 'Vehicle Name',            type: 'text',   placeholder: 'e.g. Tesla Model 3 LR AWD', span: 2 },
    { key: 'listPrice',    label: 'List Price / P11D',        type: 'number', placeholder: '48990',  suffix: '£' },
    { key: 'monthlyLease', label: 'Monthly Lease (ex. VAT)',  type: 'number', placeholder: '450',    suffix: '£' },
    { key: 'term',         label: 'Contract Term',            type: 'number', placeholder: '36',     suffix: 'mo' },
    { key: 'mileage',      label: 'Annual Mileage',           type: 'number', placeholder: '10000',  suffix: 'mi' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-modal-in">

        {/* Header */}
        <div className="bg-[#1c2b45] px-6 py-5 flex items-start justify-between">
          <div>
            <h2 className="font-display text-white text-lg font-bold leading-tight">
              {mode === 'add' ? 'Add Vehicle' : 'Edit Vehicle'}
            </h2>
            <p className="text-slate-400 text-xs mt-1 font-mono">
              {mode === 'add' ? 'Enter details for the new vehicle' : `Editing: ${initialData?.name || 'vehicle'}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center text-sm transition-colors mt-0.5"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {fields.map(({ key, label, type, placeholder, suffix, span }) => (
              <div key={key} className={span === 2 ? 'col-span-2' : ''}>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-sans">
                  {label}
                </label>
                <div className="relative">
                  <input
                    type={type}
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                    placeholder={placeholder}
                    step={type === 'number' ? 'any' : undefined}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#1c2b45] focus:ring-2 focus:ring-[#1c2b45]/10 transition-all placeholder-slate-300"
                  />
                  {suffix && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono pointer-events-none">
                      {suffix}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 mt-6 pt-5 border-t border-slate-100">
            <button
              type="submit"
              className="flex-1 bg-[#1c2b45] hover:bg-[#253660] text-white rounded-lg py-2.5 text-sm font-semibold font-sans transition-colors"
            >
              {mode === 'add' ? 'Add Vehicle' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors font-sans"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── SettingsPanel ────────────────────────────────────────────────────────────

function SettingsPanel({ globals, onChange }) {
  const fields = [
    { key: 'bikRate',               label: 'BIK Rate',                       suffix: '%',  tip: 'Benefit-in-Kind percentage' },
    { key: 'incomeTaxRate',         label: 'Income Tax Rate',                 suffix: '%',  tip: 'Marginal income tax rate' },
    { key: 'niRate',                label: 'Employee NI Rate',                suffix: '%',  tip: 'National Insurance rate' },
    { key: 'companyMonthlyContrib', label: 'Company Monthly Contribution',    suffix: '£',  tip: 'Monthly employer contribution' },
    { key: 'companyInitialContrib', label: 'Company Initial Contribution',    suffix: '£',  tip: 'Employer contribution to initial rental' },
    { key: 'upfrontMonths',         label: 'Upfront Months',                  suffix: 'mo', tip: 'Monthly payments in initial rental' },
  ]

  return (
    <div className="settings-open bg-white border-b border-slate-200">
      <div className="px-6 py-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {fields.map(({ key, label, suffix, tip }) => (
            <div key={key}>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-sans" title={tip}>
                {label}
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={globals[key]}
                  onChange={(e) => onChange(key, e.target.value)}
                  step="any"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm font-mono text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#1c2b45] focus:ring-2 focus:ring-[#1c2b45]/10 transition-all"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono pointer-events-none">
                  {suffix}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── ComparisonTable ──────────────────────────────────────────────────────────

function ComparisonTable({ vehicles, calcs, globals, lowestNet, lowestUpfront, onEdit, onRemove, onAdd }) {
  const colCount = vehicles.length + 2 // label col + vehicle cols + add col

  // Resolve calc for a vehicle id
  const calc = (id) => calcs.find(c => c.id === id) || {}

  // Row variant class
  let rowIdx = 0
  const nextRowClass = (variant) => {
    if (variant === 'subtotal') return 'row-subtotal'
    if (variant === 'dim') return `${rowIdx++ % 2 === 0 ? 'row-odd' : 'row-even'} row-dim`
    return rowIdx++ % 2 === 0 ? 'row-odd' : 'row-even'
  }

  // Section header row
  const SectionRow = ({ title }) => (
    <tr>
      <td colSpan={colCount}>
        <div className="tbl-section">{title}</div>
      </td>
    </tr>
  )

  // Data row renderer
  const DataRow = ({ label, getValue, variant, highlight }) => {
    const rowClass = nextRowClass(variant)
    return (
      <tr className={rowClass}>
        <td className="tbl-label font-sans">{label}</td>
        {vehicles.map((v) => {
          const c = calc(v.id)
          const isBest =
            highlight === 'net'     ? lowestNet     === v.id :
            highlight === 'upfront' ? lowestUpfront === v.id :
            false
          return (
            <td
              key={v.id}
              className={['tbl-val', isBest ? 'tbl-best' : ''].join(' ')}
            >
              <span className="flex items-center justify-end gap-1.5">
                {isBest && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" className="flex-none opacity-70">
                    <path d="M5 0l1.1 3.4H10L7.1 5.5l1.1 3.4L5 6.8 1.8 8.9l1.1-3.4L0 3.4h3.9z"/>
                  </svg>
                )}
                {getValue(v, c, globals)}
              </span>
            </td>
          )
        })}
        <td className="tbl-val" /> {/* spacer for add column */}
      </tr>
    )
  }

  // Reset row counter before render
  rowIdx = 0

  return (
    <div className="overflow-x-auto scrollbar-hide rounded-xl border border-slate-200 shadow-sm bg-white">
      <table className="w-full border-collapse" style={{ minWidth: `${220 + vehicles.length * 170 + 80}px` }}>

        {/* ── Column headers ── */}
        <thead>
          <tr className="border-b border-slate-200 bg-white">
            {/* Label column header */}
            <th className="sticky left-0 z-10 bg-white px-4 py-3 text-left">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest font-sans">
                Metric
              </span>
            </th>

            {/* Vehicle column headers */}
            {vehicles.map((v) => (
              <th key={v.id} className="px-5 py-3 min-w-[170px] bg-white border-l border-slate-100">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 text-left">
                    <p className="font-display text-sm font-bold text-[#1c2b45] leading-tight truncate max-w-[120px]">
                      {v.name || 'Unnamed'}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400 mt-0.5">
                      {v.term ? `${v.term}mo` : '—'} · {v.mileage ? `${parseInt(v.mileage).toLocaleString()}/yr` : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 flex-none pt-0.5">
                    <button
                      onClick={() => onEdit(v.id)}
                      title="Edit vehicle"
                      className="w-6 h-6 rounded-md text-slate-400 hover:text-[#1c2b45] hover:bg-slate-100 flex items-center justify-center transition-colors"
                    >
                      <IconPencil />
                    </button>
                    {vehicles.length > 1 && (
                      <button
                        onClick={() => onRemove(v.id)}
                        title="Remove vehicle"
                        className="w-6 h-6 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-colors"
                      >
                        <IconTrash />
                      </button>
                    )}
                  </div>
                </div>
              </th>
            ))}

            {/* Add vehicle column header */}
            <th className="px-4 py-3 bg-white border-l border-slate-100 min-w-[80px]">
              <button
                onClick={onAdd}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c2b45] hover:bg-[#253660] text-white text-xs font-semibold font-sans transition-colors whitespace-nowrap"
              >
                <IconPlus />
                Add
              </button>
            </th>
          </tr>
        </thead>

        <tbody>

          {/* ── Vehicle Details ── */}
          <SectionRow title="Vehicle Details" />
          <DataRow
            label="Vehicle Name"
            getValue={(v) => <span className="font-sans font-medium text-slate-700">{v.name || '—'}</span>}
          />
          <DataRow
            label="List Price / P11D"
            getValue={(v) => v.listPrice ? `£${parseFloat(v.listPrice).toLocaleString('en-GB')}` : '—'}
          />
          <DataRow
            label="Monthly Lease (ex. VAT)"
            getValue={(v) => v.monthlyLease ? `£${parseFloat(v.monthlyLease).toFixed(2)}` : '—'}
          />
          <DataRow
            label="Contract Term"
            getValue={(v) => v.term ? `${v.term} months` : '—'}
          />
          <DataRow
            label="Annual Mileage"
            getValue={(v) => v.mileage ? `${parseInt(v.mileage).toLocaleString('en-GB')} mi/yr` : '—'}
          />

          {/* ── Initial Rental ── */}
          <SectionRow title="Initial Rental" />
          <DataRow
            label={`Rental Total (${globals.upfrontMonths}mo × monthly)`}
            getValue={(v, c) => fmt(c.initialRentalTotal)}
          />
          <DataRow
            label="Company Contribution"
            getValue={(v, c, g) => `−${fmt(num(g.companyInitialContrib))}`}
            variant="dim"
          />
          <DataRow
            label="You Pay Upfront"
            getValue={(v, c) => fmt(c.youPayUpfront)}
            variant="subtotal"
            highlight="upfront"
          />

          {/* ── Monthly Lease Cost ── */}
          <SectionRow title="Monthly Lease Cost" />
          <DataRow
            label="Monthly Lease"
            getValue={(v) => v.monthlyLease ? `£${parseFloat(v.monthlyLease).toFixed(2)}` : '—'}
          />
          <DataRow
            label="Company Monthly Contribution"
            getValue={(v, c, g) => `−${fmt(num(g.companyMonthlyContrib))}`}
            variant="dim"
          />
          <DataRow
            label="Gross Monthly Cost"
            getValue={(v, c) => fmt(c.grossMonthlyCost)}
            variant="subtotal"
          />
          <DataRow
            label="BIK Monthly Tax"
            getValue={(v, c) => (
              <span className="text-red-500">+{fmt(c.bikMonthlyTax)}</span>
            )}
          />
          <DataRow
            label="True Monthly Cost"
            getValue={(v, c) => fmt(c.trueMonthlyCost)}
            variant="subtotal"
          />

          {/* ── Salary Sacrifice Savings ── */}
          <SectionRow title="Salary Sacrifice Savings" />
          <DataRow
            label={`Income Tax Saving (${globals.incomeTaxRate}%)`}
            getValue={(v, c) => (
              <span className="text-emerald-600">{fmt(c.monthlyTaxSaving)}</span>
            )}
          />
          <DataRow
            label={`NI Saving (${globals.niRate}%)`}
            getValue={(v, c) => (
              <span className="text-emerald-600">{fmt(c.monthlyNISaving)}</span>
            )}
          />
          <DataRow
            label="Total Monthly Saving"
            getValue={(v, c) => (
              <span className="text-emerald-600 font-semibold">{fmt(c.totalMonthlySaving)}</span>
            )}
            variant="subtotal"
          />

          {/* ── Net Monthly Summary ── */}
          <SectionRow title="Net Monthly Summary" />
          <DataRow
            label="True Monthly Cost"
            getValue={(v, c) => fmt(c.trueMonthlyCost)}
          />
          <DataRow
            label="Total Monthly Saving"
            getValue={(v, c) => (
              <span className="text-emerald-600">−{fmt(c.totalMonthlySaving)}</span>
            )}
            variant="dim"
          />
          <DataRow
            label="Net Monthly Cost"
            getValue={(v, c) => fmt(c.netMonthlyCost)}
            variant="subtotal"
            highlight="net"
          />

        </tbody>
      </table>
    </div>
  )
}

// ─── main App ─────────────────────────────────────────────────────────────────

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [globals, setGlobals]           = useState(() => loadFromStorage('fc_globals', defaultGlobals))
  const [vehicles, setVehicles]         = useState(() => loadFromStorage('fc_vehicles', defaultVehicles))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [modal, setModal]               = useState(null) // null | { mode:'add' } | { mode:'edit', id }

  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return }
    localStorage.setItem('fc_vehicles', JSON.stringify(vehicles))
  }, [vehicles])

  useEffect(() => {
    localStorage.setItem('fc_globals', JSON.stringify(globals))
  }, [globals])

  const handleGlobalChange = useCallback((key, value) => {
    setGlobals(g => ({ ...g, [key]: value }))
  }, [])

  const openAdd  = useCallback(() => setModal({ mode: 'add' }), [])
  const openEdit = useCallback((id) => setModal({ mode: 'edit', id }), [])
  const closeModal = useCallback(() => setModal(null), [])

  const saveVehicle = useCallback((form) => {
    if (modal?.mode === 'add') {
      setVehicles(vs => [...vs, { ...form, id: uid() }])
    } else if (modal?.mode === 'edit') {
      setVehicles(vs => vs.map(v => v.id === modal.id ? { ...v, ...form } : v))
    }
    setModal(null)
  }, [modal])

  const removeVehicle = useCallback((id) => {
    setVehicles(vs => vs.filter(v => v.id !== id))
  }, [])

  const calcs = useMemo(
    () => vehicles.map(v => ({ id: v.id, ...calcVehicle(v, globals) })),
    [vehicles, globals]
  )

  const lowestNet = useMemo(() => {
    const valid = calcs.filter(c => isFinite(c.netMonthlyCost) && c.netMonthlyCost > 0)
    if (!valid.length) return null
    return valid.reduce((a, b) => a.netMonthlyCost < b.netMonthlyCost ? a : b).id
  }, [calcs])

  const lowestUpfront = useMemo(() => {
    const valid = calcs.filter(c => isFinite(c.youPayUpfront) && c.youPayUpfront > 0)
    if (!valid.length) return null
    return valid.reduce((a, b) => a.youPayUpfront < b.youPayUpfront ? a : b).id
  }, [calcs])

  const editingVehicle = modal?.mode === 'edit'
    ? vehicles.find(v => v.id === modal.id)
    : null

  return (
    <div className="min-h-screen bg-[#eef1f6] font-sans">

      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="px-6 py-3.5 flex items-center justify-between gap-4">

          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#1c2b45] flex items-center justify-center flex-none">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M1.5 11L3.5 6.5h9L14.5 11H1.5z" fill="white" fillOpacity=".9"/>
                <circle cx="4.5" cy="12.5" r="1.5" fill="white"/>
                <circle cx="11.5" cy="12.5" r="1.5" fill="white"/>
                <path d="M2.5 8.5h11" stroke="white" strokeOpacity=".4" strokeWidth="0.8"/>
              </svg>
            </div>
            <div>
              <h1 className="font-display text-[#1c2b45] text-base font-bold leading-none">FleetComp</h1>
              <p className="text-[10px] text-slate-400 tracking-widest uppercase mt-0.5 font-sans">
                Lease Comparator
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:block text-xs text-slate-400 font-mono mr-1">
              {vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={() => setSettingsOpen(o => !o)}
              className={[
                'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium font-sans transition-all',
                settingsOpen
                  ? 'bg-[#1c2b45] border-[#1c2b45] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800',
              ].join(' ')}
            >
              <IconSettings />
              Global Settings
              <IconChevron open={settingsOpen} />
            </button>
            <button
              onClick={openAdd}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c2b45] hover:bg-[#253660] text-white text-xs font-semibold font-sans transition-colors"
            >
              <IconPlus />
              Add Vehicle
            </button>
          </div>
        </div>

        {/* Settings panel */}
        {settingsOpen && (
          <SettingsPanel globals={globals} onChange={handleGlobalChange} />
        )}
      </header>

      {/* ── Main content ── */}
      <main className="px-4 sm:px-6 py-6 max-w-screen-2xl mx-auto">

        {vehicles.length === 0 ? (
          /* ── Empty state ── */
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-5">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path d="M3 19L6 11h16l3 8H3z" fill="#1c2b45" fillOpacity=".15"/>
                <path d="M3 19L6 11h16l3 8H3z" stroke="#1c2b45" strokeWidth="1.5" strokeLinejoin="round"/>
                <circle cx="8" cy="21" r="2" stroke="#1c2b45" strokeWidth="1.5"/>
                <circle cx="20" cy="21" r="2" stroke="#1c2b45" strokeWidth="1.5"/>
                <path d="M5 15h18" stroke="#1c2b45" strokeWidth="1" strokeOpacity=".4"/>
              </svg>
            </div>
            <h2 className="font-display text-[#1c2b45] text-xl font-bold mb-2">No vehicles yet</h2>
            <p className="text-slate-500 text-sm font-sans max-w-xs mb-7 leading-relaxed">
              Add your first company car lease to start comparing costs, BIK tax, and salary sacrifice savings.
            </p>
            <button
              onClick={openAdd}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1c2b45] hover:bg-[#253660] text-white text-sm font-semibold font-sans transition-colors"
            >
              <IconPlus />
              Add your first vehicle
            </button>
          </div>
        ) : (
          <>
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-4">
              <p className="text-xs text-slate-400 font-sans">Highlights:</p>
              <span className="flex items-center gap-1.5 text-xs text-slate-500 font-sans">
                <span className="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300 inline-block" />
                Lowest value in row
              </span>
              <span className="flex items-center gap-1.5 text-xs text-red-400 font-sans">
                <span className="w-3 h-3 rounded-sm bg-red-50 border border-red-200 inline-block" />
                BIK tax (added cost)
              </span>
              <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-sans">
                <span className="w-3 h-3 rounded-sm bg-emerald-50 border border-emerald-200 inline-block" />
                Salary sacrifice savings
              </span>
            </div>

            {/* Comparison table */}
            <ComparisonTable
              vehicles={vehicles}
              calcs={calcs}
              globals={globals}
              lowestNet={lowestNet}
              lowestUpfront={lowestUpfront}
              onEdit={openEdit}
              onRemove={removeVehicle}
              onAdd={openAdd}
            />

            {/* Disclaimer */}
            <p className="mt-5 text-center text-xs text-slate-400 font-mono">
              Calculations are estimates only. BIK tax = list price × BIK% × income tax% ÷ 12.
              Consult a financial adviser for personalised advice.
            </p>
          </>
        )}
      </main>

      {/* ── Modal ── */}
      {modal && (
        <VehicleModal
          mode={modal.mode}
          initialData={editingVehicle ?? undefined}
          onSave={saveVehicle}
          onClose={closeModal}
        />
      )}

    </div>
  )
}
