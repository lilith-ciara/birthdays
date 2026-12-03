import { useMemo, useRef, useState } from 'react';
import type { WebScreenProps } from '$wabi-web-components';
import { WabiImageWeb } from '$wabi-web-components';
import { useAppStore } from '../../store';
import { userSessionInfo, Generators } from '$sdk';
import { FONTS } from '../fonts';
import type { Occasion, OccasionKind, GiftIdea } from '../../types';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function getToday(): string {
  try {
    const raw = (userSessionInfo as unknown as { getCurrentCalendarDate?: () => unknown }).getCurrentCalendarDate?.();
    if (typeof raw === 'string') return raw;
    if (raw && typeof raw === 'object' && 'date' in (raw as Record<string, unknown>)) return String((raw as Record<string, unknown>).date);
  } catch {}
  return '';
}

function parseISO(iso: string): number {
  const [y,m,d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function daysBetween(today: string, date: string): number {
  if (!today || !date) return 0;
  return Math.round((parseISO(date) - parseISO(today)) / 86400000);
}

const FULL_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

const emojiFor = (kind: OccasionKind, date?: string, name?: string) => (date?.endsWith('-05-31') ? '🖤' : date?.endsWith('-08-05') ? '👑' : kind === 'anniversary' ? '💍' : kind === 'other' ? '✨' : '🎂');

function DatePicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const fallback = getToday() || '2026-12-04';
  const [vy, vm] = (value || fallback).split('-').map(Number);
  const [override, setOverride] = useState<{ y: number; m: number } | null>(null);
  const showYear = override?.y ?? (vy || 2026);
  const showMonth = override?.m ?? ((vm || 1) - 1);
  const years: number[] = [];
  for (let y = 2020; y <= 2035; y++) years.push(y);
  const daysInMonth = new Date(showYear, showMonth + 1, 0).getDate();
  const firstDow = new Date(showYear, showMonth, 1).getDay();
  const selectedDay = value ? Number(value.split('-')[2]) : null;
  const selectedMonth = value ? Number(value.split('-')[1]) - 1 : null;
  const selectedYear = value ? Number(value.split('-')[0]) : null;
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const pick = (d: number) => {
    const iso = `${showYear}-${String(showMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    onChange(iso);
  };
  const selectedLabel = value ? `${MONTHS[selectedMonth as number]} ${selectedDay}, ${selectedYear}` : 'Pick a date';
  const shiftMonth = (dir: number) => {
    const nm = showMonth + dir;
    setOverride({ y: showYear + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 });
  };
  const todayISO = getToday();
  const isToday = (d: number) => todayISO === `${showYear}-${String(showMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const touchStartX = useRef<number | null>(null);
  return (
    <div className="calendar" data-wabi-block="Calendar picker">
      <div className="field"><span>Date — next occurrence</span></div>
      <div className="calSelected" aria-live="polite">{selectedLabel}</div>
      <div className="calHeader">
        <button type="button" className="calNav" data-wabi-action="prev-month" aria-label="Previous month" onClick={() => shiftMonth(-1)}>‹</button>
        <div className="calControls">
          <label className="field calField calSelectWrap"><span className="srOnly">Month</span>
            <select value={showMonth} onChange={(e) => setOverride({ y: showYear, m: Number(e.target.value) })} aria-label="Month" className="calSelect">
              {FULL_MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
          </label>
          <label className="field calField calSelectWrap"><span className="srOnly">Year</span>
            <select value={showYear} onChange={(e) => setOverride({ y: Number(e.target.value), m: showMonth })} aria-label="Year" className="calSelect">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        </div>
        <button type="button" className="calNav" data-wabi-action="next-month" aria-label="Next month" onClick={() => shiftMonth(1)}>›</button>
      </div>
      <div className="calGrid" role="grid" aria-label={`${FULL_MONTHS[showMonth]} ${showYear}`} onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }} onTouchEnd={(e) => { const startX = touchStartX.current; touchStartX.current = null; if (startX === null) return; const dx = (e.changedTouches[0]?.clientX ?? startX) - startX; if (dx < -50) shiftMonth(1); else if (dx > 50) shiftMonth(-1); }}>
        {WEEKDAYS.map((w) => <span key={w} className="calDow">{w}</span>)}
        {cells.map((d, i) => d === null
          ? <span key={`b-${i}`} className="calBlank" />
          : <button key={d} type="button" role="gridcell" className={`calDay${d === selectedDay && showMonth === selectedMonth && showYear === selectedYear ? ' selected' : ''}${isToday(d) ? ' today' : ''}`} data-wabi-action="pick-date" aria-pressed={d === selectedDay && showMonth === selectedMonth && showYear === selectedYear} onClick={() => pick(d)}>{d}</button>)}
      </div>
    </div>
  );
}

function MonthCalendar({ byDate, today, selected, onSelect }: { byDate: Map<string, Occasion[]>; today: string; selected: string; onSelect: (iso: string) => void }) {
  const fallback = today || '2026-12-04';
  const [ty, tm] = fallback.split('-').map(Number);
  const [view, setView] = useState({ y: ty || 2026, m: (tm || 1) - 1 });
  const years: number[] = [];
  for (let y = 2020; y <= 2035; y++) years.push(y);
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const firstDow = new Date(view.y, view.m, 1).getDay();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const shift = (dir: number) => { const nm = view.m + dir; setView({ y: view.y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 }); };
  const isoFor = (d: number) => `${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const touchStartX = useRef<number | null>(null);
  const goToday = () => { const [y, m] = fallback.split('-').map(Number); setView({ y: y || 2026, m: (m || 1) - 1 }); onSelect(fallback); };
  return (
    <div className="monthCal" data-wabi-block="Calendar">
      <div className="monthHeader">
        <button type="button" className="calNav" data-wabi-action="prev-cal-month" aria-label="Previous month" onClick={() => shift(-1)}>‹</button>
        <div className="calControls monthControls">
          <label className="field calField calSelectWrap"><span className="srOnly">Month</span><select value={view.m} onChange={(e) => setView({ y: view.y, m: Number(e.target.value) })} aria-label="Month" className="calSelect monthSelect">{FULL_MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
          <label className="field calField calSelectWrap"><span className="srOnly">Year</span><select value={view.y} onChange={(e) => setView({ y: Number(e.target.value), m: view.m })} aria-label="Year" className="calSelect monthSelect">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
        </div>
        <button type="button" className="calNav" data-wabi-action="next-cal-month" aria-label="Next month" onClick={() => shift(1)}>›</button>
        <button type="button" className="btn ghost todayBtn" data-wabi-action="go-today" onClick={goToday}>📅 Today</button>
      </div>
      <div className="monthGrid" role="grid" aria-label={`${FULL_MONTHS[view.m]} ${view.y}`} onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }} onTouchEnd={(e) => { const startX = touchStartX.current; touchStartX.current = null; if (startX === null) return; const dx = (e.changedTouches[0]?.clientX ?? startX) - startX; if (dx < -50) shift(1); else if (dx > 50) shift(-1); }}>
        {WEEKDAYS.map((w) => <span key={w} className="monthDow">{w}</span>)}
        {cells.map((d, i) => { if (d === null) return <span key={`b-${i}`} className="monthBlank" />; const iso = isoFor(d); const list = byDate.get(iso) || []; const isSel = iso === selected; const isToday = iso === today; return (<button key={d} type="button" role="gridcell" className={`monthDay${isSel ? ' selected' : ''}${isToday ? ' todayCell' : ''}${list.length ? ' has' : ''}`} data-wabi-action="select-cal-date" aria-pressed={isSel} onClick={() => onSelect(iso)}><span className={`dayNum${isSel ? ' sel' : ''}${isToday && !isSel ? ' todayNum' : ''}`}>{d}</span>{(list.length || iso.endsWith('-08-05') || iso.endsWith('-05-31')) ? (<span className="monthMarkers">{list.slice(0, 2).map((o) => <span key={o.id} className="monthMarker">{emojiFor(o.kind, o.date, o.name)} {o.name}</span>)}{iso.endsWith('-08-05') && list.length === 0 ? <span className="monthMarker">👑 Queen</span> : null}{iso.endsWith('-05-31') && list.length === 0 ? <span className="monthMarker">🖤 Rafeen</span> : null}{list.length > 2 ? <span className="monthMarker more">+{list.length - 2}</span> : null}</span>) : null}</button>); })}
      </div>
    </div>
  );
}

function OccasionCard({ occasion, today, expanded, onToggle, onEdit, onRemove, onRefreshIdeas, onAskWabi, onChooseIdea, onSetPlan, onOrder, loading, error }: {
  occasion: Occasion;
  today: string;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onRefreshIdeas: () => void;
  onAskWabi: () => void;
  onChooseIdea: (index: number) => void;
  onSetPlan: (plan: string) => void;
  onOrder: () => void;
  loading: boolean;
  error: string | null;
}) {
  const days = daysBetween(today, occasion.date);
  const [y, m, d] = (occasion.date || '').split('-').map(Number);
  const picks = [occasion.chosenFlowers, occasion.chosenGift].filter(Boolean) as string[];
  const ideas = occasion.giftIdeas || [];
  const statusText =
    occasion.gift === 'ordered' ? occasion.note || 'Ordered'
    : occasion.gift === 'delivered' ? 'Delivered'
    : occasion.gift === 'chosen' ? picks.join(' + ')
    : occasion.gift === 'none' ? 'No gift planned'
    : '';

  return (
    <article className="card" data-wabi-block="Occasion card">
      <button type="button" className="cardHead" data-wabi-action="toggle-occasion" onClick={onToggle} aria-expanded={expanded}>
        <div className="leaf" aria-hidden="true">
          <span className="leafMonth">{MONTHS[(m || 1) - 1] || ''}</span>
          <span className="leafDay">{d || ''}</span>
        </div>
        <div className="cardMain">
          {occasion.photo ? <WabiImageWeb src={occasion.photo} alt={occasion.name} aspectRatio={1} width="100%" renderError={() => null} /> : null}
          <div className="cardTexts">
            <div className="cardName" style={{ fontFamily: FONTS.fraunces }}>{emojiFor(occasion.kind, occasion.date, occasion.name)} {occasion.name}{occasion.turning ? ` · ${occasion.turning}` : ''}</div>
            <div className="cardMeta">{days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `in ${days} days`} · {occasion.kind}</div>
            {occasion.label ? <div className="cardLabel">{occasion.label}</div> : null}
          </div>
        </div>
      </button>

      {expanded ? (
        <div className="cardBody">
          {statusText ? <div className="status">{statusText}</div> : null}
          {error ? <div className="error">{error}</div> : null}

          {occasion.gift !== 'none' && occasion.gift !== 'ordered' && occasion.gift !== 'delivered' ? (
            <>
              <div className="row">
                <button type="button" className="btn secondary" data-wabi-action="find-gift-ideas" onClick={onRefreshIdeas} disabled={loading}>
                  {loading ? 'Searching…' : ideas.length ? 'Find other ideas' : 'Find gift ideas'}
                </button>
                <button type="button" className="btn ghost" data-wabi-action="ask-wabi-ideas" onClick={onAskWabi}>Ask Wabi</button>
              </div>
              {ideas.length > 0 ? (
                <div className="ideas">
                  {ideas.map((idea: GiftIdea, i: number) => {
                    const picked = idea.kind === 'flowers' ? occasion.chosenFlowers === idea.title : occasion.chosenGift === idea.title;
                    return (
                      <button key={`${idea.id}-${i}`} type="button" className={`idea${picked ? ' picked' : ''}`} data-wabi-action="choose-idea" aria-pressed={picked} onClick={() => onChooseIdea(i)}>
                        {idea.image ? <WabiImageWeb src={idea.image} alt={idea.title} aspectRatio={1} width="100%" renderError={() => null} /> : <span className="ideaImgPlaceholder" aria-hidden="true" />}
                        <span className="ideaBody">
                          <span className="ideaTitle">{idea.title}</span>
                          {idea.price ? <span className="ideaPrice">{idea.price}</span> : null}
                          {idea.why ? <span className="ideaWhy">{idea.why}</span> : null}
                        </span>
                        <span className={`ring${picked ? ' filled' : ''}`} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button type="button" className="btn ghost" data-wabi-action="ask-wabi-ideas" onClick={onAskWabi}>Ask Wabi for ideas</button>
              )}
              {picks.length > 0 ? <button type="button" className="btn primary" data-wabi-action="order-gift" onClick={onOrder}>Order with Wabi</button> : null}
            </>
          ) : null}

          <div className="row">
            <button type="button" className="btn ghost" data-wabi-action="set-no-gift" onClick={() => onSetPlan('none')}>No gift</button>
            <button type="button" className="btn ghost" data-wabi-action="edit-occasion" onClick={onEdit}>Edit</button>
            <button type="button" className="btn ghost danger" data-wabi-action="remove-occasion" onClick={onRemove}>Remove</button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export const HomeScreen: React.FC<WebScreenProps> = () => {
  const occasions = useAppStore((state) => state.occasions);
  const loadingIdeaId = useAppStore((state) => state.loadingIdeaId);
  const error = useAppStore((state) => state.error);
  const upsertOccasions = useAppStore((state) => state.upsertOccasions);
  const removeOccasion = useAppStore((state) => state.removeOccasion);
  const setPlan = useAppStore((state) => state.setPlan);
  const chooseIdea = useAppStore((state) => state.chooseIdea);
  const refreshGiftIdeas = useAppStore((state) => state.refreshGiftIdeas);
  const orderGift = useAppStore((state) => state.orderGift);
  const askWabiForIdeas = useAppStore((state) => state.askWabiForIdeas);

  const today = getToday();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [kind, setKind] = useState<OccasionKind>('birthday');
  const [label, setLabel] = useState('');
  const [search, setSearch] = useState('');
  const [quickAdd, setQuickAdd] = useState('');
  const [selectedDate, setSelectedDate] = useState(today || '2026-12-04');

  const matchesSearch = (o: Occasion) => { const q = search.trim().toLowerCase(); if (!q) return true; return o.name.toLowerCase().includes(q) || (o.label || '').toLowerCase().includes(q) || o.kind.toLowerCase().includes(q); };

  const byDate = useMemo(() => { const map = new Map<string, Occasion[]>(); for (const o of occasions) { const list = map.get(o.date) || []; list.push(o); map.set(o.date, list); } return map; }, [occasions]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = !today ? [...occasions].sort((a,b) => a.date.localeCompare(b.date)) : [...occasions].filter((o) => o.date >= today).sort((a,b) => a.date.localeCompare(b.date));
    if (!q) return base;
    return base.filter((o) => o.name.toLowerCase().includes(q) || (o.label || '').toLowerCase().includes(q) || o.kind.toLowerCase().includes(q));
  }, [occasions, today, search]);

  const selectedOccasions = useMemo(() => (byDate.get(selectedDate) || []).filter(matchesSearch), [byDate, selectedDate, search]);

  const groups = useMemo(() => {
    const g = { week: [] as Occasion[], month: [] as Occasion[], later: [] as Occasion[] };
    for (const o of visible) {
      if (o.date === selectedDate) continue;
      const days = daysBetween(today, o.date);
      if (days <= 7) g.week.push(o);
      else if (days <= 31) g.month.push(o);
      else g.later.push(o);
    }
    return g;
  }, [visible, today, selectedDate]);

  const next = visible[0];

  const openAdd = (presetName?: string, presetDate?: string) => {
    setEditingId(null); setName(presetName ? presetName.trim() : ''); setDate(presetDate || selectedDate || today || ''); setKind('birthday'); setLabel(''); setShowForm(true);
  };
  const openEdit = (o: Occasion) => {
    setEditingId(o.id); setName(o.name); setDate(o.date); setKind(o.kind); setLabel(o.label || ''); setShowForm(true);
  };
  const saveForm = () => {
    if (!name.trim() || !date) return;
    const existing = editingId ? occasions.find((o) => o.id === editingId) : undefined;
    const id = editingId || Generators.ids.random();
    upsertOccasions([{
      id,
      name: name.trim(),
      kind,
      label: label.trim() || null,
      date,
      gift: existing?.gift || 'ideas',
      plan: existing?.plan || 'ideas',
      giftIdeas: existing?.giftIdeas || [],
    }]);
    setShowForm(false);
    setSelectedDate(date);
    setExpandedId(id);
  };

  const pickDay = (iso: string) => { setSelectedDate(iso); const list = byDate.get(iso) || []; setExpandedId(list[0]?.id || null); };
  const selectedLabel = selectedDate ? (() => { const [y,m,d] = selectedDate.split('-').map(Number); return `${MONTHS[(m||1)-1]} ${d}, ${y}`; })() : 'Select a date';
  const renderCard = (o: Occasion) => (<OccasionCard key={o.id} occasion={o} today={today} expanded={expandedId === o.id} onToggle={() => setExpandedId(expandedId === o.id ? null : o.id)} onEdit={() => openEdit(o)} onRemove={() => { removeOccasion(o.id); if (expandedId === o.id) setExpandedId(null); }} onRefreshIdeas={() => void refreshGiftIdeas(o.id)} onAskWabi={() => void askWabiForIdeas(o.id)} onChooseIdea={(i) => chooseIdea(o.id, i)} onSetPlan={(p) => setPlan(o.id, p)} onOrder={() => void orderGift(o.id)} loading={loadingIdeaId === o.id} error={loadingIdeaId === o.id ? error : null} />);

  const groupSection = (title: string, list: Occasion[]) => (
    list.length ? (
      <section data-wabi-block={title}>
        <h2 className="groupTitle" style={{ fontFamily: FONTS.fraunces }}>{title}</h2>
        {list.map((o) => (
          <OccasionCard key={o.id} occasion={o} today={today} expanded={expandedId === o.id}
            onToggle={() => setExpandedId(expandedId === o.id ? null : o.id)}
            onEdit={() => openEdit(o)} onRemove={() => { removeOccasion(o.id); if (expandedId === o.id) setExpandedId(null); }}
            onRefreshIdeas={() => void refreshGiftIdeas(o.id)} onAskWabi={() => void askWabiForIdeas(o.id)}
            onChooseIdea={(i) => chooseIdea(o.id, i)} onSetPlan={(p) => setPlan(o.id, p)}
            onOrder={() => void orderGift(o.id)} loading={loadingIdeaId === o.id} error={loadingIdeaId === o.id ? error : null} />
        ))}
      </section>
    ) : null
  );

  return (
    <main className="home" data-wabi-block="Home">
      <section className="compactHome" data-wabi-block="Compact">
        <div className="compactInner">
          {next ? (() => {
            const days = daysBetween(today, next.date);
            const [, m, d] = next.date.split('-').map(Number);
            return (
              <>
                {next.photo ? <WabiImageWeb src={next.photo} alt={next.name} aspectRatio={1} width="100%" renderError={() => null} /> : null}
                <div className="leaf leafCompact" aria-hidden="true"><span className="leafMonth">{MONTHS[(m||1)-1]}</span><span className="leafDay">{d}</span></div>
                <div className="compactName">{next.name} · {days === 0 ? 'Today' : `in ${days} days`}</div>
                <div className="compactLabel">{emojiFor(next.kind, next.date, next.name)} {next.kind === 'anniversary' ? 'Anniversary' : next.kind === 'other' ? 'Occasion' : 'Birthdays'}</div>
              </>
            );
          })() : (
            <><div className="compactName">🎂 Birthdays</div><div className="compactLabel">🎈 No upcoming birthdays</div></>
          )}
        </div>
      </section>

      <section className="expandedHome" data-wabi-block="Expanded">
        <header className="expandedHead">
          <h1 className="srOnly">Birthdays</h1>
        </header>

        <MonthCalendar byDate={byDate} today={today} selected={selectedDate} onSelect={pickDay} />

        {showForm ? (
          <div className="formCard" data-wabi-block="Occasion form">
            <label className="field"><span>Name</span><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Friend name" /></label>
            <DatePicker value={date} onChange={setDate} />
            <label className="field"><span>Type</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as OccasionKind)}>
                <option value="birthday">Birthday</option><option value="anniversary">Anniversary</option><option value="other">Other</option>
              </select>
            </label>
            <label className="field"><span>Label (optional)</span><input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Best friend" maxLength={60} /></label>
            <div className="row">
              <button type="button" className="btn ghost" data-wabi-action="cancel-form" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="button" className="btn primary" data-wabi-action="save-occasion" onClick={saveForm} disabled={!name.trim() || !date}>Save</button>
            </div>
          </div>
        ) : null}

        <section className="selectedDay" data-wabi-block="Selected day">
          <div className="selectedHead">
            <h2 className="selectedTitle" style={{ fontFamily: FONTS.fraunces }}>🦇 {selectedDate?.endsWith('-08-05') ? '👑' : '🎂'} {selectedLabel} 🎉 🩸</h2>
            <button type="button" className="btn secondary selectedAdd" data-wabi-action="add-on-date" onClick={() => openAdd('', selectedDate)}>+ 🎂 Add</button>
          </div>
          {selectedOccasions.length ? selectedOccasions.map(renderCard) : <p className="noBday">🎈 No birthdays on this date.</p>}
        </section>

        {visible.filter((o) => o.date !== selectedDate).length === 0 && selectedOccasions.length === 0 ? (
          <div className="empty" data-wabi-block="Empty">
            <p>{search.trim() ? `No birthdays matching "${search.trim()}".` : 'No birthdays upcoming. Tap a date above to add one.'}</p>
          </div>
        ) : (
          <>
            {groupSection('🎉 This week', groups.week)}
            {groupSection('📅 This month', groups.month)}
            {groupSection('✨ Later', groups.later)}
          </>
        )}
        <div className="bottomBar" data-wabi-block="Bottom search and add">
          <input className="searchInput bottomSearch" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search… 🎂" aria-label="Search birthdays" />
          <div className="addBar bottomAdd">
            <input className="addInput" type="text" value={quickAdd} onChange={(e) => setQuickAdd(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && quickAdd.trim()) { openAdd(quickAdd, selectedDate); setQuickAdd(''); } }} placeholder="🎂 Add name…" aria-label="Add birthday name" />
            <button type="button" className="btn primary bottomAddBtn" data-wabi-action="quick-add" onClick={() => { openAdd(quickAdd, selectedDate); setQuickAdd(''); }}>+ Add</button>
          </div>
        </div>
      </section>
    </main>
  );
};
