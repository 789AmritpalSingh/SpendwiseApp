
import { useEffect, useState } from "react";
import { useTheme } from "@mui/material/styles";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Stack,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Alert,
  Chip,
  Button,
  Avatar,
} from "@mui/material";

import {
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  AccountBalanceWalletRounded,
  SavingsRounded,
  TrendingUpRounded,
  ReceiptLongRounded,
  RefreshRounded,
  AutoGraphRounded,
} from "@mui/icons-material";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import MonthYearSelector from "../components/MonthYearSelector";
import DashboardSkeleton from "../components/DashboardSkeleton";
import { formatMonthYear } from "../utils/monthYear";
import { formatTransactionDate } from "../utils/date";
import { useApi } from "../hooks/useApi";

import { getAnalytics } from "../services/analyticsService";
import { getTransactions } from "../services/transactionService";
import { getBudgets } from "../services/budgetService";

const COLORS = [
  "#82A8FF",
  "#34D399",
  "#FBBF24",
  "#A78BFA",
  "#FB7185",
  "#22D3EE",
  "#F472B6",
];

const money = (cents) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(cents / 100);

const moneyFromDollars = (amount) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(amount);

const cardStyle = {
  borderRadius: "20px",
  height: "100%",
  overflow: "hidden",
};

function SummaryCard({ label, value, description, icon: Icon, color }) {
  const theme = useTheme();
  const dark = theme.palette.mode === "dark";

  return (
    <Card
      sx={{
        ...cardStyle,
        transition: "transform 180ms ease, box-shadow 180ms ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: dark
            ? "0 14px 32px rgba(0,0,0,0.22)"
            : "0 14px 32px rgba(25,38,75,0.09)",
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": { transform: "none" },
        },
      }}
    >
      <CardContent sx={{ p: 2.75, "&:last-child": { pb: 2.75 } }}>
<Stack
  direction="row"
  sx={{
    mb: 2.5,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  }}
>
          <Typography
            color="text.secondary"
            fontSize={13}
            fontWeight={600}
          >
            {label}
          </Typography>

          <Box
            sx={{
              width: 42,
              height: 42,
              flexShrink: 0,
              borderRadius: "13px",
              display: "grid",
              placeItems: "center",
              bgcolor: `${color}18`,
              color,
            }}
          >
            <Icon fontSize="small" />
          </Box>
        </Stack>

        <Typography
          sx={{
            fontSize: { xs: 24, md: 27 },
            fontWeight: 800,
            letterSpacing: "-0.8px",
            color: "text.primary",
          }}
        >
          {value}
        </Typography>

        <Typography
          fontSize={12}
          color="text.secondary"
          sx={{ mt: 1 }}
        >
          {description}
        </Typography>
      </CardContent>
    </Card>
  );
}

function SectionHeading({ title, subtitle, icon: Icon }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: "12px",
          bgcolor: "action.hover",
          color: "primary.main",
          display: "grid",
          placeItems: "center",
        }}
      >
        <Icon fontSize="small" />
      </Box>

      <Box>
        <Typography
          variant="h6"
          sx={{ fontSize: 17, fontWeight: 750 }}
        >
          {title}
        </Typography>

        {subtitle && (
          <Typography color="text.secondary" fontSize={12}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

export default function Dashboard() {
  const apiRequest = useApi();
  const theme = useTheme();

  const [month, setMonth] = useState(
    new Date().toLocaleDateString("en-CA").slice(0, 7)
  );

  const [retryCount, setRetryCount] = useState(0);

  const [analytics, setAnalytics] = useState({
    income_cents: 0,
    expenses_cents: 0,
    balance_cents: 0,
    savings_rate: 0,
    monthly_trend: [],
    category_breakdown: [],
  });

  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const dark = theme.palette.mode === "dark";
  const chartTextColor = theme.palette.text.secondary;
  const chartGridColor = theme.palette.divider;
  const chartBackground = theme.palette.background.paper;

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");

      setAnalytics({
        income_cents: 0,
        expenses_cents: 0,
        balance_cents: 0,
        savings_rate: 0,
        monthly_trend: [],
        category_breakdown: [],
      });

      setTransactions([]);
      setBudgets([]);

      try {
        const [analyticsData, transactionData, budgetData] =
          await Promise.all([
            getAnalytics(apiRequest, month),
            getTransactions(apiRequest),
            getBudgets(apiRequest, month),
          ]);

        if (active) {
          setAnalytics(analyticsData);
          setTransactions(transactionData);
          setBudgets(budgetData);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [month, retryCount, apiRequest]);

  const trendData = analytics.monthly_trend.map((item) => ({
    month: new Date(`${item.month}-01T12:00:00`).toLocaleDateString(
      "en-CA",
      {
        month: "short",
        year: "numeric",
      }
    ),
    Income: item.income_cents / 100,
    Expenses: item.expenses_cents / 100,
  }));

  const categoryData = analytics.category_breakdown.map(
    (item) => ({
      name: item.category,
      value: item.amount_cents / 100,
    })
  );

  const recentTransactions = transactions
    .filter((transaction) => transaction.date.startsWith(month))
    .slice(0, 5);

  const budgetWarnings = budgets.filter(
    (budget) => budget.status !== "on_track"
  );

  const summaryCards = [
    {
      label: "Monthly Income",
      value: money(analytics.income_cents),
      description: "Money received this month",
      icon: ArrowDownwardRounded,
      color: "#34D399",
    },
    {
      label: "Monthly Expenses",
      value: money(analytics.expenses_cents),
      description: "Money spent this month",
      icon: ArrowUpwardRounded,
      color: "#FB7185",
    },
    {
      label: "Savings Rate",
      value: `${analytics.savings_rate}%`,
      description: "Percentage of income saved",
      icon: SavingsRounded,
      color: "#A78BFA",
    },
  ];

  const chartTooltipStyle = {
    backgroundColor: chartBackground,
    border: `1px solid ${chartGridColor}`,
    borderRadius: 12,
    color: theme.palette.text.primary,
  };

  return (
    <Box>
      {/* Page heading */}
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
            Financial Dashboard
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ mt: 0.75, fontSize: 14 }}
          >
            A clearer picture of your money, all in one place.
          </Typography>
        </Box>

        <MonthYearSelector value={month} onChange={setMonth} />
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshRounded />}
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          }
        >
          Unable to load financial data: {error}
        </Alert>
      )}

      {loading && <DashboardSkeleton />}

      {!loading && !error && (
        <Stack spacing={3}>
          {/* Balance hero */}
          <Box
            sx={{
              position: "relative",
              overflow: "hidden",
              borderRadius: "24px",
              p: { xs: 3, md: 4 },
              color: "#fff",
              background:
                "linear-gradient(115deg, #213E91 0%, #4454AE 52%, #7251B3 100%)",
              boxShadow: dark
                ? "0 16px 40px rgba(29,50,130,0.2)"
                : "0 16px 40px rgba(50,70,170,0.15)",
            }}
          >
            <Box
              sx={{
                position: "absolute",
                width: 260,
                height: 260,
                borderRadius: "50%",
                border: "55px solid rgba(255,255,255,0.05)",
                right: -75,
                top: -95,
                pointerEvents: "none",
              }}
            />

<Stack
  direction="row"
  sx={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    position: "relative",
    zIndex: 1,
    gap: 2,
  }}
>
              <Box>
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "1.8px",
                    color: "rgba(255,255,255,0.8)",
                  }}
                >
                  MONTHLY BALANCE
                </Typography>

                <Typography
                  sx={{
                    fontSize: { xs: 36, sm: 44, md: 52 },
                    fontWeight: 800,
                    letterSpacing: "-1.8px",
                    mt: 1,
                    overflowWrap: "anywhere",
                  }}
                >
                  {money(analytics.balance_cents)}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 13,
                    color: "rgba(255,255,255,0.78)",
                    mt: 1,
                  }}
                >
                  Income minus expenses · {formatMonthYear(month)}
                </Typography>
              </Box>

              <Box
                sx={{
                  width: 48,
                  height: 48,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "15px",
                  bgcolor: "rgba(255,255,255,0.14)",
                  flexShrink: 0,
                }}
              >
                <AccountBalanceWalletRounded />
              </Box>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 1, sm: 3 }}
              sx={{
                mt: 4,
                pt: 2.5,
                borderTop: "1px solid rgba(255,255,255,0.18)",
                position: "relative",
                zIndex: 1,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <ArrowDownwardRounded
                  sx={{ fontSize: 17, color: "#A7F3D0" }}
                />
                <Typography fontSize={13}>
                  Income: <strong>{money(analytics.income_cents)}</strong>
                </Typography>
              </Stack>

              <Stack direction="row" alignItems="center" spacing={1}>
                <ArrowUpwardRounded
                  sx={{ fontSize: 17, color: "#FECDD3" }}
                />
                <Typography fontSize={13}>
                  Expenses: <strong>{money(analytics.expenses_cents)}</strong>
                </Typography>
              </Stack>
            </Stack>
          </Box>

          {/* Summary cards */}
          <Grid container spacing={2.5}>
            {summaryCards.map((card) => (
              <Grid
                key={card.label}
                size={{ xs: 12, sm: 6, md: 4 }}
              >
                <SummaryCard {...card} />
              </Grid>
            ))}
          </Grid>

          {/* Budget warnings */}
          {budgetWarnings.length > 0 && (
            <Alert severity="warning" sx={{ borderRadius: 3 }}>
              {budgetWarnings.length} budget category(s) have reached
              at least 80% of their monthly limit:{" "}
              {budgetWarnings
                .map((budget) => budget.category)
                .join(", ")}
              .
            </Alert>
          )}

          {/* Analytics charts */}
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card sx={cardStyle}>
                <CardContent
                  sx={{ p: 3, "&:last-child": { pb: 3 } }}
                >
                  <SectionHeading
                    title="Income vs Expenses"
                    subtitle="Financial activity over the last 6 months"
                    icon={AutoGraphRounded}
                  />

                  <Box sx={{ height: 330, mt: 3 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={trendData}
                        margin={{
                          top: 10,
                          right: 8,
                          left: 0,
                          bottom: 0,
                        }}
                        barGap={5}
                      >
                        <CartesianGrid
                          stroke={chartGridColor}
                          strokeDasharray="4 5"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="month"
                          tick={{
                            fill: chartTextColor,
                            fontSize: 11,
                          }}
                          axisLine={false}
                          tickLine={false}
                          tickMargin={12}
                        />

                        <YAxis
                          tick={{
                            fill: chartTextColor,
                            fontSize: 11,
                          }}
                          axisLine={false}
                          tickLine={false}
                          width={65}
                          tickFormatter={(value) =>
                            `$${Number(value).toLocaleString("en-CA")}`
                          }
                        />

                        <Tooltip
                          cursor={{
                            fill: theme.palette.action.hover,
                          }}
                          contentStyle={chartTooltipStyle}
                          labelStyle={{
                            color: theme.palette.text.primary,
                          }}
                          itemStyle={{
                            color: theme.palette.text.primary,
                          }}
                          formatter={(value) =>
                            moneyFromDollars(value)
                          }
                        />

                        <Legend
                          verticalAlign="bottom"
                          wrapperStyle={{
                            paddingTop: 16,
                            color: chartTextColor,
                          }}
                        />

                        <Bar
                          dataKey="Income"
                          fill="#34D399"
                          radius={[7, 7, 0, 0]}
                          maxBarSize={38}
                        />

                        <Bar
                          dataKey="Expenses"
                          fill="#FB7185"
                          radius={[7, 7, 0, 0]}
                          maxBarSize={38}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 5 }}>
              <Card sx={cardStyle}>
                <CardContent
                  sx={{ p: 3, "&:last-child": { pb: 3 } }}
                >
                  <SectionHeading
                    title="Spending by Category"
                    subtitle="Where your money goes"
                    icon={TrendingUpRounded}
                  />

                  {categoryData.length === 0 ? (
                    <Box
                      sx={{
                        height: 330,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexDirection: "column",
                        gap: 2,
                      }}
                    >
                      <Box
                        sx={{
                          width: 70,
                          height: 70,
                          borderRadius: "20px",
                          bgcolor: "action.hover",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <ReceiptLongRounded
                          sx={{
                            fontSize: 30,
                            color: "text.secondary",
                          }}
                        />
                      </Box>

                      <Typography
                        color="text.primary"
                        fontWeight={700}
                      >
                        No expenses for this month
                      </Typography>

                      <Typography
                        color="text.secondary"
                        fontSize={13}
                        textAlign="center"
                      >
                        Your spending breakdown will appear here.
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{ height: 330, mt: 3 }}>
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <PieChart>
                          <Pie
                            data={categoryData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="43%"
                            innerRadius={62}
                            outerRadius={97}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {categoryData.map((entry, index) => (
                              <Cell
                                key={entry.name}
                                fill={
                                  COLORS[index % COLORS.length]
                                }
                              />
                            ))}
                          </Pie>

                          <Tooltip
                            contentStyle={chartTooltipStyle}
                            labelStyle={{
                              color: theme.palette.text.primary,
                            }}
                            itemStyle={{
                              color: theme.palette.text.primary,
                            }}
                            formatter={(value) =>
                              moneyFromDollars(value)
                            }
                          />

                          <Legend
                            verticalAlign="bottom"
                            wrapperStyle={{
                              fontSize: 12,
                              color: chartTextColor,
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Recent transactions */}
          <Card sx={cardStyle}>
            <CardContent
              sx={{ p: 3, "&:last-child": { pb: 3 } }}
            >
              <SectionHeading
                title={`Recent Transactions — ${formatMonthYear(month)}`}
                subtitle="Your latest financial activity"
                icon={ReceiptLongRounded}
              />

              <TableContainer sx={{ mt: 3 }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Description</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell align="right">Amount</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {recentTransactions.map((transaction) => {
                      const isIncome =
                        transaction.type === "income";

                      return (
                        <TableRow
                          key={transaction.id}
                          hover
                          sx={{
                            "& td": {
                              py: 2,
                            },
                          }}
                        >
                          <TableCell
                            sx={{
                              whiteSpace: "nowrap",
                              color: "text.secondary",
                            }}
                          >
                            {formatTransactionDate(
                              transaction.date
                            )}
                          </TableCell>

                          <TableCell>
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={1.5}
                            >
                              <Avatar
                                variant="rounded"
                                sx={{
                                  width: 36,
                                  height: 36,
                                  bgcolor: isIncome
                                    ? "rgba(52,211,153,0.12)"
                                    : "rgba(251,113,133,0.12)",
                                  color: isIncome
                                    ? "#34D399"
                                    : "#FB7185",
                                }}
                              >
                                {isIncome ? (
                                  <ArrowDownwardRounded
                                    fontSize="small"
                                  />
                                ) : (
                                  <ArrowUpwardRounded
                                    fontSize="small"
                                  />
                                )}
                              </Avatar>

                              <Typography
                                fontWeight={650}
                                fontSize={13}
                              >
                                {transaction.description}
                              </Typography>
                            </Stack>
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              variant="outlined"
                              label={transaction.category}
                              sx={{ borderRadius: "8px" }}
                            />
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={transaction.type}
                              color={
                                isIncome ? "success" : "error"
                              }
                              variant="outlined"
                              sx={{
                                textTransform: "capitalize",
                                borderRadius: "8px",
                              }}
                            />
                          </TableCell>

                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 750,
                              color: isIncome
                                ? "success.main"
                                : "error.main",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {isIncome ? "+" : "-"}
                            {moneyFromDollars(transaction.amount)}
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {recentTransactions.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          align="center"
                          sx={{ py: 6 }}
                        >
                          <ReceiptLongRounded
                            sx={{
                              fontSize: 35,
                              color: "text.disabled",
                              mb: 1,
                            }}
                          />

                          <Typography
                            color="text.secondary"
                            fontSize={13}
                          >
                            No transactions for this month
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Stack>
      )}
    </Box>
  );
}
