import {
    useState,
    useEffect,
    type ReactNode
} from "react";

import {
    ThemeContext,
    type Theme
} from "./ThemeContext";

interface ThemeProviderProps {
    children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {

    const [theme, setTheme] = useState<Theme>(() => {

        const savedTheme = localStorage.getItem("bidflow-theme");

        return savedTheme === "light" ? "light" : "dark";
    });

    useEffect(() => {

        document.documentElement.setAttribute(
            "data-theme",
            theme
        );

        localStorage.setItem("bidflow-theme", theme);

    }, [theme]);

    const toggleTheme = () => {
        setTheme((previousTheme) =>
            previousTheme === "dark" ? "light" : "dark"
        );
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}