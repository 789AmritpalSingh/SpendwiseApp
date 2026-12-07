
import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@mui/material/styles";

import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  MenuItem,
  Stack,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  TablePagination,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  InputAdornment,
  Avatar,
  Tooltip,
  Grid,
} from "@mui/material";

import {
  AddRounded,
  EditRounded,
  DeleteOutlineRounded,
  SearchRounded,
  FilterListRounded,
  ReceiptLongRounded,
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  AccountBalanceWalletRounded,
  CloseRounded,
  CalendarMonthRounded,
} from "@mui/icons-material";

import { formatTransactionDate } from "../utils/date";
import { formatMonthYear } from "../utils/monthYear";
import { useToast } from "../hooks/useToast";
import { useApi } from "../hooks/useApi";
import TransactionForm from "../components/TransactionForm";

import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
} from "../services/transactionService";

const money = (amount) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(amount);

// Summary card
function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const theme = useTheme();
  const dark = theme.palette.mode === "dark";

  return (
    <Card
      sx={{
        height: "100%",
        borderRadius: "20px",
        transition: "transform 180ms ease",
        "&:hover": {
          transform: "translateY(-2px)",
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": {
            transform: "none",
          },
        },
      }}
    >
      <CardContent
        sx={{
          p: 2.75,
          "&:last-child": {
            pb: 2.75,
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              color="text.secondary"
              sx={{
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {title}
            </Typography>

            <Typography
              sx={{
                fontSize: { xs: 23, md: 27 },
                fontWeight: 800,
                letterSpacing: "-0.8px",
                mt: 1.25,
                overflowWrap: "anywhere",
              }}
            >
              {value}
            </Typography>
          </Box>

          <Box
            sx={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: "13px",
              display: "grid",
              placeItems: "center",
              bgcolor: dark ? `${color}20` : `${color}14`,
              color,
            }}
          >
            <Icon fontSize="small" />
          </Box>
        </Box>

        <Typography
          color="text.secondary"
          sx={{
            fontSize: 12,
            mt: 1.5,
          }}
        >
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function Transactions() {
  const apiRequest = useApi();
  const showToast = useToast();
  const theme = useTheme();

  // Transaction data
  const [transactions, setTransactions] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");

  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Form
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Loading and errors
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const dark = theme.palette.mode === "dark";

  // Refresh transactions after adding, editing or deleting
  async function loadTransactions() {
    try {
      setError("");

      const data = await getTransactions(apiRequest);
      setTransactions(data);

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  // Initial data load
  useEffect(() => {
    let active = true;

    async function fetchInitialTransactions() {
      try {
        const data = await getTransactions(apiRequest);

        if (active) {
          setTransactions(data);
          setError("");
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

    fetchInitialTransactions();

    return () => {
      active = false;
    };
  }, [apiRequest]);

  // Available categories
  const categories = useMemo(
    () =>
      [...new Set(transactions.map((t) => t.category))]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [transactions]
  );

  // Available months, newest first
  const availableMonths = useMemo(() => {
    return [
      ...new Set(
        transactions
          .map((transaction) => transaction.date?.slice(0, 7))
          .filter(Boolean)
      ),
    ].sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  // Apply all filters
  const filteredTransactions = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesSearch =
        transaction.description
          .toLowerCase()
          .includes(searchText) ||
        transaction.category
          .toLowerCase()
          .includes(searchText);

      const matchesType =
        filter === "all" ||
        transaction.type === filter;

      const matchesCategory =
        categoryFilter === "all" ||
        transaction.category === categoryFilter;

      const matchesMonth =
        monthFilter === "all" ||
        transaction.date.startsWith(monthFilter);

      return (
        matchesSearch &&
        matchesType &&
        matchesCategory &&
        matchesMonth
      );
    });
  }, [
    transactions,
    search,
    filter,
    categoryFilter,
    monthFilter,
  ]);

  // Calculate totals from ALL filtered transactions
  const totals = useMemo(() => {
    return filteredTransactions.reduce(
      (result, transaction) => {
        if (transaction.type === "income") {
          result.income += transaction.amount;
        } else if (transaction.type === "expense") {
          result.expenses += transaction.amount;
        }

        return result;
      },
      {
        income: 0,
        expenses: 0,
      }
    );
  }, [filteredTransactions]);

  // Pagination calculations
  const maxPage = Math.max(
    0,
    Math.ceil(filteredTransactions.length / rowsPerPage) - 1
  );

  const currentPage = Math.min(page, maxPage);

  const paginatedTransactions = filteredTransactions.slice(
    currentPage * rowsPerPage,
    currentPage * rowsPerPage + rowsPerPage
  );

  const handlePageChange = (_event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(Number(event.target.value));
    setPage(0);
  };

  // Filter handlers
  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(0);
  };

  const handleTypeChange = (event) => {
    setFilter(event.target.value);
    setPage(0);
  };

  const handleCategoryChange = (event) => {
    setCategoryFilter(event.target.value);
    setPage(0);
  };

  const handleMonthChange = (event) => {
    setMonthFilter(event.target.value);
    setPage(0);
  };

  const hasFilters =
    search.trim() !== "" ||
    filter !== "all" ||
    categoryFilter !== "all" ||
    monthFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setFilter("all");
    setCategoryFilter("all");
    setMonthFilter("all");
    setPage(0);
  };

  // Add or edit transaction
  const handleSave = async (transaction) => {
    const isEditing = Boolean(editing);

    if (isEditing) {
      await updateTransaction(
        apiRequest,
        editing.id,
        transaction
      );
    } else {
      await addTransaction(apiRequest, transaction);
    }

    showToast(
      isEditing
        ? "Transaction updated successfully."
        : "Transaction added successfully."
    );

    // Keep successful save separate from refresh errors
    await loadTransactions();
  };

  // Delete transaction
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this transaction?")) {
      return;
    }

    try {
      await deleteTransaction(apiRequest, id);

      showToast("Transaction deleted successfully.");

      await loadTransactions();
    } catch (err) {
      setError(err.message);
      showToast(
        "Unable to delete transaction.",
        "error"
      );
    }
  };

  // Open forms
  const openAddForm = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEditForm = (transaction) => {
    setEditing(transaction);
    setOpen(true);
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
            Transactions
          </Typography>

          <Typography
            color="text.secondary"
            sx={{
              fontSize: 14,
              mt: 0.75,
            }}
          >
            Track, search and manage your financial activity.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRounded />}
          onClick={openAddForm}
          sx={{
            borderRadius: "12px",
            px: 2.5,
            py: 1.25,
            fontWeight: 700,
            alignSelf: {
              xs: "stretch",
              sm: "center",
            },
          }}
        >
          Add Transaction
        </Button>
      </Stack>

      {/* Error */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 3 }}
        >
          {error}
        </Alert>
      )}

      {/* Summary cards */}
      {!loading && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <StatCard
              title="Total Transactions"
              value={filteredTransactions.length.toLocaleString(
                "en-CA"
              )}
              subtitle={
                hasFilters
                  ? "Matching your current filters"
                  : "Transactions in your account"
              }
              icon={ReceiptLongRounded}
              color="#82A8FF"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <StatCard
              title="Total Income"
              value={money(totals.income)}
              subtitle="Income in the current results"
              icon={ArrowDownwardRounded}
              color="#34D399"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <StatCard
              title="Total Expenses"
              value={money(totals.expenses)}
              subtitle="Expenses in the current results"
              icon={ArrowUpwardRounded}
              color="#FB7185"
            />
          </Grid>
        </Grid>
      )}

      {/* Search and filter panel */}
      <Card
        sx={{
          p: { xs: 2, md: 2.5 },
          mb: 3,
          borderRadius: "20px",
        }}
      >
        <Stack spacing={2.5}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center" }}
          >
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: "10px",
                bgcolor: "action.hover",
                color: "primary.main",
                display: "grid",
                placeItems: "center",
              }}
            >
              <FilterListRounded fontSize="small" />
            </Box>

            <Box>
              <Typography
                fontWeight={750}
                fontSize={15}
              >
                Search & Filter
              </Typography>

              <Typography
                color="text.secondary"
                fontSize={12}
              >
                Find the transactions you need
              </Typography>
            </Box>
          </Stack>

          {/* Filter controls */}
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
          >
            <TextField
              label="Search transactions"
              placeholder="Search description or category..."
              value={search}
              onChange={handleSearchChange}
              sx={{
                flex: 1,
                minWidth: { xs: "100%", md: 220 },
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded
                        sx={{ color: "text.secondary" }}
                      />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              select
              label="Type"
              value={filter}
              onChange={handleTypeChange}
              sx={{
                minWidth: { xs: "100%", md: 145 },
              }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="income">Income</MenuItem>
              <MenuItem value="expense">Expenses</MenuItem>
            </TextField>

            <TextField
              select
              label="Category"
              value={categoryFilter}
              onChange={handleCategoryChange}
              sx={{
                minWidth: { xs: "100%", md: 175 },
              }}
            >
              <MenuItem value="all">
                All Categories
              </MenuItem>

              {categories.map((category) => (
                <MenuItem
                  key={category}
                  value={category}
                >
                  {category}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Month"
              value={monthFilter}
              onChange={handleMonthChange}
              sx={{
                minWidth: { xs: "100%", md: 180 },
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <CalendarMonthRounded
                        sx={{
                          fontSize: 19,
                          color: "text.secondary",
                        }}
                      />
                    </InputAdornment>
                  ),
                },
              }}
            >
              <MenuItem value="all">
                All Months
              </MenuItem>

              {availableMonths.map((month) => (
                <MenuItem
                  key={month}
                  value={month}
                >
                  {formatMonthYear(month)}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {hasFilters && (
            <Box>
              <Button
                variant="text"
                size="small"
                startIcon={<CloseRounded />}
                onClick={clearFilters}
              >
                Clear Filters
              </Button>
            </Box>
          )}
        </Stack>
      </Card>

      {/* Transactions table */}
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
        <Card
          sx={{
            overflow: "hidden",
            borderRadius: "20px",
          }}
        >
          {/* Table heading */}
          <Box
            sx={{
              px: { xs: 2, md: 3 },
              py: 2.5,
              borderBottom: "1px solid",
              borderColor: "divider",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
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
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  bgcolor: "action.hover",
                  color: "primary.main",
                  borderRadius: "12px",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <AccountBalanceWalletRounded fontSize="small" />
              </Box>

              <Box>
                <Typography
                  fontWeight={750}
                  fontSize={16}
                >
                  All Transactions
                </Typography>

                <Typography
                  color="text.secondary"
                  fontSize={12}
                >
                  {filteredTransactions.length} results
                </Typography>
              </Box>
            </Stack>

            <Chip
              label="CAD"
              size="small"
              variant="outlined"
              sx={{
                fontWeight: 700,
                borderRadius: "8px",
              }}
            />
          </Box>

          {/* Table */}
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">
                    Amount
                  </TableCell>
                  <TableCell align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {paginatedTransactions.map((transaction) => {
                  const isIncome =
                    transaction.type === "income";

                  return (
                    <TableRow
                      key={transaction.id}
                      hover
                      sx={{
                        "& td": {
                          py: 1.75,
                        },
                        "&:hover": {
                          bgcolor: dark
                            ? "rgba(130,168,255,0.035)"
                            : "rgba(66,99,235,0.025)",
                        },
                      }}
                    >
                      {/* Date */}
                      <TableCell
                        sx={{
                          whiteSpace: "nowrap",
                          color: "text.secondary",
                          fontSize: 13,
                        }}
                      >
                        {formatTransactionDate(
                          transaction.date
                        )}
                      </TableCell>

                      {/* Description */}
                      <TableCell>
                        <Stack
                          direction="row"
                          spacing={1.5}
                          sx={{ alignItems: "center" }}
                        >
                          <Avatar
                            variant="rounded"
                            sx={{
                              width: 38,
                              height: 38,
                              flexShrink: 0,
                              borderRadius: "12px",
                              bgcolor: isIncome
                                ? "rgba(52,211,153,0.12)"
                                : "rgba(251,113,133,0.12)",
                              color: isIncome
                                ? "#34D399"
                                : "#FB7185",
                            }}
                          >
                            {isIncome ? (
                              <ArrowDownwardRounded fontSize="small" />
                            ) : (
                              <ArrowUpwardRounded fontSize="small" />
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

                      {/* Category */}
                      <TableCell>
                        <Chip
                          label={transaction.category}
                          size="small"
                          variant="outlined"
                          sx={{
                            borderRadius: "8px",
                            maxWidth: 160,
                          }}
                        />
                      </TableCell>

                      {/* Type */}
                      <TableCell>
                        <Chip
                          label={transaction.type}
                          color={
                            isIncome ? "success" : "error"
                          }
                          variant="outlined"
                          size="small"
                          sx={{
                            borderRadius: "8px",
                            textTransform: "capitalize",
                            fontWeight: 650,
                          }}
                        />
                      </TableCell>

                      {/* Amount */}
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 750,
                          whiteSpace: "nowrap",
                          color: isIncome
                            ? "success.main"
                            : "error.main",
                        }}
                      >
                        {isIncome ? "+" : "-"}
                        {money(transaction.amount)}
                      </TableCell>

                      {/* Actions */}
                      <TableCell align="right">
                        <Stack
                          direction="row"
                          spacing={0.5}
                          sx={{
                            justifyContent: "flex-end",
                          }}
                        >
                          <Tooltip title="Edit">
                            <IconButton
                              size="small"
                              aria-label="Edit transaction"
                              onClick={() =>
                                openEditForm(transaction)
                              }
                              sx={{
                                color: "primary.main",
                                borderRadius: "9px",
                              }}
                            >
                              <EditRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Delete">
                            <IconButton
                              size="small"
                              color="error"
                              aria-label="Delete transaction"
                              onClick={() =>
                                handleDelete(transaction.id)
                              }
                              sx={{
                                borderRadius: "9px",
                              }}
                            >
                              <DeleteOutlineRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* Empty results */}
                {filteredTransactions.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      align="center"
                      sx={{ py: 7 }}
                    >
                      <ReceiptLongRounded
                        sx={{
                          fontSize: 40,
                          color: "text.disabled",
                          mb: 1,
                        }}
                      />

                      <Typography
                        fontWeight={700}
                        sx={{ mb: 0.75 }}
                      >
                        No transactions found
                      </Typography>

                      <Typography
                        color="text.secondary"
                        fontSize={13}
                      >
                        {hasFilters
                          ? "Try adjusting your search or filters."
                          : "Add a transaction to get started."}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination */}
          <TablePagination
            component="div"
            count={filteredTransactions.length}
            page={currentPage}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[10, 25, 50]}
            labelRowsPerPage="Transactions per page:"
            sx={{
              borderTop: "1px solid",
              borderColor: "divider",
              "& .MuiTablePagination-toolbar": {
                flexWrap: "wrap",
                justifyContent: "flex-end",
                py: 1,
              },
            }}
          />
        </Card>
      )}

      {/* Existing Add/Edit Transaction form */}
      {open && (
        <TransactionForm
          key={editing?.id ?? "new"}
          open={open}
          transaction={editing}
          onClose={() => setOpen(false)}
          onSave={handleSave}
        />
      )}
    </Box>
  );
}
