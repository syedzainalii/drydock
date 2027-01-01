"use client";

import s from "./Skeleton.module.css";

const Block = ({ className = "" }) => <i className={`${s.block} ${className}`} aria-hidden="true" />;

function HeaderSkeleton({ porthole = false }) {
  return (
    <div className={s.header}>
      <div><Block className={s.eyebrow} /><Block className={s.title} /></div>
      {porthole && <Block className={s.porthole} />}
    </div>
  );
}

export function TodoSkeleton({ departures = false }) {
  return (
    <div className={s.skeleton} aria-busy="true" role="status">
      <span className={s.srOnly}>Loading</span>
      <div className={s.helm}><Block className={s.helmIcon} /><Block className={s.helmText} /></div>
      <HeaderSkeleton />
      <div className={s.techniques}>{[0,1,2,3].map((x) => <Block key={x} className={s.chip} />)}</div>
      <Block className={s.hint} />
      <div className={s.taskForm}><Block className={s.wide} /><Block /><Block /><Block className={s.add} /></div>
      <div className={s.tags}>{[0,1,2,3].map((x) => <Block key={x} className={s.tag} />)}</div>
      <div className={s.taskGrid}>{[0,1,2,3,4,5].map((x) => (
        <div key={x} className={s.taskCard}><Block className={s.taskArt} /><Block className={s.taskName} /><Block className={s.taskMeta} /></div>
      ))}</div>
      {departures && <div className={s.departureSpace} />}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className={s.skeleton} aria-busy="true" role="status">
      <span className={s.srOnly}>Loading</span>
      <HeaderSkeleton porthole />
      <div className={s.columns}>
        <div className={s.card}><Block className={s.cardTitle} /><div className={s.voyage}><Block className={s.route} /><Block className={s.buoyOne} /><Block className={s.buoyTwo} /><Block className={s.buoyThree} /></div></div>
        <div className={s.card}><Block className={s.cardTitle} /><div className={s.lights}>{[0,1,2,3].map((x) => <div key={x}><Block className={s.light} /><Block className={s.lightText} /></div>)}</div></div>
      </div>
    </div>
  );
}

function HabitSkeleton() {
  return (
    <div className={s.skeleton} aria-busy="true" role="status">
      <span className={s.srOnly}>Loading</span>
      <HeaderSkeleton />
      <div className={s.row}><Block className={s.wide} /><Block className={s.add} /></div>
      <div className={s.habitGrid}>{[0,1,2,3].map((x) => (
        <div key={x} className={s.habitCard}><Block className={s.lighthouse} /><div><Block className={s.habitName} /><Block className={s.habitMeta} /><div className={s.week}>{[0,1,2,3,4,5,6].map((d) => <Block key={d} className={s.day} />)}</div></div><Block className={s.switch} /></div>
      ))}</div>
    </div>
  );
}

function FocusSkeleton() {
  return (
    <div className={s.skeleton} aria-busy="true" role="status">
      <span className={s.srOnly}>Loading</span>
      <HeaderSkeleton />
      <div className={s.focusCard}><Block className={s.clock} /><Block className={s.focusText} /><div className={s.strait}><Block className={s.ship} /></div><Block className={s.select} /><div className={s.chips}>{[0,1,2].map((x) => <Block key={x} className={s.chip} />)}</div><Block className={s.primary} /></div>
    </div>
  );
}

function CoveSkeleton() {
  return (
    <div className={s.skeleton} aria-busy="true" role="status">
      <span className={s.srOnly}>Loading</span>
      <HeaderSkeleton />
      <div className={s.shipCard}><Block className={s.bigShip} /><Block className={s.shipName} /><Block className={s.shipText} /><Block className={s.meter} /><Block className={s.shipMeta} /></div>
      <div className={s.card}><Block className={s.cardTitle} /><div className={s.islands}>{[0,1,2,3,4,5].map((x) => <div key={x}><Block className={s.island} /><Block className={s.islandText} /></div>)}</div></div>
      <div className={s.card}><Block className={s.cardTitle} /><div className={s.bars}>{[0,1,2,3,4,5,6].map((x) => <div key={x}><Block className={x % 2 ? s.barShort : s.bar} /><Block className={s.day} /></div>)}</div><Block className={s.metaLine} /><Block className={s.metaLine} /></div>
    </div>
  );
}

export default function Skeleton({ view = "overview" }) {
  if (view === "todo") return <TodoSkeleton departures />;
  if (view === "habit") return <HabitSkeleton />;
  if (view === "focus") return <FocusSkeleton />;
  if (view === "cove") return <CoveSkeleton />;
  return <OverviewSkeleton />;
}
