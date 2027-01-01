"use client";

import s from "./SideRail.module.css";

// A vertical "sounding line": one knot per choice, with a lantern on the current one.
export default function SideRail({ label, items, current, onPick, footer }) {
  return (
    <nav className={s.rail} aria-label={label}>
      <small className={s.caption}>{label}</small>
      <div className={s.line}>
        {items.map(({ id, name, icon: Icon, count, alert }) => (
          <button key={id} type="button" className={s.item} aria-current={current === id ? "page" : undefined} onClick={() => onPick(id)}>
            <i><Icon size={18} /></i>
            <span>{name}</span>
            {count > 0 && <em data-alert={Boolean(alert)}>{count}</em>}
          </button>
        ))}
      </div>
      {footer && (
        <button type="button" className={`${s.item} ${s.foot}`} onClick={footer.onClick} aria-haspopup="dialog" aria-label={footer.name}>
          <i><footer.icon size={18} /></i>
          <span>{footer.name}</span>
        </button>
      )}
    </nav>
  );
}
