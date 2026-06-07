import { useState } from 'react'

const EyeOpen = () => <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/></svg>
const EyeOff  = () => <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd"/><path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.064 7 9.542 7 .847 0 1.669-.105 2.454-.303z"/></svg>

export default function FormInput({
  label, name, type='text', value, onChange,
  placeholder='', error, required=false,
  options=[], inputProps={}, hint,
}) {
  const [show, setShow] = useState(false)
  const base  = `input-field ${error ? 'input-error' : ''}`
  const rtype = type === 'password' ? (show ? 'text' : 'password') : type

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="input-label">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-stone-400 -mt-0.5 mb-1">{hint}</p>}

      {type === 'select' ? (
        <select id={name} name={name} value={value} onChange={onChange}
                required={required}
                className={`${base} appearance-none cursor-pointer`} {...inputProps}>
          <option value="" disabled>{placeholder || 'Select…'}</option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <div className="relative">
          <input id={name} name={name} type={rtype} value={value}
                 onChange={onChange} placeholder={placeholder}
                 required={required}
                 className={`${base} ${type==='password'?'pr-10':''}`}
                 {...inputProps} />
          {type === 'password' && (
            <button type="button" tabIndex={-1}
                    onClick={() => setShow(s=>!s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
              {show ? <EyeOff/> : <EyeOpen/>}
            </button>
          )}
        </div>
      )}
      {error && <p className="text-xs text-red-500 font-medium mt-0.5 animate-fade-in">{error}</p>}
    </div>
  )
}
