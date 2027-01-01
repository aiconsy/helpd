'use client'

import { useState, useRef, useEffect } from 'react'
import { Globe, ChevronDown } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

const languages = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' }
] as const

const LISTBOX_ID = 'language-listbox'

interface LanguageSwitcherProps {
  currentLocale: string
}

export default function LanguageSwitcher({ currentLocale }: LanguageSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations()

  const currentLanguage = languages.find(lang => lang.code === currentLocale) || languages[0]

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close dropdown on escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])

  // Move focus into the list when it opens, the way a listbox is expected to work.
  useEffect(() => {
    if (!isOpen) return
    const selected = languages.findIndex((language) => language.code === currentLocale)
    optionRefs.current[selected === -1 ? 0 : selected]?.focus()
  }, [isOpen, currentLocale])

  const handleLanguageChange = (locale: string) => {
    // Remove the current locale from the pathname and add the new one
    const pathWithoutLocale = pathname.replace(`/${currentLocale}`, '') || '/'
    const newPath = `/${locale}${pathWithoutLocale}`
    router.push(newPath)
    setIsOpen(false)
  }

  // Arrow keys, Home/End and Escape inside the list. Enter and Space are left to
  // the buttons themselves: handling them here as well fired the change twice.
  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const count = languages.length
    const currentIndex = Number(
      (document.activeElement as HTMLElement | null)?.dataset.index ?? -1
    )
    const focusOption = (index: number) => {
      event.preventDefault()
      optionRefs.current[(index + count) % count]?.focus()
    }

    switch (event.key) {
      case 'ArrowDown':
        focusOption(currentIndex + 1)
        break
      case 'ArrowUp':
        focusOption(currentIndex - 1)
        break
      case 'Home':
        focusOption(0)
        break
      case 'End':
        focusOption(count - 1)
        break
      case 'Escape':
        event.preventDefault()
        setIsOpen(false)
        triggerRef.current?.focus()
        break
      case 'Tab':
        setIsOpen(false)
        break
      default:
        break
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 transition-colors duration-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? LISTBOX_ID : undefined}
        aria-label={t('a11y.currentLanguage', { language: currentLanguage.name })}
      >
        <Globe className="w-4 h-4 text-gray-600" aria-hidden="true" />
        <span className="text-lg" aria-hidden="true">
          {currentLanguage.flag}
        </span>
        <span className="text-sm font-medium text-gray-700 hidden sm:block">
          {currentLanguage.name}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-600 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={LISTBOX_ID}
          className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
          role="listbox"
          aria-label={t('a11y.languageMenu')}
          onKeyDown={handleListKeyDown}
        >
          <div className="py-1">
            {languages.map((language, index) => (
              <button
                key={language.code}
                ref={(element) => {
                  optionRefs.current[index] = element
                }}
                type="button"
                data-index={index}
                onClick={() => handleLanguageChange(language.code)}
                className={`w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors duration-200 focus:outline-hidden focus:bg-gray-50 ${
                  currentLocale === language.code ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                }`}
                role="option"
                aria-selected={currentLocale === language.code}
                lang={language.code}
              >
                <span className="text-lg" aria-hidden="true">
                  {language.flag}
                </span>
                <span className="text-sm font-medium">{language.name}</span>
                {currentLocale === language.code && (
                  <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full" aria-hidden="true"></div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
