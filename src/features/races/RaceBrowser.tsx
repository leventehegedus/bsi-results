import { useMemo, useRef, useState } from 'react'
import { ChevronRight, LayoutGrid, List, Search, Star, X } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useLang, useT } from '@/i18n'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { ResultsPanel } from '@/features/results/ResultsPanel'
import { selectRace } from '@/features/results/resultsSlice'
import { toggleRace, type FavouriteRace } from '@/features/favourites/favouritesSlice'
import { selectEventsByYear, setQuery, type VisibleEvent, type YearGroup } from './racesSlice'
import { useRaceCatalogueQuery, useRaceQuery } from '@/api/futanetApi'
import type { RaceListItem } from '@/api/types'

const MAX_VISIBLE = 150
const CURRENT_YEAR = String(new Date().getFullYear())
const CODE_RE = /^\d{4}[a-z0-9_]+$/i
/** The list and the results sit side by side from Tailwind's `lg` breakpoint up. */
const SIDE_BY_SIDE = '(min-width: 1024px)'
const VIEW_KEY = 'bsi:raceView'
type RaceView = 'list' | 'tiles'

function loadView(): RaceView {
  try {
    return localStorage.getItem(VIEW_KEY) === 'tiles' ? 'tiles' : 'list'
  } catch {
    return 'list'
  }
}

export function RaceBrowser() {
  const dispatch = useAppDispatch()
  const t = useT()
  const query = useAppSelector((s) => s.races.query)
  const catalogue = useRaceCatalogueQuery()
  const status = catalogue.isError ? 'failed' : catalogue.isSuccess ? 'succeeded' : 'loading'
  const years = useAppSelector(selectEventsByYear)
  const selectedId = useAppSelector((s) => s.results.raceId)
  const favourites = useAppSelector((s) => s.favourites.races)
  // explicit open/closed choices; otherwise groups open when searching or holding the selected race
  const [openState, setOpenState] = useState<Record<string, boolean>>({})
  const searching = query.trim() !== ''
  const eventCount = years.reduce((n, y) => n + y.events.length, 0)
  const raceCount = years.reduce((n, y) => n + y.raceCount, 0)
  // while searching, only years with matches are listed
  const shownYears = searching ? years.filter((y) => y.events.length) : years
  const resultsRef = useRef<HTMLDivElement>(null)
  const [view, setViewState] = useState<RaceView>(loadView)
  const setView = (v: RaceView) => {
    setViewState(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      // private mode: the choice just isn't remembered
    }
  }

  /** Select a race; on small screens, where the results are below the list, scroll to them. */
  const openRace = (id: string) => {
    dispatch(selectRace(id))
    // tiles always put the results below; the list only does on small screens
    if (view === 'list' && window.matchMedia(SIDE_BY_SIDE).matches) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // after the panel has rendered for the new race
    requestAnimationFrame(() =>
      resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }),
    )
  }


  const openCode = status === 'succeeded' && eventCount === 0 && CODE_RE.test(query.trim()) && (
    <button type="button" className="text-sm underline underline-offset-4" onClick={() => openRace(query.trim())}>
      {t.races.openCode} <span className="font-mono">{query.trim()}</span>
    </button>
  )
  const header = (
    <CardHeader>
      <CardTitle>{t.races.title}</CardTitle>
      <CardAction>
        <ViewToggle view={view} onChange={setView} />
      </CardAction>
    </CardHeader>
  )
  const controls = (
    <>
      <div className="relative">
        <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          className="pl-8"
          placeholder={t.races.search}
          value={query}
          onChange={(e) => dispatch(setQuery(e.target.value))}
        />
      </div>

      {status === 'failed' && (
        <Alert variant="destructive">
          <AlertTitle>{t.races.loadFailed}</AlertTitle>
          {catalogue.error && 'message' in catalogue.error && (
            <AlertDescription>{catalogue.error.message}</AlertDescription>
          )}
        </Alert>
      )}

      <div className="text-muted-foreground text-xs">
        {status === 'succeeded' &&
          t.races.summary(eventCount.toLocaleString('hu-HU'), raceCount.toLocaleString('hu-HU'))}
      </div>

      {favourites.length > 0 && !searching && (
        <FavouriteRaces
          races={favourites}
          selectedId={selectedId}
          onSelect={openRace}
          onRemove={(race) => dispatch(toggleRace(race))}
        />
      )}
    </>
  )
  // keyed so the filter form resets when another race is picked
  const results = (
    <div ref={resultsRef} className="min-w-0 scroll-mt-20">
      <ResultsPanel key={selectedId ?? 'none'} />
    </div>
  )

  if (view === 'tiles')
    return (
      <div className="flex flex-col gap-6">
        <Card className="min-w-0 gap-4">
          {header}
          <CardContent className="flex flex-col gap-4">
            {controls}
            <RaceTiles
              years={shownYears}
              loading={status === 'loading'}
              searching={searching}
              selectedId={selectedId}
              onSelect={openRace}
            />
            {openCode}
          </CardContent>
        </Card>
        {/* the empty state says "pick a race on the left", which only fits the list view */}
        {selectedId && results}
      </div>
    )

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <Card className="min-w-0 gap-4 lg:sticky lg:top-6 lg:max-h-[calc(100svh-3rem)] lg:self-start">
        {header}
        <CardContent className="flex min-h-0 flex-col gap-3">
          {controls}

          <ul className="-mx-2 max-h-[60svh] overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1">
            {status === 'loading' &&
              Array.from({ length: 10 }, (_, i) => (
                <li key={i} className="px-2 py-1.5">
                  <Skeleton className="h-9 w-full" />
                </li>
              ))}
            {status === 'succeeded' &&
              shownYears.map((y) => {
                const key = `year:${y.year}`
                return (
                  <YearSection
                    key={y.year}
                    group={y}
                    open={
                      openState[key] ??
                      (searching ||
                        y.year === CURRENT_YEAR ||
                        y.events.some((e) => e.races.some((r) => r.id === selectedId)))
                    }
                    onOpenChange={(o) => setOpenState((m) => ({ ...m, [key]: o }))}
                    isOpen={(ev) => openState[ev.key] ?? (ev.partial || ev.races.some((r) => r.id === selectedId))}
                    onEventOpenChange={(ev, o) => setOpenState((m) => ({ ...m, [ev.key]: o }))}
                    selectedId={selectedId}
                    onSelect={openRace}
                  />
                )
              })}
            {openCode && <li className="px-2 py-2">{openCode}</li>}
          </ul>
        </CardContent>
      </Card>

      {results}
    </div>
  )
}

/** Saved races, pinned above the year list for one-click access. */
function FavouriteRaces(props: {
  races: FavouriteRace[]
  selectedId: string | null
  onSelect: (id: string) => void
  onRemove: (race: FavouriteRace) => void
}) {
  const t = useT()
  return (
    <section className="flex flex-col gap-1 border-b pb-2">
      <h3 className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
        <Star className="fill-brand text-brand size-3.5" /> {t.favourites.title}
      </h3>
      <ul className="-mx-2 max-h-48 overflow-y-auto">
        {props.races.map((r) => (
          <li key={r.id} className="group/fav flex items-center gap-1">
            <button
              type="button"
              onClick={() => props.onSelect(r.id)}
              className={cn(
                'min-w-0 flex-1 rounded-md px-2 py-1.5 text-left transition-colors',
                props.selectedId === r.id
                  ? 'bg-primary text-primary-foreground shadow-[inset_4px_0_0_var(--color-brand)]'
                  : 'hover:bg-accent',
              )}
            >
              <span className="block truncate text-sm font-medium">{r.name}</span>
              <span
                className={cn(
                  'block text-xs',
                  props.selectedId === r.id ? 'text-primary-foreground/85' : 'text-muted-foreground',
                )}
              >
                {r.date}
              </span>
            </button>
            <button
              type="button"
              aria-label={t.favourites.remove}
              title={t.favourites.remove}
              onClick={() => props.onRemove(r)}
              className="text-muted-foreground hover:bg-accent hover:text-foreground rounded p-1 opacity-0 transition-opacity group-hover/fav:opacity-100 focus-visible:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** One year of events; its contents are only rendered (and fetched) while open. */
function YearSection(props: {
  group: YearGroup
  open: boolean
  onOpenChange: (open: boolean) => void
  isOpen: (ev: VisibleEvent) => boolean
  onEventOpenChange: (ev: VisibleEvent, open: boolean) => void
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const { group: g } = props
  const t = useT()
  return (
    <li>
      <Collapsible open={props.open} onOpenChange={props.onOpenChange}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="hover:bg-accent group bg-card sticky top-0 z-10 flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-left transition-colors"
          >
            <ChevronRight className="text-muted-foreground size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
            <span className="text-primary flex-1 text-sm font-semibold">{g.year}</span>
            <span className="text-muted-foreground text-xs">
              {g.events.length ? t.races.yearSummary(g.events.length, g.raceCount) : t.races.noRaces}
            </span>
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="ml-2">
            {g.events.slice(0, MAX_VISIBLE).map((ev) =>
              ev.races.length === 1 ? (
                <li key={ev.key}>
                  <RaceItem
                    race={ev.races[0]}
                    selected={props.selectedId === ev.races[0].id}
                    onSelect={props.onSelect}
                  />
                </li>
              ) : (
                <EventGroup
                  key={ev.key}
                  event={ev}
                  open={props.isOpen(ev)}
                  onOpenChange={(o) => props.onEventOpenChange(ev, o)}
                  selectedId={props.selectedId}
                  onSelect={props.onSelect}
                />
              ),
            )}
            {g.events.length > MAX_VISIBLE && (
              <li className="text-muted-foreground px-2 py-2 text-xs">
                {t.races.showingFirst(MAX_VISIBLE)}
              </li>
            )}
            {!g.events.length && (
              <li className="text-muted-foreground px-2 py-2 text-xs">{t.races.noListsThisYear}</li>
            )}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

function EventGroup(props: {
  event: VisibleEvent
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const { event: ev } = props
  const duplicates = useMemo(() => duplicateNames(ev.races), [ev.races])
  const dates = ev.from === ev.to ? ev.from : `${ev.from} – ${ev.to.slice(5)}`
  return (
    <li>
      <Collapsible open={props.open} onOpenChange={props.onOpenChange}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="hover:bg-accent group flex w-full items-start gap-1.5 rounded-md px-2 py-1.5 text-left transition-colors"
          >
            <ChevronRight className="text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium" title={ev.label}>
                {/* the year is already on the year group */}
                {ev.label.replace(new RegExp(`\\s+${ev.from.slice(0, 4)}$`), '')}
              </span>
              <span className="text-muted-foreground block text-xs">{dates}</span>
            </span>
            <Badge variant="brand" className="mt-0.5">
              {ev.races.length}
            </Badge>
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="border-primary/25 ml-4 border-l-2 pl-2">
            {ev.races.map((r) => (
              <li key={r.id}>
                <RaceItem
                  race={r}
                  needsFullName={duplicates.has(r.name)}
                  selected={props.selectedId === r.id}
                  onSelect={props.onSelect}
                />
              </li>
            ))}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

/** Short names used by more than one list of an event ("5 km", "Fut a cég"). */
function duplicateNames(races: RaceListItem[]) {
  const count = new Map<string, number>()
  for (const r of races) count.set(r.name, (count.get(r.name) ?? 0) + 1)
  return new Set([...count].filter(([, n]) => n > 1).map(([name]) => name))
}

function RaceItem(props: {
  race: RaceListItem
  /**
   * The short name isn't unique within the event: show the full name ("LED's Run -
   * 5 km - 20:00"), which only comes with the race metadata. Items are only
   * rendered while their event is open, so it's fetched (and cached) on demand.
   */
  needsFullName?: boolean
  selected: boolean
  onSelect: (id: string) => void
}) {
  const r = props.race
  const t = useT()
  const { data: meta } = useRaceQuery(r.id, { skip: !props.needsFullName })
  const name = meta?.nev || r.name
  return (
    <button
      type="button"
      onClick={() => props.onSelect(r.id)}
      className={cn(
        'w-full rounded-md px-2 py-1.5 text-left transition-colors',
        // selected: primary fill with an orange edge
        props.selected
          ? 'bg-primary text-primary-foreground shadow-[inset_4px_0_0_var(--color-brand)]'
          : 'hover:bg-accent',
      )}
    >
      <div className="text-sm font-medium break-words">{name}</div>
      <div className={cn('text-xs', props.selected ? 'text-primary-foreground/85' : 'text-muted-foreground')}>
        {r.date}
        {meta?.meret === 0 && ` · ${t.races.noResults}`}
      </div>
    </button>
  )
}

/** List / tiles switch, styled like the header's segmented pills. */
function ViewToggle(props: { view: RaceView; onChange: (v: RaceView) => void }) {
  const t = useT()
  const options = [
    { v: 'list' as const, Icon: List, label: t.races.viewList },
    { v: 'tiles' as const, Icon: LayoutGrid, label: t.races.viewTiles },
  ]
  return (
    <div role="group" aria-label={t.races.view} className="border-foreground flex gap-0.5 rounded-full border-[1.5px] p-0.5">
      {options.map(({ v, Icon, label }) => (
        <button
          key={v}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={props.view === v}
          onClick={() => props.onChange(v)}
          className={cn(
            'flex h-7 w-8 items-center justify-center rounded-full transition-colors',
            props.view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
          )}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  )
}

/** Date-block fills from the reference's schedule rows; navy text reads on all of them. */
/** Lists shown on a tile before "+N more". */
const TILE_PILLS = 6
const TILE_FILLS = ['bg-[#ff6b54]', 'bg-[#c4b2f2]', 'bg-[#9db1ff]', 'bg-[#bce3b4]']

/** Events as a grid of tiles, one year at a time (all years while searching). */
function RaceTiles(props: {
  years: YearGroup[]
  loading: boolean
  searching: boolean
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const t = useT()
  const withEvents = props.years.filter((y) => y.events.length)
  const selectedYear = withEvents.find((y) => y.events.some((e) => e.races.some((r) => r.id === props.selectedId)))?.year
  const [year, setYear] = useState<string | null>(null)
  const active = year ?? selectedYear ?? withEvents[0]?.year
  const events = props.searching
    ? withEvents.flatMap((y) => y.events)
    : (withEvents.find((y) => y.year === active)?.events ?? [])

  if (props.loading)
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    )

  return (
    <div className="flex flex-col gap-4">
      {!props.searching && (
        <div role="group" aria-label={t.races.title} className="flex flex-wrap gap-2">
          {withEvents.map((y) => (
            <button
              key={y.year}
              type="button"
              aria-pressed={y.year === active}
              onClick={() => setYear(y.year)}
              className={cn(
                'border-foreground h-9 rounded-full border-[1.5px] px-4 text-sm font-medium transition-colors',
                y.year === active ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
              )}
            >
              {y.year}
            </button>
          ))}
        </div>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.slice(0, MAX_VISIBLE).map((ev, i) => (
          <EventTile
            key={ev.key}
            event={ev}
            fill={TILE_FILLS[i % TILE_FILLS.length]}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
          />
        ))}
      </ul>
      {events.length > MAX_VISIBLE && (
        <p className="text-muted-foreground text-xs">{t.races.showingFirst(MAX_VISIBLE)}</p>
      )}
    </div>
  )
}

function EventTile(props: {
  event: VisibleEvent
  fill: string
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const { event: ev } = props
  const lang = useLang()
  const duplicates = useMemo(() => duplicateNames(ev.races), [ev.races])
  const day = new Date(`${ev.from}T00:00:00`)
  const dates = ev.from === ev.to ? ev.from : `${ev.from} – ${ev.to.slice(5)}`
  const label = ev.label.replace(new RegExp(`\\s+${ev.from.slice(0, 4)}$`), '')
  const single = ev.races.length === 1 ? ev.races[0] : null
  const selected = ev.races.some((r) => r.id === props.selectedId)
  const t = useT()
  // big events (a marathon weekend has 40-60 lists) would make a towering tile
  const [expanded, setExpanded] = useState(
    () => ev.races.findIndex((r) => r.id === props.selectedId) >= TILE_PILLS,
  )
  const shown = expanded ? ev.races : ev.races.slice(0, TILE_PILLS)
  return (
    <li
      className={cn(
        'border-foreground bg-card relative flex overflow-hidden rounded-xl border-[1.5px] transition-shadow',
        selected ? 'ring-brand ring-offset-card ring-2 ring-offset-2' : 'hover:shadow-card',
      )}
    >
      <div
        className={cn(
          'border-foreground flex w-24 shrink-0 flex-col items-center justify-center border-r-[1.5px] border-dashed px-2 py-4 text-center text-[#172238]',
          props.fill,
        )}
      >
        <span className="text-xs font-semibold tracking-[0.14em] uppercase">
          {day.toLocaleDateString(lang, { month: 'short' })}
        </span>
        <span className="font-display text-4xl leading-none font-extrabold tracking-tight">{day.getDate()}</span>
        <span className="text-xs">{day.toLocaleDateString(lang, { weekday: 'long' })}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        {single ? (
          // the whole tile is the click target for a one-list event
          <button
            type="button"
            onClick={() => props.onSelect(single.id)}
            className="font-display text-left text-lg leading-tight font-bold tracking-tight break-words after:absolute after:inset-0"
          >
            {label}
          </button>
        ) : (
          <h3 className="text-lg leading-tight font-bold break-words">{label}</h3>
        )}
        <span className="text-muted-foreground text-xs">{dates}</span>
        {!single && (
          <ul className="flex flex-wrap gap-1.5">
            {shown.map((r) => (
              <li key={r.id}>
                <RacePill
                  race={r}
                  needsFullName={duplicates.has(r.name)}
                  selected={props.selectedId === r.id}
                  onSelect={props.onSelect}
                />
              </li>
            ))}
            {ev.races.length > TILE_PILLS && (
              <li>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpanded((x) => !x)}
                  className="text-brand rounded-full px-2 py-0.5 text-xs font-semibold underline-offset-4 hover:underline"
                >
                  {expanded ? t.races.fewerLists : t.races.moreLists(ev.races.length - TILE_PILLS)}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </li>
  )
}

/** One result list of an event, as a pill; like RaceItem, fetches the full name only when the short one is ambiguous. */
function RacePill(props: {
  race: RaceListItem
  needsFullName: boolean
  selected: boolean
  onSelect: (id: string) => void
}) {
  const r = props.race
  const { data: meta } = useRaceQuery(r.id, { skip: !props.needsFullName })
  return (
    <button
      type="button"
      title={meta?.nev || r.name}
      onClick={() => props.onSelect(r.id)}
      className={cn(
        'border-foreground rounded-full border px-2.5 py-0.5 text-left text-xs font-medium transition-colors',
        props.selected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
      )}
    >
      {meta?.nev || r.name}
    </button>
  )
}
