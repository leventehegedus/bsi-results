import { useEffect } from 'react'
import { ListOrdered, MapPin, Medal, Monitor, Moon, Sun, UserRound, type LucideIcon } from 'lucide-react'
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
import { photos, type PhotoSource } from '@/assets/photos'
import { HeroPhoto, Photo } from '@/components/Photo'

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
      <header className="bg-header/95 text-header-foreground sticky top-0 z-50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
          <span className="text-lg font-medium tracking-[-0.03em] uppercase">{t.app.title}</span>
          {/* the reference's mono nav; on phones it drops to its own scrollable row */}
          <TabsList className="order-last -mx-1 h-auto w-[calc(100%+0.5rem)] justify-start gap-5 overflow-x-auto border-0 p-0 px-1 md:order-none md:mx-0 md:w-auto md:overflow-visible md:px-0">
            {NAV.map(({ value, Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="mono-label text-[0.72rem] text-header-foreground/80 dark:text-header-foreground/80 hover:text-header-foreground data-[state=active]:text-header-foreground dark:data-[state=active]:text-header-foreground h-9 flex-none px-0 hover:bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-[inset_0_-2px_0_var(--color-brand)] data-[state=active]:hover:bg-transparent"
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
                  {l}
                </SegmentButton>
              ))}
            </Segmented>
          </div>
        </div>
      </header>

      {/* dark hero band over a black-and-white photo, one per tab, as on futotempo */}
      <section className="bg-header text-header-foreground relative isolate">
        <HeroPhoto key={tab} src={HERO_PHOTOS[tab]} />
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
          <h1 className="text-5xl leading-[0.95] tracking-[-0.05em] uppercase sm:text-7xl lg:text-[5.5rem]">
            <HeroTitle text={t.app.title} />
          </h1>
          <p className="text-header-foreground/85 max-w-xl text-lg leading-relaxed">{t.app.intro}</p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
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

      {/* futotempo's photo pair above the footer */}
      <div aria-hidden className="mx-auto grid w-full max-w-7xl grid-cols-[2fr_1fr] gap-6 px-4 pt-6 pb-4 sm:gap-10 sm:px-6">
        <Photo src={photos.legs} className="h-48 sm:h-72" />
        <Photo src={photos.shoe} className="h-48 sm:h-72" />
      </div>

      <Marquee words={t.app.marquee} />

      <footer className="bg-muted text-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 pt-14 pb-8 sm:px-6">
          <p className="max-w-2xl text-sm">
            {footerBefore}
            <a
              href="https://results.futanet.hu"
              target="_blank"
              rel="noreferrer"
              className="decoration-brand font-medium underline underline-offset-4 hover:decoration-2"
            >
              results.futanet.hu
            </a>
            {footerAfter}
          </p>
          {/* the reference's hairline with orange "+" marks at both ends */}
          <div aria-hidden className="text-brand flex items-center gap-1 text-lg leading-none">
            <span>+</span>
            <span className="bg-foreground/35 h-px flex-1" />
            <span>+</span>
          </div>
          <p aria-hidden className="text-[clamp(2.5rem,8vw,6.5rem)] leading-[0.95] font-medium tracking-[-0.05em] uppercase">
            <TwoToneTitle text={t.app.title} />
          </p>
          <p className="mono-label text-muted-foreground border-foreground/35 border-t pt-6">
            © {YEAR} {t.app.title}
          </p>
        </div>
      </footer>
    </Tabs>
  )
}

/** The reference's two-tone headline: last word in signal orange, the rest in the surrounding ink. */
/**
 * The hero's two-line headline: each line slides up out of its own mask (see .hero-line),
 * the last word in orange, as on futotempo.
 */
function HeroTitle({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ')
  return (
    <>
      <span className="hero-line block overflow-hidden pt-[0.14em]">
        <span>{text.slice(0, cut)}</span>
      </span>
      <span className="hero-line block overflow-hidden pt-[0.14em]">
        <span className="text-brand">{text.slice(cut + 1)}.</span>
      </span>
    </>
  )
}

/** Huge looping band of race distances above the footer; decorative, hidden from assistive tech. */
function Marquee({ words }: { words: readonly string[] }) {
  // Two identical halves: the animation moves by exactly one half, so the loop is seamless.
  const half = (
    <span className="flex shrink-0 items-center gap-[0.4em] pr-[0.4em]">
      {words.map((w) => (
        <span key={w} className="flex items-center gap-[0.4em]">
          {w}
          <span className="text-brand">+</span>
        </span>
      ))}
    </span>
  )
  return (
    <div aria-hidden="true" className="overflow-hidden py-6 select-none md:py-10">
      <div className="marquee-track text-foreground/10 flex w-max text-[clamp(3.5rem,10vw,9rem)] leading-none font-medium tracking-[-0.05em] uppercase">
        {half}
        {half}
      </div>
    </div>
  )
}

function TwoToneTitle({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ')
  return (
    <>
      {text.slice(0, cut + 1)}
      <span className="text-brand">{text.slice(cut + 1)}.</span>
    </>
  )
}

const YEAR = new Date().getFullYear()

const HERO_PHOTOS: Record<AppTab, PhotoSource> = {
  races: photos.crowd,
  town: photos.street,
  runner: photos.dusk,
  jubilee: photos.hill,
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
    <div role="group" aria-label={label} className="border-header-foreground/35 flex gap-0.5 border p-0.5">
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
        'mono-label flex h-7 min-w-8 items-center justify-center px-2 transition-colors',
        props.active
          ? 'bg-header-foreground text-header'
          : 'text-header-foreground/75 hover:text-header-foreground hover:bg-header-foreground/10',
      )}
    >
      {props.children}
    </button>
  )
}
