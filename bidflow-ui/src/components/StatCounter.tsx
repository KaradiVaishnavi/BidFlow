import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";

const formatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export default function StatCounter({ children }: { children: number | string }) {
    const label = String(children);
    const value = Number(label.replace(/[₹,\s]/g, ""));
    const prefix = label.includes("₹") ? "₹" : "";
    const node = useRef<HTMLSpanElement>(null);
    const last = useRef(0);
    const reduced = useReducedMotion();

    useEffect(() => {
        const el = node.current;
        if (!el) return;
        el.textContent = label;
        if (!Number.isSafeInteger(value) || !label.trim()) return;
        if (reduced || last.current === value) {
            last.current = value;
            return;
        }
        const animation = animate(last.current, value, {
            duration: 0.62,
            ease: [0.22, 1, 0.36, 1],
            onUpdate: (n) => {
                last.current = n;
                el.textContent = prefix + formatter.format(n);
            },
            onComplete: () => {
                last.current = value;
                el.textContent = label;
            }
        });
        return () => animation.stop();
    }, [label, prefix, reduced, value]);

    return (
        <>
            <span aria-hidden="true" ref={node}
                style={{ display: "inline", fontSize: "inherit", color: "inherit", margin: 0 }} />
            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden",
                clipPath: "inset(50%)", whiteSpace: "nowrap" }}>{label}</span>
        </>
    );
}
