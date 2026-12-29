import { useEffect, useState } from "react";

function getRemainingTime(endTime: string) {

    // Our backend stores timestamps in UTC.
    const utcTime = /(?:Z|[+-]\d{2}:\d{2})$/i.test(endTime)
        ? endTime
        : `${endTime}Z`;

    const end = new Date(utcTime).getTime();

    if (Number.isNaN(end)) {
        return 0;
    }

    return Math.max(0, end - Date.now());
}

export function useCountdown(endTime: string) {

    const [remainingTime, setRemainingTime] = useState(
        () => getRemainingTime(endTime)
    );

    useEffect(() => {

        const updateCountdown = () => {
            setRemainingTime(getRemainingTime(endTime));
        };

        updateCountdown();

        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);

    }, [endTime]);

    const totalSeconds = Math.ceil(remainingTime / 1000);

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    const format = (value: number) =>
        String(value).padStart(2, "0");

    return {
        hours: format(hours),
        minutes: format(minutes),
        seconds: format(seconds),

        formattedTime:
            `${format(hours)}:${format(minutes)}:${format(seconds)}`,

        isExpired: remainingTime <= 0
    };
}