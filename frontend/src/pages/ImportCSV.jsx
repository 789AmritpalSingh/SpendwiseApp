import { useState } from "react";
import Papa from "papaparse";
import { useToast } from "../hooks/useToast";
import { useApi } from "../hooks/useApi";
import { Alert, Box, Button, Card, CardContent, Chip, Divider, LinearProgress, Avatar, Grid, CircularProgress, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, } from "@mui/material";
import { UploadFileRounded, CloudUploadRounded, DescriptionRounded, TuneRounded, FactCheckRounded, CheckCircleRounded, ArrowDownwardRounded, ArrowUpwardRounded, InfoOutlined, } from "@mui/icons-material";
import { categorizeTransaction } from "../utils/categorize";
import { importTransactions } from "../services/transactionService";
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
const aliases = {
    date: [
        "date",
        "transaction date",
        "posting date",
        "posted date",
        "trans date",
        "value date",
    ],
    description: [
        "description",
        "transaction description",
        "details",
        "transaction details",
        "merchant",
        "payee",
        "memo",
        "narrative",
    ],
    amount: ["amount", "transaction amount", "total", "value"],
    debit: [
        "debit",
        "withdrawal",
        "withdrawals",
        "money out",
        "paid out",
        "debits",
    ],
    credit: ["credit", "deposit", "deposits", "money in", "paid in", "credits"],
    type: [
        "type",
        "transaction type",
        "type of transaction",
        "debit credit",
        "dr cr",
    ],
};
function normalizedHeader(value) {
    return String(value ?? "")
        .replace(/^\uFEFF/, "")
        .trim()
        .toLowerCase()
        .replace(/[\_-]+/g, " ")
        .replace(/\s+/g, " ");
}
function guessColumn(headers, field) {
    return (headers.find((header) => aliases[field].includes(normalizedHeader(header))) ?? "");
}
function parseMoney(raw) {
    let value = String(raw ?? "").trim();
    if (!value)
        return null;
    // Examples: -1,234.50, $1,234.50, (1,234.50), 123.45 CR
    const isParenthesized = /^\(.*\)$/.test(value);
    if (isParenthesized)
        value = value.slice(1, -1);
    const suffix = value.match(/\s+(CR|DR)$/i)?.[1]?.toUpperCase();
    value = value.replace(/\s+(CR|DR)$/i, "");
    value = value.replace(/[$£€\s,]/g, "");
    if (!/^[+-]?\d+(?:\.\d{1,2})?$/.test(value)) {
        throw new Error(`Unsupported amount: ${String(raw)}`);
    }
    let number = Number(value);
    if (isParenthesized || suffix === "DR")
        number = -Math.abs(number);
    if (suffix === "CR")
        number = Math.abs(number);
    if (!Number.isFinite(number))
        throw new Error("Invalid amount");
    return number;
}
function formatDate(raw, dateOrder) {
    const text = String(raw ?? "").trim();
    let year, month, day;
    let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (match) {
        [, year, month, day] = match;
    }
    else {
        match = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
        if (!match)
            throw new Error(`Unsupported date: ${text || "(blank)"}`);
        year = match[3];
        [month, day] =
            dateOrder === "MDY" ? [match[1], match[2]] : [match[2], match[1]];
    }
    const y = Number(year), m = Number(month), d = Number(day);
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y ||
        date.getUTCMonth() + 1 !== m ||
        date.getUTCDate() !== d) {
        throw new Error(`Invalid date: ${text}`);
    }
    return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function determineType(typeText, signedAmount, positiveMeans) {
    const type = String(typeText ?? "")
        .trim()
        .toLowerCase();
    if (["income", "credit", "cr", "deposit", "money in", "in"].includes(type))
        return "income";
    if ([
        "expense",
        "debit",
        "dr",
        "withdrawal",
        "purchase",
        "money out",
        "out",
    ].includes(type))
        return "expense";
    if (signedAmount < 0)
        return "expense";
    return positiveMeans;
}
function normalizeTransaction(row, mapping, amountMode, dateOrder, positiveMeans) {
    const date = formatDate(row[mapping.date], dateOrder);
    const description = String(row[mapping.description] ?? "").trim();
    if (!description || description.length > 200)
        throw new Error("Description must be 1–200 characters");
    let amount;
    let type;
    if (amountMode === "separate") {
        const debit = mapping.debit ? parseMoney(row[mapping.debit]) : null;
        const credit = mapping.credit ? parseMoney(row[mapping.credit]) : null;
        const hasDebit = debit !== null && debit !== 0;
        const hasCredit = credit !== null && credit !== 0;
        if (hasDebit === hasCredit)
            throw new Error("Exactly one of Debit or Credit must contain an amount");
        type = hasDebit ? "expense" : "income";
        amount = Math.abs(hasDebit ? debit : credit);
    }
    else {
        const signedAmount = parseMoney(row[mapping.amount]);
        if (signedAmount === null || signedAmount === 0)
            throw new Error("Amount is missing or zero");
        type = determineType(mapping.type ? row[mapping.type] : "", signedAmount, positiveMeans);
        amount = Math.abs(signedAmount);
    }
    // FastAPI validates a strictly positive integer number of cents (max $10,000,000).
    const cents = Math.round(amount * 100);
    if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 1000000000) {
        throw new Error("Amount is outside the supported range");
    }
    return {
        date,
        description,
        amount: cents / 100,
        type,
        category: categorizeTransaction(description, type),
    };
}
// Each active role must use a different bank CSV column.
// Disable columns already assigned elsewhere instead of waiting for an error.
function ColumnPicker({ label, value, onChange, headers, usedBy = {}, optional = false, }) {
    return (<TextField select label={label} size="small" value={value} onChange={(event) => onChange(event.target.value)} fullWidth>
      {optional && <MenuItem value="">Not used</MenuItem>}
      {headers.map((header) => (<MenuItem key={header} value={header} disabled={Boolean(usedBy[header]) && header !== value}>
          {header}
          {usedBy[header] && header !== value
                ? ` (used for ${usedBy[header]})`
                : ""}
        </MenuItem>))}
    </TextField>);
}
const mappingLabels = {
    date: "Date",
    description: "Description",
    amount: "Amount",
    type: "Type",
    debit: "Debit",
    credit: "Credit",
};
function activeMappingFields(amountMode) {
    return amountMode === "single"
        ? ["date", "description", "amount", "type"]
        : ["date", "description", "debit", "credit"];
}
const money = (value) => new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
}).format(value);
export default function ImportCSV() {
    const apiRequest = useApi();
    const showToast = useToast();
    const [fileName, setFileName] = useState("");
    const [headers, setHeaders] = useState([]);
    const [rows, setRows] = useState([]);
    const [mapping, setMapping] = useState({
        date: "",
        description: "",
        amount: "",
        debit: "",
        credit: "",
        type: "",
    });
    const [amountMode, setAmountMode] = useState("single");
    const [dateOrder, setDateOrder] = useState("MDY");
    const [positiveMeans, setPositiveMeans] = useState("income");
    const [categoryEdits, setCategoryEdits] = useState({});
    // Overrides keyed by original CSV row, not by valid-preview position.
    const [typeEdits, setTypeEdits] = useState({});
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    const [importing, setImporting] = useState(false);
    function resetPreview() {
        setRows([]);
        setHeaders([]);
        setCategoryEdits({});
        setTypeEdits({});
        setError("");
        setResult(null);
    }
    function handleSelectedFile(file) {
        if (!file || importing)
            return;
        if (!file.name.toLowerCase().endsWith(".csv")) {
            resetPreview();
            setFileName(file.name);
            setError("Please select a CSV file.");
            return;
        }
        resetPreview();
        setFileName(file.name);
        if (file.size > 2 * 1024 * 1024) {
            setError("File must be smaller than 2 MB.");
            return;
        }
        Papa.parse(file, {
            header: true,
            skipEmptyLines: "greedy",
            transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
            complete: (results) => {
                if (results.errors.length) {
                    setError(`CSV parsing error: ${results.errors[0].message}`);
                    return;
                }
                const parsedHeaders = results.meta.fields ?? [];
                if (!parsedHeaders.length || !results.data.length) {
                    setError("CSV is empty or has no headers.");
                    return;
                }
                if (results.data.length > 500) {
                    setError("Maximum 500 transactions per CSV. Split larger exports into smaller files.");
                    return;
                }
                const detected = {
                    date: guessColumn(parsedHeaders, "date"),
                    description: guessColumn(parsedHeaders, "description"),
                    amount: guessColumn(parsedHeaders, "amount"),
                    debit: guessColumn(parsedHeaders, "debit"),
                    credit: guessColumn(parsedHeaders, "credit"),
                    type: guessColumn(parsedHeaders, "type"),
                };
                setMapping(detected);
                setAmountMode(detected.debit && detected.credit ? "separate" : "single");
                setDateOrder("MDY");
                setPositiveMeans("income");
                setHeaders(parsedHeaders);
                setRows(results.data);
            },
            error: (parseError) => setError(parseError.message),
        });
    }
    function handleFile(event) {
        const file = event.target.files?.[0];
        event.target.value = "";
        handleSelectedFile(file);
    }
    function handleDrop(event) {
        event.preventDefault();
        if (!importing)
            handleSelectedFile(event.dataTransfer.files?.[0]);
    }
    const activeFields = activeMappingFields(amountMode);
    const usedColumns = {};
    for (const field of activeFields) {
        if (mapping[field] && !usedColumns[mapping[field]]) {
            usedColumns[mapping[field]] = mappingLabels[field];
        }
    }
    const preview = (() => {
        if (!rows.length)
            return { transactions: [], errors: [] };
        // Validate mapping before interpreting any financial data.
        const fields = activeMappingFields(amountMode);
        const assigned = new Map();
        for (const field of fields) {
            const column = mapping[field];
            if (!column)
                continue;
            if (assigned.has(column)) {
                return {
                    transactions: [],
                    errors: [
                        `Column "${column}" cannot be used for both ${mappingLabels[assigned.get(column)]} and ${mappingLabels[field]}. Choose different columns.`,
                    ],
                };
            }
            assigned.set(column, field);
        }
        if (!mapping.date || !mapping.description) {
            return {
                transactions: [],
                errors: ["Select a Date column and a Description column to continue."],
            };
        }
        if (amountMode === "single" && !mapping.amount) {
            return {
                transactions: [],
                errors: [
                    "Select the Amount column. If your file has separate Debit and Credit columns, change Amount layout.",
                ],
            };
        }
        if (amountMode === "separate" && (!mapping.debit || !mapping.credit)) {
            const looksLikeSingleAmount = headers.some((header) => aliases.amount.includes(normalizedHeader(header)));
            return {
                transactions: [],
                errors: [
                    looksLikeSingleAmount
                        ? 'This CSV appears to have one Amount column, not separate Debit and Credit columns. Select "One Amount column" under Amount layout.'
                        : 'Separate Debit / Credit layout requires two distinct columns. Select both Debit and Credit, or switch to "One Amount column".',
                ],
            };
        }
        const transactions = [];
        const errors = [];
        const sourceTypes = [];
        const sourceRowIndexes = [];
        rows.forEach((row, index) => {
            try {
                const transaction = normalizeTransaction(row, mapping, amountMode, dateOrder, positiveMeans);
                // A user correction takes precedence over automatic classification.
                const type = typeEdits[index] ?? transaction.type;
                const suggestedCategory = categorizeTransaction(transaction.description, type);
                transactions.push({
                    ...transaction,
                    type,
                    category: categoryEdits[index] ?? suggestedCategory,
                });
                sourceRowIndexes.push(index);
                sourceTypes.push(amountMode === "single" && mapping.type
                    ? String(row[mapping.type] ?? "").trim()
                    : "");
            }
            catch (parseError) {
                errors.push(`CSV row ${index + 2}: ${parseError.message}`);
            }
        });
        return { transactions, errors, sourceTypes, sourceRowIndexes };
    })();
    // Fail closed: never silently import only a subset of a statement.
    const readyToImport = rows.length > 0 &&
        preview.errors.length === 0 &&
        preview.transactions.length === rows.length &&
        !importing;
    async function handleImport() {
        if (!readyToImport)
            return;
        setImporting(true);
        setError("");
        try {
            // Retain one CSV per batch for the existing duplicate-import protection.
            const response = await importTransactions(apiRequest, preview.transactions);
            setResult(response);
            showToast(`${response.inserted} transactions imported, ${response.skipped} skipped.`);
            setRows([]);
            setCategoryEdits({});
            setTypeEdits({});
        }
        catch (importError) {
            setError(importError.message);
            showToast("CSV import failed.", "error");
        }
        finally {
            setImporting(false);
        }
    }
    const updateMapping = (field, value) => {
        setMapping((previous) => {
            // A safety check as well as the disabled options in ColumnPicker.
            const conflicts = activeMappingFields(amountMode).some((other) => other !== field && value && previous[other] === value);
            return conflicts ? previous : { ...previous, [field]: value };
        });
        setCategoryEdits({});
        setTypeEdits({});
    };
    const previewIncome = preview.transactions
        .filter((transaction) => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);
    const previewExpenses = preview.transactions
        .filter((transaction) => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);
    const steps = [
        { label: "Upload", icon: CloudUploadRounded },
        { label: "Map columns", icon: TuneRounded },
        { label: "Review & import", icon: FactCheckRounded },
    ];
    const currentStep = rows.length > 0 ? 2 : result ? 3 : 1;
    return (<Box>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{
            mb: 3.5,
            justifyContent: "space-between",
            alignItems: { xs: "stretch", sm: "center" },
        }}>
        <Box>
          <Typography variant="h4" sx={{
            fontSize: { xs: 25, md: 32 },
            fontWeight: 800,
            letterSpacing: "-1px",
        }}>
            Import Transactions
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75, fontSize: 14 }}>
            Bring your bank statement into SpendWise in three simple steps.
          </Typography>
        </Box>
        <Chip icon={<DescriptionRounded />} label="CSV import" color="primary" variant="outlined" sx={{
            alignSelf: { xs: "flex-start", sm: "center" },
            borderRadius: "10px",
        }}/>
      </Stack>
      <Card sx={{ mb: 3, borderRadius: "20px" }}>
        <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
          <Grid container spacing={2}>
            {steps.map((step, index) => {
            const StepIcon = step.icon;
            const done = result ? true : index + 1 < currentStep;
            const active = !result && index + 1 === currentStep;
            return (<Grid key={step.label} size={{ xs: 12, sm: 4 }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <Avatar variant="rounded" sx={{
                    width: 42,
                    height: 42,
                    borderRadius: "12px",
                    bgcolor: done
                        ? "success.main"
                        : active
                            ? "primary.main"
                            : "action.hover",
                    color: done || active
                        ? "primary.contrastText"
                        : "text.secondary",
                }}>
                      {done ? (<CheckCircleRounded fontSize="small"/>) : (<StepIcon fontSize="small"/>)}
                    </Avatar>
                    <Box>
                      <Typography fontSize={12} color="text.secondary">
                        Step {index + 1}
                      </Typography>
                      <Typography fontWeight={700} fontSize={14}>
                        {step.label}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>);
        })}
          </Grid>
        </CardContent>
      </Card>
      <Card sx={{ mb: 3, borderRadius: "20px" }}>
        <CardContent sx={{ p: { xs: 2, md: 3 }, "&:last-child": { pb: 3 } }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2.5 }}>
            <Avatar variant="rounded" sx={{
            bgcolor: "rgba(130,168,255,0.13)",
            color: "primary.main",
            borderRadius: "13px",
            width: 44,
            height: 44,
        }}>
              <UploadFileRounded />
            </Avatar>
            <Box>
              <Typography fontWeight={750} fontSize={17}>
                Upload your bank CSV
              </Typography>
              <Typography color="text.secondary" fontSize={12}>
                One statement at a time. You can review every row before
                importing.
              </Typography>
            </Box>
          </Stack>
          <Box onDragOver={(event) => event.preventDefault()} onDrop={handleDrop} sx={{
            border: "2px dashed",
            borderColor: "divider",
            borderRadius: "18px",
            bgcolor: "action.hover",
            px: 2.5,
            py: { xs: 4, md: 5 },
            textAlign: "center",
            transition: "border-color 150ms ease",
            "&:hover": { borderColor: "primary.main" },
        }}>
            <CloudUploadRounded sx={{ fontSize: 46, color: "primary.main", mb: 1 }}/>
            <Typography fontWeight={750} fontSize={17}>
              Drag and drop your CSV here
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.75, mb: 2.5, fontSize: 13 }}>
              Or browse your computer to select a bank statement.
            </Typography>
            <Button variant="contained" component="label" disabled={importing} startIcon={<UploadFileRounded />} sx={{ borderRadius: "12px", fontWeight: 700, px: 3 }}>
              Choose CSV
              <input hidden type="file" accept=".csv,text/csv" onChange={handleFile}/>
            </Button>
            <Typography color="text.secondary" fontSize={12} sx={{ mt: 2 }}>
              CSV only • Maximum 2 MB • Up to 500 transactions
            </Typography>
          </Box>
          {fileName && (<Box sx={{
                mt: 2,
                p: 2,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: "14px",
                display: "flex",
                alignItems: "center",
                gap: 1.5,
            }}>
              <DescriptionRounded color="primary"/>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontSize={13} fontWeight={700} sx={{ overflowWrap: "anywhere" }}>
                  {fileName}
                </Typography>
                <Typography fontSize={12} color="text.secondary">
                  {rows.length > 0
                ? `${rows.length} rows detected`
                : "Selected file"}
                </Typography>
              </Box>
            </Box>)}
        </CardContent>
      </Card>
      {error && (<Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
          {error}
        </Alert>)}
      {result && (<Alert severity="success" icon={<CheckCircleRounded />} sx={{ mb: 3, borderRadius: 3 }}>
          <Typography fontWeight={750}>Import complete!</Typography>
          {result.inserted} inserted, {result.skipped} skipped as duplicates.
        </Alert>)}
      {rows.length > 0 && (<>
          <Card sx={{ mb: 3, borderRadius: "20px" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 }, "&:last-child": { pb: 3 } }}>
              <Stack direction="row" spacing={1.5} sx={{ mb: 2.5, alignItems: "center" }}>
                <Avatar variant="rounded" sx={{
                bgcolor: "rgba(167,139,250,0.14)",
                color: "secondary.main",
                borderRadius: "13px",
                width: 44,
                height: 44,
            }}>
                  <TuneRounded />
                </Avatar>
                <Box>
                  <Typography fontWeight={750} fontSize={17}>
                    Match bank CSV columns
                  </Typography>
                  <Typography color="text.secondary" fontSize={12}>
                    Confirm how your bank records dates, amounts, and
                    transaction types.
                  </Typography>
                </Box>
              </Stack>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <ColumnPicker label="Date column" value={mapping.date} headers={headers} usedBy={usedColumns} onChange={(value) => updateMapping("date", value)} optional/>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <ColumnPicker label="Description column" value={mapping.description} headers={headers} usedBy={usedColumns} onChange={(value) => updateMapping("description", value)} optional/>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField select label="Amount layout" size="small" fullWidth value={amountMode} onChange={(event) => {
                setAmountMode(event.target.value);
                setCategoryEdits({});
                setTypeEdits({});
            }}>
                    <MenuItem value="single">One Amount column</MenuItem>
                    <MenuItem value="separate">
                      Separate Debit / Credit columns
                    </MenuItem>
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField select label="Date format (only for non-YYYY-MM-DD dates)" size="small" fullWidth value={dateOrder} onChange={(event) => {
                setDateOrder(event.target.value);
                setCategoryEdits({});
                setTypeEdits({});
            }}>
                    <MenuItem value="MDY">Month / Day / Year</MenuItem>
                    <MenuItem value="DMY">Day / Month / Year</MenuItem>
                  </TextField>
                </Grid>
                {amountMode === "single" ? (<>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <ColumnPicker label="Amount column" value={mapping.amount} headers={headers} usedBy={usedColumns} onChange={(value) => updateMapping("amount", value)} optional/>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <ColumnPicker label="Type column (optional)" value={mapping.type} headers={headers} usedBy={usedColumns} onChange={(value) => updateMapping("type", value)} optional/>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField select fullWidth size="small" label="Positive amounts without a recognized type mean" value={positiveMeans} onChange={(event) => {
                    setPositiveMeans(event.target.value);
                    setCategoryEdits({});
                    setTypeEdits({});
                }}>
                        <MenuItem value="expense">
                          Expense (card purchases)
                        </MenuItem>
                        <MenuItem value="income">Income (deposits)</MenuItem>
                      </TextField>
                    </Grid>
                  </>) : (<>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <ColumnPicker label="Debit column" value={mapping.debit} headers={headers} usedBy={usedColumns} onChange={(value) => updateMapping("debit", value)} optional/>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <ColumnPicker label="Credit column" value={mapping.credit} headers={headers} usedBy={usedColumns} onChange={(value) => updateMapping("credit", value)} optional/>
                    </Grid>
                  </>)}
              </Grid>
              <Alert severity="info" icon={<InfoOutlined />} sx={{ mt: 2.5, borderRadius: "12px" }}>
                {amountMode === "single"
                ? "For signed chequing transactions, negative amounts are expenses and positive amounts use the selected fallback when no recognized type is available."
                : "Select separate Debit and Credit columns only when your CSV contains both."}{" "}
                Check refunds, transfers, and credit-card payments carefully
                before importing. ISO dates (YYYY-MM-DD) are detected
                automatically.
              </Alert>
            </CardContent>
          </Card>
          {preview.errors.length > 0 && (<Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
              <Typography fontWeight={700}>
                Import blocked: {preview.errors.length} problem(s)
              </Typography>
              Fix the mapping or file first. No partial imports are allowed.
              <Box component="ul" sx={{ mb: 0, pl: 3 }}>
                {preview.errors.slice(0, 5).map((message, index) => (<li key={index}>{message}</li>))}
              </Box>
              {preview.errors.length > 5 && (<Typography variant="body2">More errors not shown.</Typography>)}
            </Alert>)}
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            {[
                {
                    label: "Valid rows",
                    value: `${preview.transactions.length} / ${rows.length}`,
                    icon: FactCheckRounded,
                    color: "#82A8FF",
                },
                {
                    label: "Income in preview",
                    value: money(previewIncome),
                    icon: ArrowDownwardRounded,
                    color: "#34D399",
                },
                {
                    label: "Expenses in preview",
                    value: money(previewExpenses),
                    icon: ArrowUpwardRounded,
                    color: "#FB7185",
                },
            ].map((item) => {
                const Icon = item.icon;
                return (<Grid key={item.label} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Card sx={{ height: "100%", borderRadius: "18px" }}>
                    <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                      <Stack direction="row" sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 1,
                    }}>
                        <Typography color="text.secondary" fontSize={12}>
                          {item.label}
                        </Typography>
                        <Icon sx={{ color: item.color }} fontSize="small"/>
                      </Stack>
                      <Typography sx={{ fontSize: 24, fontWeight: 800, mt: 1.5 }}>
                        {item.value}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>);
            })}
          </Grid>
          <Card sx={{ borderRadius: "20px", overflow: "hidden" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 }, "&:last-child": { pb: 3 } }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{
                mb: 2.5,
                justifyContent: "space-between",
                alignItems: { xs: "stretch", sm: "center" },
            }}>
                <Box>
                  <Typography fontWeight={750} fontSize={17}>
                    Transaction preview
                  </Typography>
                  <Typography color="text.secondary" fontSize={12}>
                    Preview ({preview.transactions.length} of {rows.length}{" "}
                    rows) • Review categories and debit/credit directions
                  </Typography>
                </Box>
                <Button variant="contained" disabled={!readyToImport} onClick={handleImport} startIcon={importing ? (<CircularProgress size={16} color="inherit"/>) : (<CheckCircleRounded />)} sx={{ borderRadius: "12px", fontWeight: 700, px: 3 }}>
                  {importing ? "Importing..." : "Import All"}
                </Button>
              </Stack>
              <Divider sx={{ mb: 2 }}/>
              {preview.errors.length === 0 && (<LinearProgress variant="determinate" value={rows.length > 0
                    ? (preview.transactions.length / rows.length) * 100
                    : 0} color="success" sx={{ height: 5, borderRadius: 3, mb: 2 }}/>)}
              <TableContainer sx={{ maxHeight: 480, overflowX: "auto" }}>
                <Table size="small" stickyHeader sx={{ minWidth: 730 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Description</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell align="right">Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {preview.transactions.map((transaction, index) => (<TableRow key={index} hover sx={{ "& td": { py: 1.5 } }}>
                        <TableCell sx={{ whiteSpace: "nowrap", color: "text.secondary" }}>
                          {dateOrder === "MDY"
                    ? `${transaction.date.slice(5, 7)}/${transaction.date.slice(8, 10)}/${transaction.date.slice(0, 4)}`
                    : `${transaction.date.slice(8, 10)}/${transaction.date.slice(5, 7)}/${transaction.date.slice(0, 4)}`}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1.2} sx={{ alignItems: "center" }}>
                            <Avatar variant="rounded" sx={{
                    width: 32,
                    height: 32,
                    borderRadius: "10px",
                    bgcolor: transaction.type === "income"
                        ? "rgba(52,211,153,0.12)"
                        : "rgba(251,113,133,0.12)",
                    color: transaction.type === "income"
                        ? "#34D399"
                        : "#FB7185",
                }}>
                              {transaction.type === "income" ? (<ArrowDownwardRounded fontSize="small"/>) : (<ArrowUpwardRounded fontSize="small"/>)}
                            </Avatar>
                            <Typography fontSize={13} fontWeight={600}>
                              {transaction.description}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.75} sx={{ alignItems: "flex-start" }}>
                                                          <TextField select size="small" label="Type" value={transaction.type} disabled={importing} onChange={(event) => {
                    const originalIndex = preview.sourceRowIndexes[index];
                    const nextType = event.target.value;
                    setTypeEdits((previous) => ({
                        ...previous,
                        [originalIndex]: nextType,
                    }));
                    // An automatic category may change with type;
                    // preserve a category the user explicitly selected.
                }} slotProps={{
                    select: {
                        inputProps: {
                            "aria-label": `Type for ${transaction.description}, row ${preview.sourceRowIndexes[index] + 2}`,
                        },
                    },
                }} sx={{ minWidth: 125 }}>
                                <MenuItem value="expense">Expense</MenuItem>
                                <MenuItem value="income">Income</MenuItem>
                              </TextField>
                              {preview.sourceTypes?.[index] && (<Typography color="text.secondary" sx={{ fontSize: 11 }}>
                                Bank: {preview.sourceTypes[index]}
                              </Typography>)}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <TextField select size="small" value={transaction.category} aria-label={`Category for ${transaction.description}`} onChange={(event) => setCategoryEdits((old) => ({
                    ...old,
                    [preview.sourceRowIndexes[index]]: event.target.value,
                }))} sx={{ minWidth: 145 }}>
                            {categories.map((category) => (<MenuItem key={category} value={category}>
                                {category}
                              </MenuItem>))}
                          </TextField>
                        </TableCell>
                        <TableCell align="right" sx={{
                    whiteSpace: "nowrap",
                    fontWeight: 700,
                    color: transaction.type === "income"
                        ? "success.main"
                        : "error.main",
                }}>
                          {transaction.type === "income" ? "+" : "-"}
                          {money(transaction.amount)}
                        </TableCell>
                      </TableRow>))}
                    {preview.transactions.length === 0 && (<TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                          No valid rows to preview
                        </TableCell>
                      </TableRow>)}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </>)}
    </Box>);
}
