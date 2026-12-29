import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";

interface AnimatedPriceProps {
    value: number;
    className?: string;
}

const formatter = new Intl.NumberFormat("en-IN");

function AnimatedPrice({
    value,
    className
}: AnimatedPriceProps) {

    const shouldReduceMotion = useReducedMotion();

    const [displayValue, setDisplayValue] = useState(
        shouldReduceMotion ? value : 0
    );

    const [highlight, setHighlight] = useState(false);

    const currentValue = useRef(displayValue);
    const previousValue = useRef<number | null>(null);

    useEffect(() => {

        const isFirstRender =
            previousValue.current === null;

        const hasIncreased =
            previousValue.current !== null &&
            value > previousValue.current;

        previousValue.current = value;

        if (shouldReduceMotion) {
            currentValue.current = value;
            setDisplayValue(value);
            setHighlight(false);
            return;
        }

        let timeout: ReturnType<typeof setTimeout>
            | undefined;

        if (hasIncreased) {
            setHighlight(true);

            timeout = setTimeout(() => {
                setHighlight(false);
            }, 1200);
        } else {
            setHighlight(false);
        }

        const animation = animate(
            currentValue.current,
            value,
            {
                duration: isFirstRender ? 1.5 : 0.6,
                delay: isFirstRender ? 0.7 : 0,
                ease: [0.22, 1, 0.36, 1],

                onUpdate: (latest) => {
                    currentValue.current = latest;
                    setDisplayValue(Math.round(latest));
                }
            }
        );

        return () => {
            animation.stop();
            clearTimeout(timeout);
        };

    }, [value, shouldReduceMotion]);

    return (
        <span
            className={className}
            style={{
                display: "inline-block",
                fontVariantNumeric: "tabular-nums",
                transition: "color 0.4s, text-shadow 0.4s",
                color: highlight ? "#4ade80" : undefined,
                textShadow: highlight
                    ? "0 0 18px rgba(74, 222, 128, 0.35)"
                    : undefined
            }}
        >
            ₹{formatter.format(displayValue)}
        </span>
    );
}

export default AnimatedPrice;