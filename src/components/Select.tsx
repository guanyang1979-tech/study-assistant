import { useState, useRef, useEffect } from 'react'

interface SelectOption {
  label: string
  value: string
}

interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  className?: string
  style?: React.CSSProperties
  isDark?: boolean
}

export default function Select({ value, onChange, options, placeholder = '请选择', className = '', style, isDark = true }: SelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIdx, setHighlightedIdx] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selected = options.find(o => o.value === value)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (isOpen && highlightedIdx >= 0 && listRef.current) {
      const item = listRef.current.children[highlightedIdx] as HTMLElement
      item?.scrollIntoView({ block: 'nearest' })
    }
  }, [isOpen, highlightedIdx])

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        setIsOpen(true)
        setHighlightedIdx(options.findIndex(o => o.value === value))
      }
      return
    }

    switch (e.key) {
      case 'Escape':
        setIsOpen(false)
        break
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIdx(prev => Math.min(prev + 1, options.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIdx(prev => Math.max(prev - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (highlightedIdx >= 0 && highlightedIdx < options.length) {
          onChange(options[highlightedIdx].value)
          setIsOpen(false)
        }
        break
    }
  }

  function handleSelect(val: string) {
    onChange(val)
    setIsOpen(false)
  }

  const textColor = isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)'
  const textMuted = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)'
  const dropdownBg = isDark
    ? 'linear-gradient(145deg, #1a1a24 0%, #14141c 100%)'
    : 'linear-gradient(145deg, #ffffff 0%, #f8f8fa 100%)'
  const dropdownBorder = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)'
  const optionText = isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)'
  const optionTextActive = isDark ? 'rgba(96,165,250,0.9)' : 'rgba(37,99,235,0.9)'
  const optionHover = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'
  const optionActiveBg = isDark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.08)'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        className="w-full px-3 py-2 rounded-lg text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-white/20"
        style={{
          ...style,
          color: selected ? textColor : textMuted,
        }}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <svg
          className={`w-4 h-4 flex-shrink-0 ml-2 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          style={{ color: textMuted }}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          ref={listRef}
          className="absolute z-50 w-full mt-1 rounded-lg py-1 max-h-60 overflow-y-auto"
          style={{
            background: dropdownBg,
            border: `1px solid ${dropdownBorder}`,
            boxShadow: isDark ? '0 10px 40px rgba(0,0,0,0.5)' : '0 10px 40px rgba(0,0,0,0.12)',
          }}
        >
          {options.map((option, idx) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option.value)}
              onMouseEnter={() => setHighlightedIdx(idx)}
              className="w-full px-3 py-2 text-sm text-left transition-colors"
              style={{
                color: option.value === value ? optionTextActive : optionText,
                background: highlightedIdx === idx
                  ? optionHover
                  : option.value === value
                    ? optionActiveBg
                    : 'transparent',
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
