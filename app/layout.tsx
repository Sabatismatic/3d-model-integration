import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, DM_Sans } from 'next/font/google'
import './globals.css'

const display = Cormorant_Garamond({ subsets: ['latin'], variable: '--font-display', weight: ['400', '500', '600'] })
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = { title: 'A Little Christmas Magic for Hoorsa', description: 'A starry Christmas world full of little wonders, made for Hoorsa.' }
export const viewport: Viewport = { themeColor: '#101b38' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className="bg-background"><body className={`${display.variable} ${sans.variable} font-sans antialiased`}>{children}</body></html> }
