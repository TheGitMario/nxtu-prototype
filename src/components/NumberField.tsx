interface NumberFieldProps {
  id: string; label: string; value: number | null; onChange(value: number | null): void
  min: number; max: number; presets: readonly number[]; noLimit?: boolean; unit?: string
}
const pill = (on: boolean) => `h-9 border-2 px-3 font-label text-xs ${on ? 'border-ink bg-action text-on-action' : 'border-line bg-card text-ink hover:border-ink'}`

/** Every number gets presets for speed, a − and + for small steps, and an exact box. The value can never leave min to max. */
export default function NumberField({ id, label, value, onChange, min, max, presets, noLimit, unit }: NumberFieldProps) {
  const clamp = (n: number) => Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : min
  const step = (delta: number) => onChange(clamp((value ?? min) + delta))
  return <fieldset className="min-w-0">
    <legend className="font-label text-[10px] uppercase tracking-wider text-muted">{label}</legend>
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {presets.map(preset => <button key={preset} type="button" aria-pressed={value === preset} onClick={() => onChange(preset)} className={pill(value === preset)}>{preset}</button>)}
      {noLimit && <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={pill(value === null)}>No limit</button>}
    </div>
    <div className="mt-1.5 flex items-center gap-1.5">
      <button type="button" aria-label={`Less: ${label}`} disabled={value !== null && value <= min} onClick={() => step(-1)} className="key !size-9 !min-w-0 text-lg disabled:opacity-40">−</button>
      <input id={id} type="number" inputMode="numeric" aria-label={`${label}, exact`} min={min} max={max} step={1} value={value ?? ''} placeholder={noLimit ? 'No limit' : undefined}
        onChange={event => onChange(noLimit && event.target.value === '' ? null : clamp(event.target.valueAsNumber))} className="h-9 w-24 border-2 border-line bg-card px-2 text-center text-sm" />
      <button type="button" aria-label={`More: ${label}`} disabled={value !== null && value >= max} onClick={() => step(1)} className="key !size-9 !min-w-0 text-lg disabled:opacity-40">+</button>
      {unit && <span className="text-xs text-muted">{unit}</span>}
    </div>
  </fieldset>
}
