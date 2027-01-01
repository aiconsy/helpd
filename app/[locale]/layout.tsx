import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { hasLocale } from 'next-intl'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { routing } from '@/i18n/routing'
import '../globals.css'

export const metadata: Metadata = {
  title: 'HelpD Logistics Support',
  description: 'Support application for logistics factory workers',
  manifest: '/manifest.json'
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3B82F6'
  // `maximumScale: 1` / `userScalable: false` used to be set here. They block
  // pinch-zoom, which fails WCAG 2.5.5 and 1.4.4 for anyone who needs to
  // magnify, so they are gone.
}

interface LocaleLayoutProps {
  children: React.ReactNode
  // Next.js 15+: dynamic route params are async (a Promise to be awaited).
  params: Promise<{ locale: string }>
}

// The <html> element has to be rendered by the layout that knows the locale:
// it used to be hard-coded to lang="en" in a root layout above `[locale]`, so
// German, Spanish and Italian pages were announced to screen readers as English.
export default async function LocaleLayout({
  children,
  params
}: LocaleLayoutProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  const messages = await getMessages()

  return (
    <html lang={locale}>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="HelpD" />
      </head>
      <body>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <div className="min-h-screen bg-gray-50">
            {/* Header with language switcher */}
            <header className="bg-white shadow-xs border-b border-gray-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                  <div className="flex items-center">
                    {/* Not a heading: every page already renders its own h1. */}
                    <p className="text-xl font-bold text-gray-900">HelpD</p>
                  </div>
                  <LanguageSwitcher currentLocale={locale} />
                </div>
              </div>
            </header>

            {/* Main content */}
            <main>
              {children}
            </main>
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
