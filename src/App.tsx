import { useEffect } from 'react'
import { Footprints, ListOrdered, MapPin, Medal, Monitor, Moon, Sun, UserRound, type LucideIcon } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RaceBrowser } from '@/features/races/RaceBrowser'
import { JubileeClub } from '@/features/jubilee/JubileeClub'
import { RunnerProfile } from '@/features/runner/RunnerProfile'
import { useUrlSync } from '@/routing/useUrlSync'
import { TownScan } from '@/features/townScan/TownScan'
import { setLang, setTab, setTheme, type AppTab } from '@/features/ui/uiSlice'
import { LANGS, saveLang, useLang, useT } from '@/i18n'
import { cn } from '@/lib/utils'
import { applyTheme, saveTheme, THEME_MODES, watchSystemTheme, type ThemeMode } from '@/theme'
import { useAppDispatch, useAppSelector } from '@/store/hooks'

export default function App() {
  const dispatch = useAppDispatch()
  const tab = useAppSelector((s) => s.ui.tab)
  const theme = useAppSelector((s) => s.ui.theme)
  const lang = useLang()
  const t = useT()
  useUrlSync()
  const [footerBefore, footerAfter = ''] = t.app.footer.split('results.futanet.hu')

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.app.title
    saveLang(lang)
  }, [lang, t])

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
    if (theme === 'system') return watchSystemTheme(() => applyTheme('system'))
  }, [theme])

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => dispatch(setTab(v as AppTab))}
      className="flex min-h-svh flex-col gap-0"
    >
      <header className="bg-header/55 text-header-foreground border-header-foreground/15 sticky top-0 z-50 border-b backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* brand mark: coral disc, as in the reference's logo */}
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ff6b54] text-[#172238]">
              <Footprints className="size-5" />
            </span>
            <span className="font-display text-2xl font-extrabold tracking-[-0.04em]">BSI</span>
          </div>
          {/* the reference's header nav; on phones it drops to its own scrollable row */}
          <TabsList className="order-last -mx-1 h-auto w-[calc(100%+0.5rem)] justify-start gap-1 overflow-x-auto px-1 md:order-none md:mx-0 md:w-auto md:overflow-visible md:px-0">
            {NAV.map(({ value, Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="text-header-foreground h-9 flex-none border-transparent px-3.5"
              >
                <Icon /> {t.app.tabs[value]}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="flex shrink-0 items-center gap-2">
            <Segmented label={t.app.theme}>
              {THEME_MODES.map((m) => {
                const Icon = THEME_ICONS[m]
                return (
                  <SegmentButton
                    key={m}
                    active={theme === m}
                    onClick={() => dispatch(setTheme(m))}
                    title={t.app.themes[m]}
                  >
                    <Icon className="size-3.5" />
                  </SegmentButton>
                )
              })}
            </Segmented>
            <Segmented label={t.app.language}>
              {LANGS.map((l) => (
                <SegmentButton key={l} active={lang === l} onClick={() => dispatch(setLang(l))} lang={l}>
                  <span className="uppercase">{l}</span>
                </SegmentButton>
              ))}
            </Segmented>
          </div>
        </div>
      </header>

      <section>
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 pt-14 pb-10 text-center sm:px-6 sm:pt-20">
          <h1 className="text-5xl leading-[0.9] tracking-[-0.045em] uppercase sm:text-7xl lg:text-8xl">
            <TwoToneTitle text={t.app.title} />
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg leading-relaxed sm:text-xl">{t.app.intro}</p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6">
          <TabsContent value="races">
            <RaceBrowser />
          </TabsContent>
          <TabsContent value="town">
            <TownScan />
          </TabsContent>
          <TabsContent value="runner">
            <RunnerProfile />
          </TabsContent>
          {/* the club's lists are a separate download, so the tab only loads them when opened */}
          <TabsContent value="jubilee">
            <JubileeClub />
          </TabsContent>
      </main>

      {/* blue footer band with an oversized wordmark, after the reference */}
      <footer className="overflow-hidden rounded-t-[3rem] bg-[#3558ec] text-[#fff6db]">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pt-12 sm:px-6">
          <p className="max-w-2xl text-base sm:text-lg">
            {footerBefore}
            <a
              href="https://results.futanet.hu"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline underline-offset-4 hover:no-underline"
            >
              results.futanet.hu
            </a>
            {footerAfter}
          </p>
          <p
            aria-hidden
            className="font-display -mb-[0.18em] text-[clamp(2.5rem,8vw,7rem)] leading-none font-extrabold tracking-[-0.05em] whitespace-nowrap uppercase"
          >
            {t.app.title}
          </p>
        </div>
      </footer>
    </Tabs>
  )
}

/** The reference's two-colour headline: last word in brick red, the rest in blue. */
function TwoToneTitle({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ')
  return (
    <>
      <span className="text-[#3558ec] dark:text-[#9db1ff]">{text.slice(0, cut + 1)}</span>
      <span className="text-[#c43320] dark:text-[#ff6b54]">{text.slice(cut + 1)}.</span>
    </>
  )
}

const NAV: { value: AppTab; Icon: LucideIcon }[] = [
  { value: 'races', Icon: ListOrdered },
  { value: 'town', Icon: MapPin },
  { value: 'runner', Icon: UserRound },
  { value: 'jubilee', Icon: Medal },
]

const THEME_ICONS: Record<ThemeMode, LucideIcon> = { light: Sun, dark: Moon, system: Monitor }

/** A small group of mutually exclusive buttons (theme, language). */
function Segmented({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="border-header-foreground flex gap-0.5 rounded-full border-[1.5px] p-0.5 text-xs font-semibold">
      {children}
    </div>
  )
}

function SegmentButton(props: {
  active: boolean
  onClick: () => void
  /** tooltip and accessible name for icon-only buttons */
  title?: string
  lang?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      lang={props.lang}
      title={props.title}
      aria-label={props.title}
      aria-pressed={props.active}
      onClick={props.onClick}
      className={cn(
        'flex h-7 min-w-8 items-center justify-center rounded-full px-2.5 transition-colors',
        props.active
          ? 'bg-header-foreground text-header'
          : 'text-header-foreground/75 hover:text-header-foreground hover:bg-header-foreground/10',
      )}
    >
      {props.children}
    </button>
  )
}
