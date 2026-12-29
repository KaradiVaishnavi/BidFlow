export const formatPrice = (amount: number): string => {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount);
};

export const parseUtcDate = (value: string): Date => {

    const utcValue = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
        ? value
        : `${value}Z`;

    return new Date(utcValue);
};

export const formatDateTime = (value: string): string => {

    return parseUtcDate(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
};