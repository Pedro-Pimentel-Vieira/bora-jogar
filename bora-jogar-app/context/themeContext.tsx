// context/ThemeContext.tsx
import { createContext, useContext, useState } from "react";
import { vars } from "nativewind";

type ThemeContextType = {
  brandColor: string;
  setBrandColor: (color: string) => void;
  themeVars: ReturnType<typeof vars>;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [brandColor, setBrandColor] = useState("#25C552"); // Default brand color

  const themeVars = vars({ "--color-brand-primary": brandColor });

  return (
    <ThemeContext.Provider value={{ brandColor, setBrandColor, themeVars }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext)!;