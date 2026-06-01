import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";

import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  CellClickedEvent,
  CellValueChangedEvent,
  ColDef,
  ColumnMovedEvent,
  ColumnResizedEvent,
  ColumnVisibleEvent,
  GridApi,
  GridReadyEvent,
  ModuleRegistry,
  RowSelectionOptions,
} from "ag-grid-community";
import {
  createLead,
  deleteLead,
  getListLeadsQueryKey,
  Lead,
  LeadInput,
  LeadUpdate,
  updateLead,
  useListLeads,
  useListUsers,
} from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Columns3, Download, LayoutGrid, Table2, Trash2, Upload } from "lucide-react";
import { useLocation, useSearch } from "wouter";
import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";

ModuleRegistry.registerModules([AllCommunityModule]);

const STAGES = [
  "New Contact",
  "First Conversation Done",
  "Qualified",
  "Need Discovery Meeting",
  "Solution Fit Identified",
  "Meeting Confirmed",
  "Proposal / Demo Needed",
  "Proposal Sent",
  "Follow-up Required",
  "Negotiation / Decision",
  "Converted",
  "Long-Term Nurture",
  "Not Relevant / Closed",
];

const TEMP_VALUES = ["Hot", "Warm", "Cold"];
const STORAGE_KEY = "aliph-leads-grid-v2";
const TEST_TRACK_PREFIX = "CODEX-TEST-SECTION-1-2";

type ViewMode = "table" | "cards";
type FilterChip = "all" | "hot" | "warm" | "overdue" | "today" | "no-action";
type ImportField =
  | "skip"
  | "fullName"
  | "organization"
  | "role"
  | "stage"
  | "priority"
  | "nextAction"
  | "nextFollowupDate"
  | "estimatedValue"
  | "ownerName";

type GridLead = Lead & {
  tempLabel: "Hot" | "Warm" | "Cold";
  ownerDisplay: string;
  lastTouch: string;
  isAddRow?: boolean;
};

type ImportRow = Record<string, string | number | null | undefined>;

const importFieldLabels: Record<ImportField, string> = {
  skip: "Do not import",
  fullName: "Name",
  organization: "Company",
  role: "Role",
  stage: "Stage",
  priority: "Temp",
  nextAction: "Next Action",
  nextFollowupDate: "Due Date",
  estimatedValue: "Est. Value",
  ownerName: "Owner",
};

function normalizeTemp(priority?: string | null): "Hot" | "Warm" | "Cold" {
  if (priority === "hot") return "Hot";
  if (priority === "warm") return "Warm";
  return "Cold";
}

function tempToPriority(value: string): LeadUpdate["priority"] {
  const normalized = value.toLowerCase();
  if (normalized === "hot") return "hot";
  if (normalized === "warm") return "warm";
  return "low";
}

function priorityToTemperature(priority: LeadUpdate["priority"]): number {
  if (priority === "hot") return 5;
  if (priority === "warm") return 3;
  return 1;
}

function formatDate(value?: string | null): string {
  if (!value) return "";
  return value.includes("T") ? value.split("T")[0] : value;
}

function normalizeDateInput(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  if (value instanceof Date) return value.toISOString().split("T")[0];
  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return undefined;
    return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
  }
  const text = String(value).trim();
  if (!text) return undefined;
  const direct = /^\d{4}-\d{2}-\d{2}$/.test(text);
  if (direct) return text;
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().split("T")[0];
  return text;
}

function dueDateClass(value?: string | null): string {
  if (!value) return "";
  const today = new Date().toISOString().split("T")[0];
  const date = formatDate(value);
  if (date < today) return "grid-date-overdue";
  if (date === today) return "grid-date-today";
  return "";
}

function money(value?: number | null): string {
  if (!value) return "";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

function parseMoney(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const parsed = Number(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function searchMatch(lead: GridLead, search: string): boolean {
  if (!search.trim()) return true;
  const s = search.toLowerCase();
  return [
    lead.fullName,
    lead.organization,
    lead.role,
    lead.stage,
    lead.nextAction,
    lead.ownerDisplay,
    lead.email,
    lead.phone,
  ].some((value) => String(value ?? "").toLowerCase().includes(s));
}

function chipMatch(lead: GridLead, chip: FilterChip): boolean {
  const today = new Date().toISOString().split("T")[0];
  if (chip === "hot") return lead.tempLabel === "Hot";
  if (chip === "warm") return lead.tempLabel === "Warm";
  if (chip === "overdue") return Boolean(lead.nextFollowupDate && formatDate(lead.nextFollowupDate) < today);
  if (chip === "today") return formatDate(lead.nextFollowupDate) === today;
  if (chip === "no-action") return !lead.nextAction && !lead.nextFollowupDate;
  return true;
}

function makeLeadInput(data: Partial<LeadInput>, fallbackOwnerId: number): LeadInput {
  const priority = data.priority ?? "low";
  return {
    fullName: data.fullName?.trim() || `${TEST_TRACK_PREFIX} Untitled Lead`,
    organization: data.organization?.trim() || `${TEST_TRACK_PREFIX} Company`,
    role: data.role?.trim() || "Unknown",
    leadType: data.leadType || "Enterprise Prospect",
    stage: data.stage || "New Contact",
    priority,
    temperature: data.temperature ?? priorityToTemperature(priority),
    relationshipValue: data.relationshipValue || "Can become client",
    ownerId: data.ownerId || fallbackOwnerId,
    ...(data.nextAction ? { nextAction: data.nextAction } : {}),
    ...(data.nextFollowupDate ? { nextFollowupDate: data.nextFollowupDate } : {}),
    ...(data.estimatedValue ? { estimatedValue: data.estimatedValue } : {}),
    source: data.source || TEST_TRACK_PREFIX,
  };
}

function inferField(header: string): ImportField {
  const h = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (["name", "fullname", "leadname", "contact"].includes(h)) return "fullName";
  if (["company", "organization", "organisation", "account"].includes(h)) return "organization";
  if (["role", "title", "position"].includes(h)) return "role";
  if (h.includes("stage")) return "stage";
  if (["temp", "temperature", "priority", "rating"].includes(h)) return "priority";
  if (h.includes("nextaction") || h.includes("action")) return "nextAction";
  if (h.includes("duedate") || h.includes("followup") || h.includes("nextdate")) return "nextFollowupDate";
  if (h.includes("value") || h.includes("amount")) return "estimatedValue";
  if (h.includes("owner") || h.includes("assigned")) return "ownerName";
  return "skip";
}

function persisted<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY}:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function savePersisted<T>(key: string, value: T): void {
  window.localStorage.setItem(`${STORAGE_KEY}:${key}`, JSON.stringify(value));
}

export default function Leads() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const urlSearch = useSearch();
  const urlParams = new URLSearchParams(urlSearch);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const gridRef = useRef<AgGridReact<GridLead>>(null);
  const [gridApi, setGridApi] = useState<GridApi<GridLead> | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>(() => persisted("viewMode", "table"));
  const [search, setSearch] = useState(() => persisted("search", ""));
  const [chip, setChip] = useState<FilterChip>(() => {
    if (urlParams.get("priority") === "hot") return "hot";
    return persisted("chip", "all");
  });
  const [stageFilter, setStageFilter] = useState(urlParams.get("stage") ? decodeURIComponent(urlParams.get("stage")!) : "all");
  const [selectedRows, setSelectedRows] = useState<GridLead[]>([]);
  const [visibleRows, setVisibleRows] = useState<GridLead[]>([]);
  const [addRow, setAddRow] = useState<Partial<GridLead>>({ isAddRow: true });
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, ImportField>>({});
  const [pasteText, setPasteText] = useState("");

  const { data: leads, isLoading } = useListLeads();
  const { data: users = [] } = useListUsers();
  const fallbackOwnerId = user?.id || users[0]?.id || 0;

  const ownerByName = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => map.set(u.name.toLowerCase(), u.id));
    return map;
  }, [users]);

  const rows = useMemo<GridLead[]>(() => {
    return (leads ?? []).map((lead) => ({
      ...lead,
      tempLabel: normalizeTemp(lead.priority),
      ownerDisplay: lead.ownerName || users.find((u) => u.id === lead.ownerId)?.name || "Unknown",
      lastTouch: formatDate(lead.updatedAt),
      nextFollowupDate: formatDate(lead.nextFollowupDate),
    }));
  }, [leads, users]);

  const filteredRows = useMemo(() => {
    return rows.filter((lead) => {
      if (stageFilter !== "all" && lead.stage !== stageFilter) return false;
      return chipMatch(lead, chip) && searchMatch(lead, search);
    });
  }, [rows, chip, search, stageFilter]);

  useEffect(() => savePersisted("viewMode", viewMode), [viewMode]);
  useEffect(() => savePersisted("search", search), [search]);
  useEffect(() => savePersisted("chip", chip), [chip]);

  const refreshLeads = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
  }, [queryClient]);

  const saveColumnState = useCallback(() => {
    if (!gridApi) return;
    savePersisted("columns", gridApi.getColumnState());
  }, [gridApi]);

  const refreshVisibleRows = useCallback(() => {
    if (!gridApi) {
      setVisibleRows(filteredRows);
      return;
    }
    const rendered: GridLead[] = [];
    gridApi.forEachNodeAfterFilterAndSort((node) => {
      if (node.data && !node.rowPinned) rendered.push(node.data);
    });
    setVisibleRows(rendered);
  }, [filteredRows, gridApi]);

  useEffect(() => {
    refreshVisibleRows();
  }, [filteredRows, refreshVisibleRows]);

  const selectedValueSum = selectedRows.reduce((sum, row) => sum + (row.estimatedValue ?? 0), 0);
  const visibleValueSum = visibleRows.reduce((sum, row) => sum + (row.estimatedValue ?? 0), 0);
  const summaryRows = selectedRows.length ? selectedRows : visibleRows;

  const commitLeadUpdate = useCallback(
    async (lead: GridLead, patch: LeadUpdate) => {
      try {
        await updateLead(lead.id, patch);
        refreshLeads();
      } catch {
        toast({ title: "Edit was not saved", description: "The grid has been refreshed from the server.", variant: "destructive" });
        refreshLeads();
      }
    },
    [refreshLeads, toast],
  );

  const handleAddRowCommit = useCallback(
    async (draft: Partial<GridLead>) => {
      if (!draft.fullName || !draft.organization || !fallbackOwnerId) return;
      const priority = tempToPriority(draft.tempLabel || "Cold");
      const payload = makeLeadInput(
        {
          fullName: draft.fullName,
          organization: draft.organization,
          role: draft.role || "Unknown",
          stage: draft.stage || "New Contact",
          priority,
          temperature: priorityToTemperature(priority),
          nextAction: draft.nextAction || undefined,
          nextFollowupDate: normalizeDateInput(draft.nextFollowupDate),
          estimatedValue: parseMoney(draft.estimatedValue),
          ownerId: users.find((u) => u.name === draft.ownerDisplay)?.id || fallbackOwnerId,
        },
        fallbackOwnerId,
      );

      try {
        await createLead(payload);
        setAddRow({ isAddRow: true });
        refreshLeads();
        toast({ title: "Lead added inline", description: `Tracked with source ${TEST_TRACK_PREFIX}.` });
      } catch {
        toast({ title: "Inline lead was not created", variant: "destructive" });
      }
    },
    [fallbackOwnerId, refreshLeads, toast, users],
  );

  const onCellValueChanged = useCallback(
    async (event: CellValueChangedEvent<GridLead>) => {
      const field = event.colDef.field as keyof GridLead | undefined;
      if (!field || event.newValue === event.oldValue || !event.data) return;

      if (event.node.rowPinned === "bottom") {
        const draft = { ...addRow, [field]: event.newValue, isAddRow: true };
        setAddRow(draft);
        await handleAddRowCommit(draft);
        return;
      }

      const lead = event.data;
      if (field === "tempLabel") {
        const priority = tempToPriority(String(event.newValue));
        await commitLeadUpdate(lead, { priority, temperature: priorityToTemperature(priority) });
        return;
      }
      if (field === "ownerDisplay") {
        const ownerId = ownerByName.get(String(event.newValue).toLowerCase());
        if (ownerId) await commitLeadUpdate(lead, { ownerId });
        return;
      }
      if (field === "nextFollowupDate") {
        await commitLeadUpdate(lead, { nextFollowupDate: normalizeDateInput(event.newValue) });
        return;
      }
      if (field === "estimatedValue") {
        await commitLeadUpdate(lead, { estimatedValue: parseMoney(event.newValue) });
        return;
      }
      if (field === "organization") await commitLeadUpdate(lead, { organization: String(event.newValue || "") });
      if (field === "role") await commitLeadUpdate(lead, { role: String(event.newValue || "Unknown") });
      if (field === "stage") await commitLeadUpdate(lead, { stage: String(event.newValue || "New Contact") });
      if (field === "nextAction") await commitLeadUpdate(lead, { nextAction: String(event.newValue || "") });
    },
    [addRow, commitLeadUpdate, handleAddRowCommit, ownerByName],
  );

  const columnDefs = useMemo<ColDef<GridLead>[]>(
    () => [
      {
        field: "fullName",
        headerName: "Name",
        pinned: "left",
        lockPinned: true,
        minWidth: 190,
        editable: (params) => params.node.rowPinned === "bottom",
        cellRenderer: (params: { data?: GridLead; value?: string }) => {
          if (params.data?.isAddRow) return params.value || "+ Add lead";
          return `<span class="grid-name-link">${params.value || ""}</span>`;
        },
        cellClass: "grid-name-cell",
      },
      { field: "organization", headerName: "Company", minWidth: 170, editable: true },
      { field: "role", headerName: "Role", minWidth: 140, editable: true },
      {
        field: "stage",
        headerName: "Stage",
        minWidth: 190,
        editable: true,
        cellEditor: "agSelectCellEditor",
        cellEditorParams: { values: STAGES },
      },
      {
        field: "tempLabel",
        headerName: "Temp",
        minWidth: 100,
        editable: true,
        cellEditor: "agSelectCellEditor",
        cellEditorParams: { values: TEMP_VALUES },
        cellClassRules: {
          "grid-temp-hot": (params) => params.value === "Hot",
          "grid-temp-warm": (params) => params.value === "Warm",
          "grid-temp-cold": (params) => params.value === "Cold",
        },
      },
      { field: "nextAction", headerName: "Next Action", minWidth: 210, editable: true },
      {
        field: "nextFollowupDate",
        headerName: "Due Date",
        minWidth: 125,
        editable: true,
        cellEditor: "agDateStringCellEditor",
        valueFormatter: (params) => formatDate(params.value),
        cellClass: (params) => dueDateClass(params.value),
      },
      {
        field: "estimatedValue",
        headerName: "Est. Value",
        minWidth: 120,
        editable: true,
        type: "numericColumn",
        valueFormatter: (params) => money(params.value),
      },
      {
        field: "ownerDisplay",
        headerName: "Owner",
        minWidth: 140,
        editable: true,
        cellEditor: "agSelectCellEditor",
        cellEditorParams: { values: users.map((u) => u.name) },
      },
      { field: "lastTouch", headerName: "Last Touch", minWidth: 125, editable: false },
    ],
    [users],
  );

  const defaultColDef = useMemo<ColDef<GridLead>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
      movable: true,
      singleClickEdit: true,
      suppressHeaderMenuButton: false,
    }),
    [],
  );

  const rowSelection = useMemo<RowSelectionOptions>(
    () => ({
      mode: "multiRow",
      checkboxes: true,
      headerCheckbox: true,
      enableClickSelection: true,
      enableSelectionWithoutKeys: true,
    }),
    [],
  );

  const onGridReady = useCallback(
    (event: GridReadyEvent<GridLead>) => {
      setGridApi(event.api);
      const columns = persisted<unknown[] | null>("columns", null);
      if (columns) event.api.applyColumnState({ state: columns as any, applyOrder: true });
      refreshVisibleRows();
    },
    [refreshVisibleRows],
  );

  const onCellClicked = useCallback(
    (event: CellClickedEvent<GridLead>) => {
      if (event.colDef.field === "fullName" && event.data && !event.node.rowPinned) {
        setLocation(`/leads/${event.data.id}`);
      }
    },
    [setLocation],
  );

  const applyBulkUpdate = async (patch: LeadUpdate, label: string) => {
    if (!selectedRows.length) return;
    await Promise.all(selectedRows.map((row) => updateLead(row.id, patch)));
    toast({ title: label, description: `${selectedRows.length} lead(s) updated.` });
    gridApi?.deselectAll();
    refreshLeads();
  };

  const bulkDelete = async () => {
    if (!selectedRows.length) return;
    try {
      await Promise.all(selectedRows.map((row) => deleteLead(row.id)));
      toast({ title: "Selected leads deleted", description: `${selectedRows.length} lead(s) removed.` });
      gridApi?.deselectAll();
      refreshLeads();
    } catch {
      toast({ title: "Bulk delete requires admin access", variant: "destructive" });
    }
  };

  const handleExport = () => {
    const rowsToExport = summaryRows.map((l) => ({
      Name: l.fullName,
      Company: l.organization,
      Role: l.role,
      Stage: l.stage,
      Temp: l.tempLabel,
      "Next Action": l.nextAction ?? "",
      "Due Date": formatDate(l.nextFollowupDate),
      "Est. Value": l.estimatedValue ?? "",
      Owner: l.ownerDisplay,
      "Last Touch": l.lastTouch,
      "Test Tracking Source": l.source ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(rowsToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Leads");
    XLSX.writeFile(wb, `aliph-leads-${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const loadImportRows = (rows: ImportRow[]) => {
    const headers = Object.keys(rows[0] ?? {});
    setImportRows(rows);
    setImportHeaders(headers);
    setMapping(Object.fromEntries(headers.map((header) => [header, inferField(header)])));
    setImportOpen(true);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    loadImportRows(XLSX.utils.sheet_to_json<ImportRow>(sheet, { defval: "" }));
    event.target.value = "";
  };

  const handlePastePreview = () => {
    const workbook = XLSX.read(pasteText, { type: "string", FS: "\t" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    loadImportRows(XLSX.utils.sheet_to_json<ImportRow>(sheet, { defval: "" }));
  };

  const runImport = async () => {
    if (!fallbackOwnerId) {
      toast({ title: "No owner available", variant: "destructive" });
      return;
    }
    let created = 0;
    let updated = 0;

    for (const row of importRows) {
      const mapped: Partial<LeadInput> & { ownerName?: string } = {};
      for (const header of importHeaders) {
        const field = mapping[header];
        if (!field || field === "skip") continue;
        const value = row[header];
        if (field === "priority") {
          const priority = tempToPriority(String(value));
          mapped.priority = priority;
          mapped.temperature = priorityToTemperature(priority);
        } else if (field === "nextFollowupDate") {
          mapped.nextFollowupDate = normalizeDateInput(value);
        } else if (field === "estimatedValue") {
          mapped.estimatedValue = parseMoney(value);
        } else if (field === "ownerName") {
          mapped.ownerName = String(value ?? "");
        } else {
          (mapped as Record<string, unknown>)[field] = String(value ?? "").trim();
        }
      }

      if (!mapped.fullName || !mapped.organization) continue;
      const existing = rows.find(
        (lead) =>
          lead.fullName.toLowerCase() === mapped.fullName!.toLowerCase() &&
          lead.organization.toLowerCase() === mapped.organization!.toLowerCase(),
      );
      const ownerId = mapped.ownerName ? ownerByName.get(mapped.ownerName.toLowerCase()) || fallbackOwnerId : fallbackOwnerId;
      if (existing) {
        await updateLead(existing.id, { ...mapped, ownerId, source: TEST_TRACK_PREFIX } as LeadUpdate);
        updated += 1;
      } else {
        await createLead(makeLeadInput({ ...mapped, ownerId }, fallbackOwnerId));
        created += 1;
      }
    }

    setImportOpen(false);
    setPasteText("");
    refreshLeads();
    toast({ title: "Import complete", description: `${created} created, ${updated} updated. Source: ${TEST_TRACK_PREFIX}.` });
  };

  const cardsView = (
    <div className="grid gap-3">
      {filteredRows.map((lead) => (
        <Card key={lead.id} className="border-border bg-card hover:bg-secondary/50 transition-colors">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-3">
            <button className="text-left flex-1 min-w-0" onClick={() => setLocation(`/leads/${lead.id}`)}>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-base leading-tight">{lead.fullName}</span>
                <span className="text-muted-foreground text-sm">@ {lead.organization}</span>
              </div>
              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                <span>{lead.role}</span>
                <span>{lead.stage}</span>
                <span>{lead.nextAction || "No action set"}</span>
              </div>
            </button>
            <Badge className={cn("text-xs", lead.tempLabel === "Hot" && "bg-red-500/20 text-red-300", lead.tempLabel === "Warm" && "bg-amber-500/20 text-amber-300", lead.tempLabel === "Cold" && "bg-slate-500/20 text-slate-300")}>
              {lead.tempLabel}
            </Badge>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="text-sm text-muted-foreground">{filteredRows.length} of {rows.length} leads in this view</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-border overflow-hidden">
            <Button variant={viewMode === "table" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("table")} className="rounded-none">
              <Table2 className="h-4 w-4 mr-1" /> Table
            </Button>
            <Button variant={viewMode === "cards" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("cards")} className="rounded-none">
              <LayoutGrid className="h-4 w-4 mr-1" /> Cards
            </Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm"><Columns3 className="h-4 w-4 mr-1" /> Columns</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {columnDefs.map((col) => (
                <DropdownMenuCheckboxItem
                  key={String(col.field)}
                  checked={gridApi?.getColumn(String(col.field))?.isVisible() ?? true}
                  onCheckedChange={(checked) => {
                    gridApi?.setColumnsVisible([String(col.field)], checked);
                    saveColumnState();
                  }}
                >
                  {col.headerName}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" asChild>
            <label>
              <Upload className="h-4 w-4 mr-1" /> Import
              <input className="hidden" type="file" accept=".xlsx,.xls,.csv" onChange={handleImportFile} />
            </label>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            Paste Rows
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" /> Export
          </Button>
          <Button asChild size="sm"><a href="/leads/new">+ New Lead</a></Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            ["all", "All"],
            ["hot", "Hot"],
            ["warm", "Warm"],
            ["overdue", "Overdue"],
            ["today", "Due Today"],
            ["no-action", "No Action Set"],
          ].map(([value, label]) => (
            <Button
              key={value}
              variant={chip === value ? "secondary" : "outline"}
              size="sm"
              className="h-8"
              onClick={() => setChip(value as FilterChip)}
            >
              {label}
            </Button>
          ))}
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="h-8 w-[190px]"><SelectValue placeholder="All stages" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {STAGES.map((stage) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Input className="h-8 lg:w-72" placeholder="Search grid..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      {selectedRows.length > 0 && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-card px-3 py-2 shadow-lg">
          <span className="text-sm font-medium">{selectedRows.length} selected</span>
          <Select onValueChange={(stage) => applyBulkUpdate({ stage }, "Stage changed")}>
            <SelectTrigger className="h-8 w-44"><SelectValue placeholder="Change stage" /></SelectTrigger>
            <SelectContent>{STAGES.map((stage) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}</SelectContent>
          </Select>
          <Select onValueChange={(ownerName) => applyBulkUpdate({ ownerId: ownerByName.get(ownerName.toLowerCase()) }, "Owner changed")}>
            <SelectTrigger className="h-8 w-40"><SelectValue placeholder="Assign owner" /></SelectTrigger>
            <SelectContent>{users.map((u) => <SelectItem key={u.id} value={u.name}>{u.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select onValueChange={(temp) => {
            const priority = tempToPriority(temp);
            applyBulkUpdate({ priority, temperature: priorityToTemperature(priority) }, "Temp changed");
          }}>
            <SelectTrigger className="h-8 w-36"><SelectValue placeholder="Change temp" /></SelectTrigger>
            <SelectContent>{TEMP_VALUES.map((temp) => <SelectItem key={temp} value={temp}>{temp}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => applyBulkUpdate({ nextFollowupDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0] }, "Due date bumped")}>+1d</Button>
          <Button variant="outline" size="sm" onClick={() => applyBulkUpdate({ nextFollowupDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] }, "Due date bumped")}>+3d</Button>
          <Button variant="destructive" size="sm" onClick={bulkDelete} disabled={user?.role !== "admin"} title={user?.role === "admin" ? "Delete selected leads" : "Admin access required"}>
            <Trash2 className="h-4 w-4 mr-1" /> Delete
          </Button>
        </div>
      )}

      {isLoading ? (
        <Skeleton className="h-[650px] w-full" />
      ) : viewMode === "cards" ? (
        cardsView
      ) : (
        <div className="ag-theme-quartz aliph-grid h-[650px] rounded-md border border-border overflow-hidden">
          <AgGridReact<GridLead>
            ref={gridRef}
            theme="legacy"
            rowData={filteredRows}
            pinnedBottomRowData={[addRow as GridLead]}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            rowSelection={rowSelection}
            getRowId={(params) => params.data.isAddRow ? "add-row" : String(params.data.id)}
            rowHeight={32}
            headerHeight={34}
            animateRows={false}
            undoRedoCellEditing
            undoRedoCellEditingLimit={50}
            cellSelection={{ handle: { mode: "fill", direction: "y" } } as any}
            enterNavigatesVertically
            enterNavigatesVerticallyAfterEdit
            stopEditingWhenCellsLoseFocus
            onGridReady={onGridReady}
            onCellValueChanged={onCellValueChanged}
            onCellClicked={onCellClicked}
            onSelectionChanged={(event) => setSelectedRows(event.api.getSelectedRows().filter((row) => !row.isAddRow))}
            onModelUpdated={refreshVisibleRows}
            onSortChanged={refreshVisibleRows}
            onColumnMoved={(event: ColumnMovedEvent) => { if (event.finished) saveColumnState(); }}
            onColumnResized={(event: ColumnResizedEvent) => { if (event.finished) saveColumnState(); }}
            onColumnVisible={(_event: ColumnVisibleEvent) => saveColumnState()}
          />
        </div>
      )}

      <div className="sticky bottom-0 z-10 flex items-center justify-between rounded-md border border-border bg-background/95 px-3 py-2 text-sm backdrop-blur">
        <span>{summaryRows.length} lead(s) {selectedRows.length ? "selected" : "visible"}</span>
        <span>Sum Est. Value: {money(selectedRows.length ? selectedValueSum : visibleValueSum) || "0"}</span>
      </div>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>Import Leads From Excel</DialogTitle>
          </DialogHeader>
          {!importRows.length ? (
            <div className="space-y-3">
              <Textarea
                rows={8}
                value={pasteText}
                onChange={(event) => setPasteText(event.target.value)}
                placeholder="Paste rows copied from Excel or Google Sheets here..."
              />
              <Button onClick={handlePastePreview} disabled={!pasteText.trim()}>Preview pasted rows</Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {importRows.length} row(s) detected. Match is Name + Company; matching rows update existing leads, new rows are created with source {TEST_TRACK_PREFIX}.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {importHeaders.map((header) => (
                  <div key={header} className="space-y-1">
                    <label className="text-xs text-muted-foreground">{header}</label>
                    <Select value={mapping[header] ?? "skip"} onValueChange={(value) => setMapping((current) => ({ ...current, [header]: value as ImportField }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(importFieldLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <div className="max-h-52 overflow-auto rounded-md border border-border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-card">
                    <tr>{importHeaders.map((header) => <th key={header} className="p-2 text-left font-medium">{header}</th>)}</tr>
                  </thead>
                  <tbody>
                    {importRows.slice(0, 5).map((row, index) => (
                      <tr key={index} className="border-t border-border">
                        {importHeaders.map((header) => <td key={header} className="p-2">{String(row[header] ?? "")}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setImportRows([]); setImportHeaders([]); }}>Back</Button>
                <Button onClick={runImport}>Import / Update Leads</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
