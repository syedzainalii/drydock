"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import s from "./Modal.module.css";

export default function Modal({ title, onClose, children, footer, fullScreenMobile = false }) {
  const panel = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    const focusable = () => [...panel.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
    const first = focusable()[0];
    first?.focus();
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); before?.focus(); };
  }, [onClose]);

  return (
    <div className={s.backdrop} role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section ref={panel} className={`${s.modal} ${fullScreenMobile ? s.fullScreenMobile : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header><h2 id="modal-title">{title}</h2><button type="button" aria-label="Close" onClick={onClose}><X size={20} /></button></header>
        <div className={s.body}>{children}</div>
        {footer && <footer>{footer}</footer>}
      </section>
    </div>
  );
}
