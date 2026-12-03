
import { useState } from "react";

import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Stack,
  Alert,
  Typography,
  IconButton,
  InputAdornment,
  CircularProgress,
  Divider,
} from "@mui/material";

import {
  CloseRounded,
  AddRounded,
  EditRounded,
  ArrowUpwardRounded,
  ArrowDownwardRounded,
  CalendarMonthRounded,
  NotesRounded,
  CategoryRounded,
  PaymentsRounded,
  CheckRounded,
} from "@mui/icons-material";

import { categorizeTransaction } from "../utils/categorize";

const emptyTransaction = {
  date: new Date().toLocaleDateString("en-CA"),
  description: "",
  amount: "",
  category: "Other",
  type: "expense",
};

const categories = [
  "Groceries",
  "Food & Dining",
  "Entertainment",
  "Transportation",
  "Housing",
  "Utilities",
  "Salary",
  "Other Income",
  "Other",
];

export default function TransactionForm({
  open,
  onClose,
  onSave,
  transaction,
}) {
  const isEditing = Boolean(transaction);

  const [form, setForm] = useState(() =>
    transaction
      ? {
          date: transaction.date,
          description: transaction.description,
          amount: String(transaction.amount),
          category: transaction.category,
          type: transaction.type,
        }
      : {
          ...emptyTransaction,
          date: new Date().toLocaleDateString("en-CA"),
        }
  );

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isIncome = form.type === "income";

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleDescription = (description) => {
    setForm((previous) => ({
      ...previous,
      description,
      category: categorizeTransaction(
        description,
        previous.type
      ),
    }));
  };

  const handleType = (type) => {
    setForm((previous) => ({
      ...previous,
      type,
      category: categorizeTransaction(
        previous.description,
        type
      ),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const amountText = String(form.amount).trim();
    const amount = Number(amountText);

    if (
      !form.description.trim() ||
      !form.date ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(amountText)
    ) {
      setError(
        "Enter a valid description, date and positive amount (max 2 decimals)."
      );
      return;
    }

    setSaving(true);
    setError("");

    try {
      await onSave({
        ...form,
        description: form.description.trim(),
        amount,
      });

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="transaction-dialog-title"
      slotProps={{
        paper: {
          sx: {
            borderRadius: { xs: 2.5, sm: "24px" },
            backgroundImage: "none",
            overflow: "hidden",
          },
        },
      }}
    >
      <Box component="form" onSubmit={handleSubmit}>
        {/* Header */}
        <DialogTitle
          id="transaction-dialog-title"
          sx={{
            px: { xs: 2.5, sm: 3 },
            pt: 3,
            pb: 2,
          }}
        >
          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center", minWidth: 0 }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  flexShrink: 0,
                  borderRadius: "15px",
                  display: "grid",
                  placeItems: "center",
                  background:
                    "linear-gradient(135deg, #6088FF, #8B5CF6)",
                  color: "#fff",
                  boxShadow:
                    "0 8px 20px rgba(99,102,241,0.2)",
                }}
              >
                {isEditing ? (
                  <EditRounded />
                ) : (
                  <AddRounded />
                )}
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 21,
                    fontWeight: 800,
                    letterSpacing: "-0.6px",
                  }}
                >
                  {isEditing
                    ? "Edit Transaction"
                    : "Add Transaction"}
                </Typography>

                <Typography
                  color="text.secondary"
                  sx={{ fontSize: 12, mt: 0.5 }}
                >
                  {isEditing
                    ? "Update your transaction details."
                    : "Record your income or expenses."}
                </Typography>
              </Box>
            </Stack>

            <IconButton
              aria-label="Close"
              onClick={onClose}
              disabled={saving}
              sx={{
                alignSelf: "flex-start",
                bgcolor: "action.hover",
                borderRadius: "10px",
              }}
            >
              <CloseRounded fontSize="small" />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent
          sx={{
            px: { xs: 2.5, sm: 3 },
            py: 3,
          }}
        >
          <Stack spacing={3}>
            {error && (
              <Alert
                severity="error"
                sx={{ borderRadius: "12px" }}
              >
                {error}
              </Alert>
            )}

            {/* Transaction type */}
            <Box>
              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 700,
                  mb: 1.25,
                }}
              >
                Transaction Type
              </Typography>

              <TextField
                select
                label="Transaction Type"
                value={form.type}
                onChange={(event) =>
                  handleType(event.target.value)
                }
                fullWidth
                disabled={saving}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        {isIncome ? (
                          <ArrowDownwardRounded
                            sx={{ color: "success.main" }}
                          />
                        ) : (
                          <ArrowUpwardRounded
                            sx={{ color: "error.main" }}
                          />
                        )}
                      </InputAdornment>
                    ),
                  },
                }}
              >
                <MenuItem value="expense">
                  Expense
                </MenuItem>

                <MenuItem value="income">
                  Income
                </MenuItem>
              </TextField>

              <Typography
                sx={{
                  fontSize: 12,
                  color: isIncome
                    ? "success.main"
                    : "error.main",
                  mt: 1,
                  fontWeight: 600,
                }}
              >
                {isIncome
                  ? "Money received into your account"
                  : "Money spent from your account"}
              </Typography>
            </Box>

            {/* Amount */}
            <Box
              sx={{
                p: 2.5,
                borderRadius: "18px",
                bgcolor: "action.hover",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  alignItems: "center",
                  mb: 1.5,
                }}
              >
                <PaymentsRounded
                  sx={{
                    fontSize: 19,
                    color: "primary.main",
                  }}
                />

                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  Transaction Amount
                </Typography>
              </Stack>

              <TextField
                label="Amount (CAD)"
                type="number"
                value={form.amount}
                onChange={(event) =>
                  updateField("amount", event.target.value)
                }
                disabled={saving}
                required
                fullWidth
                placeholder="0.00"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Typography
                          sx={{
                            fontSize: 22,
                            fontWeight: 800,
                            color: "text.secondary",
                          }}
                        >
                          $
                        </Typography>
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <Typography
                          color="text.secondary"
                          sx={{ fontSize: 12, fontWeight: 700 }}
                        >
                          CAD
                        </Typography>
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
                    fontSize: 25,
                    fontWeight: 750,
                    letterSpacing: "-0.5px",
                  },
                }}
              />

              <Typography
                color="text.secondary"
                sx={{ fontSize: 11, mt: 1.25 }}
              >
                Enter a positive amount with up to two decimal places.
              </Typography>
            </Box>

            {/* Description */}
            <TextField
              label="Description"
              placeholder="e.g. Walmart, Salary, Rent"
              value={form.description}
              onChange={(event) =>
                handleDescription(event.target.value)
              }
              disabled={saving}
              required
              fullWidth
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <NotesRounded
                        sx={{ color: "text.secondary" }}
                      />
                    </InputAdornment>
                  ),
                },
                htmlInput: {
                  maxLength: 200,
                },
              }}
              helperText="SpendWise can suggest a category from the description."
            />

            {/* Date and category */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
            >
              <TextField
                label="Date"
                type="date"
                value={form.date}
                onChange={(event) =>
                  updateField("date", event.target.value)
                }
                disabled={saving}
                required
                fullWidth
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <CalendarMonthRounded
                          sx={{ color: "text.secondary" }}
                        />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <TextField
                select
                label="Category"
                value={form.category}
                onChange={(event) =>
                  updateField("category", event.target.value)
                }
                disabled={saving}
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <CategoryRounded
                          sx={{ color: "text.secondary" }}
                        />
                      </InputAdornment>
                    ),
                  },
                }}
              >
                {categories.map((category) => (
                  <MenuItem
                    key={category}
                    value={category}
                  >
                    {category}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>
        </DialogContent>

        <Divider />

        {/* Actions */}
        <DialogActions
          sx={{
            px: { xs: 2.5, sm: 3 },
            py: 2.5,
            gap: 1,
            flexDirection: {
              xs: "column-reverse",
              sm: "row",
            },
          }}
        >
          <Button
            onClick={onClose}
            disabled={saving}
            variant="outlined"
            color="inherit"
            sx={{
              width: { xs: "100%", sm: "auto" },
              px: 3,
            }}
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
            sx={{
              width: { xs: "100%", sm: "auto" },
              px: 3,
              minWidth: 160,
              fontWeight: 700,
            }}
          >
            {saving
              ? "Saving..."
              : "Save Transaction"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
