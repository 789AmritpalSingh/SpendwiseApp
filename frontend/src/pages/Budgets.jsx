
import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Stack,
  TextField,
  MenuItem,
  LinearProgress,
  Chip,
  Alert,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Avatar,
  InputAdornment,
  Tooltip,
} from "@mui/material";

import {
  AddRounded,
  DeleteOutlineRounded,
  EditRounded,
  CloseRounded,
  SavingsRounded,
  AccountBalanceWalletRounded,
  TrendingUpRounded,
  ShoppingCartRounded,
  RestaurantRounded,
  MovieRounded,
  DirectionsCarRounded,
  HomeRounded,
  BoltRounded,
  CategoryRounded,
  CheckRounded,
} from "@mui/icons-material";

import MonthYearSelector from "../components/MonthYearSelector";
import { formatMonthYear } from "../utils/monthYear";
import { useToast } from "../hooks/useToast";
import { useApi } from "../hooks/useApi";

import {
  getBudgets,
  saveBudget,
  deleteBudget,
} from "../services/budgetService";

const categories = [
  "Groceries",
  "Food & Dining",
  "Entertainment",
  "Transportation",
  "Housing",
  "Utilities",
  "Other",
];

const categoryDetails = {
  Groceries: {
    icon: ShoppingCartRounded,
    color: "#82A8FF",
  },
  "Food & Dining": {
    icon: RestaurantRounded,
    color: "#FBBF24",
  },
  Entertainment: {
    icon: MovieRounded,
    color: "#A78BFA",
  },
  Transportation: {
    icon: DirectionsCarRounded,
    color: "#22D3EE",
  },
  Housing: {
    icon: HomeRounded,
    color: "#34D399",
  },
  Utilities: {
    icon: BoltRounded,
    color: "#FB923C",
  },
  Other: {
    icon: CategoryRounded,
    color: "#F472B6",
  },
};

const money = (cents) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(cents / 100);

function OverviewCard({ label, value, subtitle, icon: Icon, color }) {
  return (
    <Card sx={{ height: "100%", borderRadius: "20px" }}>
      <CardContent sx={{ p: 3, "&:last-child": { pb: 3 } }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              color="text.secondary"
              sx={{ fontSize: 13, fontWeight: 600 }}
            >
              {label}
            </Typography>

            <Typography
              sx={{
                fontSize: { xs: 25, md: 30 },
                fontWeight: 800,
                letterSpacing: "-0.8px",
                mt: 1.5,
                overflowWrap: "anywhere",
              }}
            >
              {value}
            </Typography>
          </Box>

          <Box
            sx={{
              width: 46,
              height: 46,
              flexShrink: 0,
              borderRadius: "14px",
              bgcolor: `${color}18`,
              color,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Icon />
          </Box>
        </Box>

        <Typography
          color="text.secondary"
          sx={{ fontSize: 12, mt: 1.75 }}
        >
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );
}

function BudgetCard({ budget, onEdit, onDelete }) {
  const details =
    categoryDetails[budget.category] ?? categoryDetails.Other;

  const Icon = details.icon;

  const color =
    budget.status === "exceeded"
      ? "error"
      : budget.status === "warning"
        ? "warning"
        : "success";

  const label =
    budget.status === "exceeded"
      ? "Limit reached"
      : budget.status === "warning"
        ? "Approaching limit"
        : "On track";

  const percentage = Number(budget.percentage) || 0;
  const progress = Math.max(0, Math.min(100, percentage));

  return (
    <Card
      sx={{
        height: "100%",
        borderRadius: "20px",
        transition:
          "transform 180ms ease, box-shadow 180ms ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.1)",
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": { transform: "none" },
        },
      }}
    >
      <CardContent sx={{ p: 3, "&:last-child": { pb: 3 } }}>
        {/* Header */}
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", minWidth: 0 }}
          >
            <Avatar
              variant="rounded"
              sx={{
                bgcolor: `${details.color}18`,
                color: details.color,
                width: 46,
                height: 46,
                borderRadius: "14px",
                flexShrink: 0,
              }}
            >
              <Icon />
            </Avatar>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 17,
                  fontWeight: 750,
                  overflowWrap: "anywhere",
                }}
              >
                {budget.category}
              </Typography>

              <Typography
                color="text.secondary"
                sx={{ fontSize: 12, mt: 0.5 }}
              >
                Monthly spending limit
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0}>
            <Tooltip title="Edit budget">
              <IconButton
                aria-label="Edit budget"
                size="small"
                onClick={() => onEdit(budget)}
                sx={{ color: "primary.main" }}
              >
                <EditRounded fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title="Delete budget">
              <IconButton
                aria-label="Delete budget"
                size="small"
                color="error"
                onClick={() => onDelete(budget)}
              >
                <DeleteOutlineRounded fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>

        {/* Spending amount */}
        <Box sx={{ mt: 3 }}>
          <Typography
            sx={{
              fontSize: { xs: 22, md: 25 },
              fontWeight: 800,
              letterSpacing: "-0.6px",
            }}
          >
            {money(budget.spent_cents)}
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ fontSize: 13, mt: 0.5 }}
          >
            spent of {money(budget.limit_cents)}
          </Typography>
        </Box>

        {/* Progress */}
        <Box sx={{ mt: 3 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 1.25,
            }}
          >
            <Typography
              color="text.secondary"
              fontSize={12}
            >
              Budget usage
            </Typography>

            <Typography fontWeight={750} fontSize={13}>
              {percentage}%
            </Typography>
          </Box>

          <LinearProgress
            variant="determinate"
            value={progress}
            color={color}
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: "action.hover",
              "& .MuiLinearProgress-bar": {
                borderRadius: 5,
              },
            }}
          />
        </Box>

        <Divider sx={{ my: 2.5 }} />

        {/* Status */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <Chip
            size="small"
            label={label}
            color={color}
            sx={{
              borderRadius: "9px",
              fontWeight: 700,
            }}
          />

          <Typography
            fontSize={12}
            fontWeight={650}
            color={
              budget.remaining_cents < 0
                ? "error.main"
                : "text.secondary"
            }
          >
            {budget.remaining_cents >= 0
              ? `${money(budget.remaining_cents)} remaining`
              : `${money(-budget.remaining_cents)} over budget`}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function Budgets() {
  const apiRequest = useApi();
  const showToast = useToast();

  const [month, setMonth] = useState(
    new Date().toLocaleDateString("en-CA").slice(0, 7)
  );

  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [category, setCategory] = useState("Groceries");
  const [limit, setLimit] = useState("");
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      setBudgets([]);

      try {
        const data = await getBudgets(apiRequest, month);
        if (active) setBudgets(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [month, apiRequest]);

  async function refresh() {
    const data = await getBudgets(apiRequest, month);
    setBudgets(data);
  }

  const availableCategories = categories.filter(
    (name) => !budgets.some((budget) => budget.category === name)
  );

  function openAdd() {
    if (availableCategories.length === 0) return;

    setEditing(false);
    setCategory(availableCategories[0]);
    setLimit("");
    setDialogError("");
    setDialogOpen(true);
  }

  function openEdit(budget) {
    setEditing(true);
    setCategory(budget.category);
    setLimit(String(budget.limit_cents / 100));
    setDialogError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    if (!saving) {
      setDialogOpen(false);
      setDialogError("");
    }
  }

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    const amountText = String(limit).trim();
    const amount = Number(amountText);

    if (
      !/^\d+(\.\d{1,2})?$/.test(amountText) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setDialogError(
        "Enter a valid positive budget amount (max 2 decimals)."
      );
      return;
    }

    setSaving(true);
    setError("");
    setDialogError("");

    try {
      await saveBudget(apiRequest, month, category, amount);

      setDialogOpen(false);
      showToast("Budget saved successfully.");

      try {
        await refresh();
      } catch (err) {
        setError(err.message);
      }
    } catch (err) {
      setDialogError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(budget) {
    if (
      !window.confirm(
        `Delete the ${budget.category} budget for ${formatMonthYear(month)}?`
      )
    ) {
      return;
    }

    try {
      setError("");

      await deleteBudget(apiRequest, month, budget.category);

      showToast("Budget deleted successfully.");

      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalLimit = budgets.reduce(
    (sum, budget) => sum + budget.limit_cents,
    0
  );

  const totalSpent = budgets.reduce(
    (sum, budget) => sum + budget.spent_cents,
    0
  );

  const remaining = totalLimit - totalSpent;

  const usagePercentage =
    totalLimit > 0
      ? (totalSpent / totalLimit) * 100
      : 0;

  return (
    <Box>
      {/* Page header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          mb: 3.5,
          justifyContent: "space-between",
          alignItems: {
            xs: "stretch",
            sm: "center",
          },
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              fontSize: { xs: 25, md: 32 },
              letterSpacing: "-1px",
            }}
          >
            Monthly Budgets
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ fontSize: 14, mt: 0.75 }}
          >
            Set spending limits and stay in control of your money.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ alignItems: { xs: "stretch", sm: "center" } }}
        >
          <MonthYearSelector
            value={month}
            onChange={setMonth}
          />

          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={openAdd}
            disabled={availableCategories.length === 0 || loading}
            sx={{
              borderRadius: "12px",
              px: 2.5,
              py: 1.25,
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            Add Budget
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            py: 8,
          }}
        >
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Financial overview */}
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <OverviewCard
                label="Total Budgeted"
                value={money(totalLimit)}
                subtitle="Combined monthly budget limits"
                icon={AccountBalanceWalletRounded}
                color="#82A8FF"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <OverviewCard
                label="Spending in Budgeted Categories"
                value={money(totalSpent)}
                subtitle={`${usagePercentage.toFixed(1)}% of the total budget used`}
                icon={TrendingUpRounded}
                color="#FB7185"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <OverviewCard
                label={remaining >= 0 ? "Remaining Budget" : "Over Budget"}
                value={money(Math.abs(remaining))}
                subtitle={
                  remaining >= 0
                    ? "Available across budgeted categories"
                    : "Spending above your combined limits"
                }
                icon={SavingsRounded}
                color={remaining >= 0 ? "#34D399" : "#FB7185"}
              />
            </Grid>
          </Grid>

          {/* Overall progress */}
          {budgets.length > 0 && (
            <Card sx={{ mb: 3, borderRadius: "20px" }}>
              <CardContent
                sx={{ p: 3, "&:last-child": { pb: 3 } }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 2,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{ fontSize: 17, fontWeight: 750 }}
                    >
                      Monthly Budget Overview
                    </Typography>

                    <Typography
                      color="text.secondary"
                      fontSize={12}
                      sx={{ mt: 0.5 }}
                    >
                      {formatMonthYear(month)} spending progress
                    </Typography>
                  </Box>

                  <Typography
                    sx={{
                      fontSize: 22,
                      fontWeight: 800,
                    }}
                  >
                    {usagePercentage.toFixed(1)}%
                  </Typography>
                </Box>

                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, Math.max(0, usagePercentage))}
                  color={
                    usagePercentage >= 100
                      ? "error"
                      : usagePercentage >= 80
                        ? "warning"
                        : "success"
                  }
                  sx={{
                    height: 12,
                    borderRadius: 6,
                    bgcolor: "action.hover",
                    mt: 3,
                    mb: 1.5,
                    "& .MuiLinearProgress-bar": {
                      borderRadius: 6,
                    },
                  }}
                />

                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 2,
                  }}
                >
                  <Typography color="text.secondary" fontSize={12}>
                    {money(totalSpent)} spent
                  </Typography>

                  <Typography color="text.secondary" fontSize={12}>
                    {money(totalLimit)} budgeted
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* Empty state */}
          {budgets.length === 0 && (
            <Card
              sx={{
                borderRadius: "20px",
                p: 4,
                mb: 3,
              }}
            >
              <Stack
                spacing={2}
                sx={{
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                <Box
                  sx={{
                    width: 72,
                    height: 72,
                    borderRadius: "20px",
                    bgcolor: "action.hover",
                    color: "primary.main",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <SavingsRounded sx={{ fontSize: 34 }} />
                </Box>

                <Typography
                  sx={{ fontSize: 18, fontWeight: 750 }}
                >
                  No budgets for this month
                </Typography>

                <Typography
                  color="text.secondary"
                  sx={{ maxWidth: 360, fontSize: 13 }}
                >
                  No budgets for this month. Click Add Budget to get started.
                </Typography>

                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  onClick={openAdd}
                >
                  Add Budget
                </Button>
              </Stack>
            </Card>
          )}

          {/* Budget category cards */}
          <Grid container spacing={2.5}>
            {budgets.map((budget) => (
              <Grid
                key={budget.id ?? budget.category}
                size={{ xs: 12, md: 6 }}
              >
                <BudgetCard
                  budget={budget}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                />
              </Grid>
            ))}
          </Grid>
        </>
      )}

      {/* Add/Edit Budget dialog */}
      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        fullWidth
        maxWidth="xs"
        aria-labelledby="budget-dialog-title"
        slotProps={{
          paper: {
            sx: {
              borderRadius: "22px",
              backgroundImage: "none",
            },
          },
        }}
      >
        <Box component="form" onSubmit={handleSave}>
          <DialogTitle
            id="budget-dialog-title"
            sx={{ px: 3, pt: 3, pb: 2 }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 2,
              }}
            >
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: "center" }}
              >
                <Box
                  sx={{
                    width: 46,
                    height: 46,
                    borderRadius: "14px",
                    background:
                      "linear-gradient(135deg, #6088FF, #8B5CF6)",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {editing ? <EditRounded /> : <AddRounded />}
                </Box>

                <Box>
                  <Typography
                    sx={{
                      fontSize: 19,
                      fontWeight: 800,
                    }}
                  >
                    {editing
                      ? "Edit Budget"
                      : "Add Monthly Budget"}
                  </Typography>

                  <Typography
                    color="text.secondary"
                    fontSize={12}
                    sx={{ mt: 0.5 }}
                  >
                    {editing
                      ? "Update your spending limit."
                      : "Create a monthly spending limit."}
                  </Typography>
                </Box>
              </Stack>

              <IconButton
                aria-label="Close"
                onClick={closeDialog}
                disabled={saving}
              >
                <CloseRounded />
              </IconButton>
            </Box>
          </DialogTitle>

          <Divider />

          <DialogContent sx={{ px: 3, py: 3 }}>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              {dialogError && (
                <Alert severity="error">
                  {dialogError}
                </Alert>
              )}

              <TextField
                label="Month"
                value={formatMonthYear(month)}
                slotProps={{
                  input: { readOnly: true },
                }}
                fullWidth
              />

              <TextField
                select
                label="Category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
                disabled={editing || saving}
                fullWidth
              >
                {(editing
                  ? [category]
                  : availableCategories
                ).map((item) => (
                  <MenuItem key={item} value={item}>
                    {item}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Budget Limit (CAD)"
                type="number"
                value={limit}
                onChange={(event) =>
                  setLimit(event.target.value)
                }
                disabled={saving}
                placeholder="0.00"
                required
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        $
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        CAD
                      </InputAdornment>
                    ),
                  },
                  htmlInput: {
                    min: "0.01",
                    step: "0.01",
                  },
                }}
                sx={{
                  "& input": {
                    fontSize: 20,
                    fontWeight: 700,
                  },
                }}
              />
            </Stack>
          </DialogContent>

          <Divider />

          <DialogActions
            sx={{
              px: 3,
              py: 2.5,
              gap: 1,
            }}
          >
            <Button
              onClick={closeDialog}
              disabled={saving}
              color="inherit"
              variant="outlined"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              startIcon={
                saving ? (
                  <CircularProgress
                    size={16}
                    color="inherit"
                  />
                ) : (
                  <CheckRounded />
                )
              }
            >
              {saving ? "Saving..." : "Save Budget"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
