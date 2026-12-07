
import { useState } from "react";
import { useAuth, UserButton } from "@clerk/react";

import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Budgets from "./pages/Budgets";
import ImportCSV from "./pages/ImportCSV";
import AuthScreen from "./components/AuthScreen";
import ThemeSwitcher from "./components/ThemeSwitcher";

import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Button,
  CircularProgress,
  Divider,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  DashboardRounded,
  ReceiptLongRounded,
  AccountBalanceWalletRounded,
  UploadFileRounded,
  MenuRounded,
  CloseRounded,
  AutoGraphRounded,
  ArrowForwardRounded,
} from "@mui/icons-material";

const drawerWidth = 270;

const menuItems = [
  {
    name: "Dashboard",
    description: "Your financial overview",
    icon: DashboardRounded,
  },
  {
    name: "Transactions",
    description: "Manage your money",
    icon: ReceiptLongRounded,
  },
  {
    name: "Budgets",
    description: "Plan your spending",
    icon: AccountBalanceWalletRounded,
  },
  {
    name: "Import CSV",
    description: "Import bank statements",
    icon: UploadFileRounded,
  },
];

export default function App() {
  const { isLoaded, isSignedIn } = useAuth();
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const dark = theme.palette.mode === "dark";

  const currentPage =
    menuItems.find((item) => item.name === page) ?? menuItems[0];

  const navigate = (name) => {
    setPage(name);
    setMobileOpen(false);
  };

  const sidebar = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        px: 2,
        py: 2.5,
      }}
    >
      {/* SpendWise branding */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 1,
          mb: 5,
        }}
      >
        <Box
          sx={{
            width: 46,
            height: 46,
            flexShrink: 0,
            borderRadius: "15px",
            background:
              "linear-gradient(135deg, #6088FF, #8B5CF6)",
            display: "grid",
            placeItems: "center",
            color: "#fff",
            boxShadow:
              "0 8px 24px rgba(99,102,241,0.25)",
          }}
        >
          <AutoGraphRounded />
        </Box>

        <Box sx={{ flexGrow: 1 }}>
          <Typography
            sx={{
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: "-0.8px",
              lineHeight: 1.2,
            }}
          >
            SpendWise
          </Typography>

          <Typography
            fontSize={11}
            color="text.secondary"
          >
            Your money, clearly.
          </Typography>
        </Box>

        {isMobile && (
          <IconButton
            size="small"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <CloseRounded />
          </IconButton>
        )}
      </Box>

      <Typography
        variant="overline"
        sx={{
          px: 2,
          mb: 1.5,
          fontWeight: 700,
          letterSpacing: "1.6px",
          color: "text.secondary",
        }}
      >
        WORKSPACE
      </Typography>

      {/* Navigation */}
      <List disablePadding>
        {menuItems.map((item) => {
          const selected = page === item.name;
          const Icon = item.icon;

          return (
            <ListItemButton
              key={item.name}
              selected={selected}
              onClick={() => navigate(item.name)}
              sx={{
                borderRadius: "13px",
                mb: 0.75,
                px: 1.75,
                py: 1.35,
                transition:
                  "background-color 180ms ease, transform 180ms ease",

                "&.Mui-selected": {
                  bgcolor: dark
                    ? "rgba(130,168,255,0.14)"
                    : "rgba(37,99,235,0.08)",
                  color: "primary.main",
                },

                "&.Mui-selected:hover": {
                  bgcolor: dark
                    ? "rgba(130,168,255,0.20)"
                    : "rgba(37,99,235,0.12)",
                },

                "&:hover": {
                  transform: "translateX(2px)",
                },

                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                  "&:hover": {
                    transform: "none",
                  },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 42,
                  color: selected
                    ? "primary.main"
                    : "text.secondary",
                }}
              >
                <Icon fontSize="small" />
              </ListItemIcon>

              <ListItemText
                primary={item.name}
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: selected ? 700 : 500,
                }}
              />

              {selected && (
                <Box
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    bgcolor: "primary.main",
                  }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      {/* Sidebar information panel */}
      <Box
        sx={{
          p: 2,
          borderRadius: "17px",
          bgcolor: dark
            ? "rgba(130,168,255,0.08)"
            : "rgba(37,99,235,0.05)",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            fontSize: 13,
            fontWeight: 700,
            color: "primary.main",
          }}
        >
          <AutoGraphRounded fontSize="small" />
          Make every dollar count
        </Typography>

        <Typography
          color="text.secondary"
          sx={{
            fontSize: 12,
            lineHeight: 1.7,
            mt: 1.5,
            mb: 1.5,
          }}
        >
          Understand your spending, stay on budget,
          and build better money habits.
        </Typography>

        <Button
          size="small"
          variant="text"
          endIcon={<ArrowForwardRounded />}
          onClick={() => navigate("Budgets")}
          sx={{
            px: 0,
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          View budgets
        </Button>
      </Box>

      <Divider sx={{ my: 2.5 }} />

      <Typography
        align="center"
        fontSize={11}
        color="text.secondary"
      >
        SpendWise · Version 2 UI
      </Typography>
    </Box>
  );

  if (!isLoaded) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!isSignedIn) {
    return <AuthScreen />;
  }

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
      }}
    >
      {/* Top navigation */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: isMobile
            ? "100%"
            : `calc(100% - ${drawerWidth}px)`,

          ml: isMobile ? 0 : `${drawerWidth}px`,

          bgcolor: dark
            ? "rgba(11,17,32,0.88)"
            : "rgba(255,255,255,0.88)",

          color: "text.primary",

          borderBottom: "1px solid",
          borderColor: "divider",

          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        <Toolbar
          sx={{
            minHeight: "80px !important",
            px: { xs: 2, md: 4 },
            gap: 2,
          }}
        >
          {isMobile && (
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              edge="start"
            >
              <MenuRounded />
            </IconButton>
          )}

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 19, md: 23 },
                fontWeight: 750,
                letterSpacing: "-0.6px",
              }}
            >
              {page}
            </Typography>

            {!isMobile && (
              <Typography
                fontSize={12}
                color="text.secondary"
              >
                {currentPage.description}
              </Typography>
            )}
          </Box>

          <ThemeSwitcher />

          <Box
            sx={{
              pl: { xs: 0.5, md: 1.5 },
              borderLeft: "1px solid",
              borderColor: "divider",
              display: "flex",
              alignItems: "center",
            }}
          >
            <UserButton />
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Drawer
        variant={isMobile ? "temporary" : "permanent"}
        open={isMobile ? mobileOpen : true}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: isMobile ? 0 : drawerWidth,
          flexShrink: 0,

          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            bgcolor: "background.paper",
            borderRight: "1px solid",
            borderColor: "divider",
          },
        }}
      >
        {sidebar}
      </Drawer>

      {/* Page content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          maxWidth: "100%",
          mt: "80px",
          p: { xs: 2, sm: 3, md: 4 },
        }}
      >
        <Box sx={{ maxWidth: 1500, mx: "auto" }}>
          {page === "Dashboard" && <Dashboard />}
          {page === "Transactions" && <Transactions />}
          {page === "Budgets" && <Budgets />}
          {page === "Import CSV" && <ImportCSV />}
        </Box>
      </Box>
    </Box>
  );
}
