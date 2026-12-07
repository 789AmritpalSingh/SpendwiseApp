
import { useMemo, useState } from "react";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  useMediaQuery,
} from "@mui/material";

import { ThemeModeContext } from "./themeModeStore";

const STORAGE_KEY = "spendwise-theme";

export function ThemeModeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      return ["light", "dark", "system"].includes(saved)
        ? saved
        : "system";
    } catch {
      return "system";
    }
  });

  const systemPrefersDark = useMediaQuery(
    "(prefers-color-scheme: dark)"
  );

  const resolvedMode =
    mode === "system"
      ? systemPrefersDark
        ? "dark"
        : "light"
      : mode;

  const changeMode = (newMode) => {
    if (!["light", "dark", "system"].includes(newMode)) {
      return;
    }

    setMode(newMode);

    try {
      localStorage.setItem(STORAGE_KEY, newMode);
    } catch {
      // Continue without browser storage.
    }
  };

  const theme = useMemo(() => {
    const dark = resolvedMode === "dark";

    const border = dark ? "#28364D" : "#E5EAF2";

    return createTheme({
      palette: {
        mode: resolvedMode,

        primary: {
          main: dark ? "#82A8FF" : "#4263EB",
        },

        secondary: {
          main: "#8B5CF6",
        },

        success: {
          main: dark ? "#34D399" : "#059669",
        },

        error: {
          main: dark ? "#FB7185" : "#E11D48",
        },

        warning: {
          main: dark ? "#FBBF24" : "#D97706",
        },

        background: {
          default: dark ? "#0B1120" : "#F6F8FC",
          paper: dark ? "#151F31" : "#FFFFFF",
        },

        text: {
          primary: dark ? "#F1F5FC" : "#172033",
          secondary: dark ? "#9CAEC8" : "#64748B",
        },

        divider: border,
      },

      shape: {
        borderRadius: 14,
      },

      typography: {
        fontFamily:
          '"Inter", "Segoe UI", Arial, sans-serif',

        h4: {
          fontWeight: 800,
          letterSpacing: "-0.8px",
        },

        h5: {
          fontWeight: 750,
          letterSpacing: "-0.5px",
        },

        h6: {
          fontWeight: 700,
          letterSpacing: "-0.3px",
        },

        button: {
          fontWeight: 650,
          textTransform: "none",
          letterSpacing: 0,
        },
      },

      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              backgroundColor: dark
                ? "#0B1120"
                : "#F6F8FC",
              WebkitFontSmoothing: "antialiased",
            },
          },
        },

        MuiCard: {
          styleOverrides: {
            root: {
              backgroundImage: "none",
              border: `1px solid ${border}`,
              borderRadius: 20,
              boxShadow: dark
                ? "0 8px 32px rgba(0,0,0,0.12)"
                : "0 8px 30px rgba(25,38,75,0.035)",
            },
          },
        },

        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: "none",
            },
          },
        },

        MuiButton: {
          styleOverrides: {
            root: {
              borderRadius: 11,
              padding: "9px 17px",
              boxShadow: "none",
              "&:hover": {
                boxShadow: "none",
              },
            },
          },
        },

        MuiTextField: {
          defaultProps: {
            size: "small",
          },
        },

        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: 11,
            },
          },
        },

        MuiChip: {
          styleOverrides: {
            root: {
              fontWeight: 600,
            },
          },
        },

        MuiTableHead: {
          styleOverrides: {
            root: {
              backgroundColor: dark
                ? "#1C2A40"
                : "#F8FAFD",
            },
          },
        },

        MuiTableCell: {
          styleOverrides: {
            root: {
              borderColor: border,
            },
          },
        },

        MuiAppBar: {
          styleOverrides: {
            root: {
              backgroundImage: "none",
            },
          },
        },
      },
    });
  }, [resolvedMode]);

  const contextValue = useMemo(
    () => ({
      mode,
      resolvedMode,
      changeMode,
    }),
    [mode, resolvedMode]
  );

  return (
    <ThemeModeContext.Provider value={contextValue}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}
