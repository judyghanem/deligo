import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Eye, EyeOff, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-field border bg-white text-[0.93rem] text-ink placeholder:text-stone-400 transition-[border,box-shadow,background] duration-150 focus:outline-none focus:ring-4 disabled:bg-stone-50 disabled:text-stone-500';
const ok = 'border-stone-200 hover:border-stone-300 focus:border-brand-500 focus:ring-brand-100';
const bad = 'border-danger bg-danger-soft/40 focus:border-danger focus:ring-coral-100';

type Wrap = {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Shows "(optional)" after the label. */
  optional?: boolean;
  /** Shows a required asterisk after the label. */
  requiredMark?: boolean;
  className?: string;
};

function Shell({ id, label, error, hint, optional, requiredMark, className, children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[0.82rem] font-semibold text-ink">
        {label}
        {requiredMark && (
          <span className="ml-0.5 text-coral-500" aria-hidden>
            *
          </span>
        )}
        {optional && <span className="ml-1 font-normal text-stone-500">(optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-[0.78rem] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[0.78rem] text-stone-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'adornment'> &
  Wrap & {
    /** Leading icon inside the field. */
    icon?: ReactNode;
    /** Leading text/adornment (e.g. a flag) shown before the value. */
    adornment?: ReactNode;
  };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, optional, requiredMark, className, type = 'text', icon, adornment, ...rest },
  ref,
) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const lead = icon || adornment;
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional} requiredMark={requiredMark} className={className}>
      <div className="group relative">
        {lead && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-2 pl-3.5 text-stone-400 transition-colors group-focus-within:text-brand-600">
            {icon && <span className="[&>svg]:size-[1.05rem]">{icon}</span>}
            {adornment && <span className="flex items-center gap-1.5 border-r border-stone-200 pr-2.5 text-sm font-medium text-ink-soft">{adornment}</span>}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          type={isPassword && show ? 'text' : type}
          aria-invalid={!!error || undefined}
          aria-required={requiredMark || undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cn(control, 'h-11 px-3.5', error ? bad : ok, icon && !adornment && 'pl-10', adornment && 'pl-[4.4rem]', isPassword && 'pr-11')}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-stone-400 hover:text-ink"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff className="size-[1.05rem]" /> : <Eye className="size-[1.05rem]" />}
          </button>
        )}
      </div>
    </Shell>
  );
});

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> &
  Wrap & { options: { value: string | number; label: string }[]; placeholder?: string; icon?: ReactNode };

/** Pick an existing record by NAME (requirement 3.1.e); the value is the id. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, optional, requiredMark, className, options, placeholder = 'Choose…', icon, ...rest },
  ref,
) {
  const id = useId();
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional} requiredMark={requiredMark} className={className}>
      <div className="group relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-stone-400 group-focus-within:text-brand-600 [&>svg]:size-[1.05rem]">
            {icon}
          </span>
        )}
        <select
          ref={ref}
          id={id}
          aria-invalid={!!error || undefined}
          className={cn(control, 'h-11 appearance-none px-3.5 pr-10', icon && 'pl-10', error ? bad : ok)}
          {...rest}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
      </div>
    </Shell>
  );
});
