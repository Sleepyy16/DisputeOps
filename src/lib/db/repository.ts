import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createInitialSeedState } from "@/lib/seed-data";
import type {
  AgentTrace,
  AuditLog,
  Buyer,
  DashboardMetrics,
  Dispute,
  DisputeDetail,
  DisputeOpsStore,
  DisputeWithRelations,
  Order,
  StorePolicy,
} from "@/lib/types";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY,
);
const STORE_FILENAME = "disputeops-store.json";
const FALLBACK_DATA_DIR = path.join(os.tmpdir(), "disputeops-data");
const PRIMARY_DATA_DIR = IS_SERVERLESS
  ? FALLBACK_DATA_DIR
  : path.resolve(process.cwd(), ".data");

let activeDataDir = PRIMARY_DATA_DIR;
let memoryStore: DisputeOpsStore | null = null;

export function normalizeDisputeId(id: string): string {
  return id.trim().toUpperCase();
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return false;
  if (url.includes("your-project-id") || key.includes("your-supabase")) {
    return false;
  }
  return url.startsWith("http://") || url.startsWith("https://");
}

function createSupabaseServerClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ).trim();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function readLocalStore(): DisputeOpsStore {
  if (memoryStore) {
    return structuredClone(memoryStore);
  }
  const candidateDirs =
    activeDataDir !== FALLBACK_DATA_DIR
      ? [activeDataDir, FALLBACK_DATA_DIR]
      : [activeDataDir];

  for (const dir of candidateDirs) {
    try {
      const storePath = path.join(dir, STORE_FILENAME);
      if (fs.existsSync(storePath)) {
        const raw = fs.readFileSync(storePath, "utf-8");
        const parsed = JSON.parse(raw) as DisputeOpsStore;
        activeDataDir = dir;
        memoryStore = parsed;
        return structuredClone(parsed);
      }
    } catch {
      // Fall back to next directory or fresh seed if unreadable/corrupted
    }
  }
  const initial = createInitialSeedState();
  writeLocalStore(initial);
  return structuredClone(initial);
}

function writeLocalStore(store: DisputeOpsStore): void {
  memoryStore = structuredClone(store);
  const serialized = JSON.stringify(store, null, 2);
  try {
    fs.mkdirSync(activeDataDir, { recursive: true });
    fs.writeFileSync(
      path.join(activeDataDir, STORE_FILENAME),
      serialized,
      "utf-8",
    );
    return;
  } catch {
    // Primary directory may be read-only (e.g. serverless runtime); retry in os.tmpdir()
  }

  if (activeDataDir !== FALLBACK_DATA_DIR) {
    try {
      activeDataDir = FALLBACK_DATA_DIR;
      fs.mkdirSync(activeDataDir, { recursive: true });
      fs.writeFileSync(
        path.join(activeDataDir, STORE_FILENAME),
        serialized,
        "utf-8",
      );
    } catch {
      // Keep memoryStore if even tmpdir is unavailable
    }
  }
}

export function computeDashboardMetrics(store: DisputeOpsStore): DashboardMetrics {
  const savedFromDisputes = store.disputes.reduce(
    (sum, d) => sum + (d.savedAmount || 0),
    0,
  );
  const disputeIdsInQueue = new Set(store.disputes.map((d) => d.id));
  const historicalSaved = store.auditLogs
    .filter((a) => !disputeIdsInQueue.has(a.disputeId))
    .reduce((sum, a) => sum + (a.savedMarginAmount || 0), 0);

  const durations = store.disputes
    .map((d) => d.investigationDurationMs)
    .filter((ms): ms is number => typeof ms === "number" && ms > 0);
  const avgInvestigationMs =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

  const awaitingHitlCount = store.disputes.filter(
    (d) => d.status === "AWAITING_APPROVAL",
  ).length;
  const resolvedCount = store.disputes.filter(
    (d) => d.status === "RESOLVED",
  ).length;

  return {
    savedAmountTotal: savedFromDisputes + historicalSaved,
    avgInvestigationMs,
    awaitingHitlCount,
    totalDisputes: store.disputes.length,
    resolvedCount,
  };
}

export interface DisputeRepository {
  readonly mode: "supabase" | "local";
  listDisputes(): Promise<{
    disputes: DisputeWithRelations[];
    metrics: DashboardMetrics;
  }>;
  getDisputeDetail(id: string): Promise<DisputeDetail | null>;
  createSimulatedDispute(input: {
    buyerName: string;
    buyerClaims90d: number;
    buyerOrders90d: number;
    productName: string;
    sku: string;
    orderAmount: number;
    courierName: string;
    trackingNumber: string;
    hoursSinceDelivery: number;
    complaintText: string;
    preferredResolution: "FULL_REFUND" | "RESHIP";
    evidencePhotoUrl: string;
    evidencePhotoHash: string;
    skuMatch: boolean;
    damageClearlyVisible: boolean;
    damageSeverity: "CLEAR" | "AMBIGUOUS" | "NONE";
    isDuplicateHash: boolean;
    detectedObject?: string;
  }): Promise<DisputeDetail>;
  updateDispute(
    id: string,
    patch: Partial<Dispute>,
  ): Promise<Dispute | null>;
  replaceInvestigationTraces(
    disputeId: string,
    traces: AgentTrace[],
  ): Promise<void>;
  appendTraces(traces: AgentTrace[]): Promise<void>;
  getAllDisputes(): Promise<Dispute[]>;
  getPolicy(): Promise<StorePolicy>;
  updatePolicy(
    patch: Omit<StorePolicy, "id" | "updatedAt">,
  ): Promise<StorePolicy>;
  listAuditLogs(): Promise<AuditLog[]>;
  appendAuditLog(log: AuditLog): Promise<AuditLog>;
  resetDemo(): Promise<{
    disputes: DisputeWithRelations[];
    metrics: DashboardMetrics;
  }>;
}

class LocalJsonRepository implements DisputeRepository {
  readonly mode = "local" as const;

  async listDisputes(): Promise<{
    disputes: DisputeWithRelations[];
    metrics: DashboardMetrics;
  }> {
    const store = readLocalStore();
    const buyersById = new Map(store.buyers.map((b) => [b.id, b]));
    const ordersById = new Map(store.orders.map((o) => [o.id, o]));

    const disputes = store.disputes
      .map((d) => {
        const buyer = buyersById.get(d.buyerId);
        const order = ordersById.get(d.orderId);
        if (!buyer || !order) return null;
        return { ...d, buyer, order };
      })
      .filter((d): d is DisputeWithRelations => d !== null);

    return {
      disputes,
      metrics: computeDashboardMetrics(store),
    };
  }

  async getDisputeDetail(id: string): Promise<DisputeDetail | null> {
    const targetId = normalizeDisputeId(id);
    const store = readLocalStore();
    const dispute = store.disputes.find((d) => d.id === targetId);
    if (!dispute) return null;

    const buyer = store.buyers.find((b) => b.id === dispute.buyerId);
    const order = store.orders.find((o) => o.id === dispute.orderId);
    if (!buyer || !order) return null;

    const traces = store.traces
      .filter((t) => t.disputeId === targetId)
      .sort((a, b) => a.stepOrder - b.stepOrder);
    const auditLog =
      store.auditLogs.find((a) => a.disputeId === targetId) ?? null;

    return {
      ...dispute,
      buyer,
      order,
      policy: store.policy,
      traces,
      auditLog,
    };
  }

  async createSimulatedDispute(input: {
    buyerName: string;
    buyerClaims90d: number;
    buyerOrders90d: number;
    productName: string;
    sku: string;
    orderAmount: number;
    courierName: string;
    trackingNumber: string;
    hoursSinceDelivery: number;
    complaintText: string;
    preferredResolution: "FULL_REFUND" | "RESHIP";
    evidencePhotoUrl: string;
    evidencePhotoHash: string;
    skuMatch: boolean;
    damageClearlyVisible: boolean;
    damageSeverity: "CLEAR" | "AMBIGUOUS" | "NONE";
    isDuplicateHash: boolean;
    detectedObject?: string;
  }): Promise<DisputeDetail> {
    const store = readLocalStore();
    const nextNum =
      1001 +
      store.disputes.reduce((max, d) => {
        const m = /^DSP-(\d+)$/.exec(d.id);
        return m ? Math.max(max, Number(m[1]) - 1000) : max;
      }, 5);

    const now = Date.now();
    const buyerId = `BUY-${nextNum}`;
    const orderId = `ORD-${8800 + nextNum}`;
    const disputeId = `DSP-${nextNum}`;

    const ordersCount = Math.max(input.buyerOrders90d, input.buyerClaims90d, 1);
    const buyer: Buyer = {
      id: buyerId,
      name: input.buyerName,
      email: `${input.buyerName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.id`,
      phone: `0812-9000-${nextNum}`,
      totalOrders90d: ordersCount,
      totalClaims90d: input.buyerClaims90d,
      refundRatio90d: Number((input.buyerClaims90d / ordersCount).toFixed(4)),
      accountAgeDays: 140,
    };

    const deliveredAt = new Date(
      now - input.hoursSinceDelivery * 3600_000,
    ).toISOString();
    const shippedAt = new Date(
      now - (input.hoursSinceDelivery + 36) * 3600_000,
    ).toISOString();

    const order: Order = {
      id: orderId,
      buyerId,
      sku: input.sku.toUpperCase(),
      productName: input.productName,
      unitPrice: input.orderAmount,
      quantity: 1,
      totalAmount: input.orderAmount,
      courierName: input.courierName,
      trackingNumber: input.trackingNumber.toUpperCase(),
      deliveryStatus: "DELIVERED",
      shippedAt,
      deliveredAt,
      expectedVisualDesc: `${input.productName} (${input.sku.toUpperCase()}) kondisi baru.`,
    };

    const dispute: Dispute = {
      id: disputeId,
      orderId,
      buyerId,
      complaintText: input.complaintText,
      claimedAt: new Date(now).toISOString(),
      evidencePhotoUrl: input.evidencePhotoUrl,
      evidencePhotoHash: input.evidencePhotoHash,
      evidenceVisualHint: {
        detectedObject:
          input.detectedObject?.trim() ||
          (input.skuMatch
            ? `${input.productName}`
            : `Produk tidak sesuai SKU (${input.sku.toUpperCase()})`),
        skuMatch: input.skuMatch,
        damageClearlyVisible: input.damageClearlyVisible,
        damageSeverity: input.damageSeverity,
        isDuplicateHash: input.isDuplicateHash,
        confidence: 0.91,
        notes: input.skuMatch
          ? `Bukti foto untuk ${input.productName} (${input.damageSeverity}).`
          : `Produk pada foto tidak sesuai dengan SKU pesanan ${input.sku.toUpperCase()}.`,
      },
      preferredResolution: input.preferredResolution,
      status: "NEW",
      fraudScore: null,
      riskLevel: null,
      scoreBreakdown: null,
      recommendation: null,
      investigationSource: null,
      investigationSummary: null,
      draftResponse: null,
      investigationDurationMs: null,
      finalAction: null,
      finalAmount: null,
      savedAmount: 0,
      resolutionRef: null,
      resolvedAt: null,
      createdAt: new Date(now).toISOString(),
    };

    store.buyers.push(buyer);
    store.orders.push(order);
    store.disputes.unshift(dispute);
    writeLocalStore(store);

    return {
      ...dispute,
      buyer,
      order,
      policy: store.policy,
      traces: [],
      auditLog: null,
    };
  }

  async updateDispute(
    id: string,
    patch: Partial<Dispute>,
  ): Promise<Dispute | null> {
    const targetId = normalizeDisputeId(id);
    const store = readLocalStore();
    const idx = store.disputes.findIndex((d) => d.id === targetId);
    if (idx === -1) return null;
    store.disputes[idx] = { ...store.disputes[idx], ...patch };
    writeLocalStore(store);
    return store.disputes[idx];
  }

  async replaceInvestigationTraces(
    disputeId: string,
    traces: AgentTrace[],
  ): Promise<void> {
    const targetId = normalizeDisputeId(disputeId);
    const store = readLocalStore();
    store.traces = store.traces.filter(
      (t) => !(t.disputeId === targetId && t.phase === "INVESTIGATION"),
    );
    store.traces.push(...traces);
    writeLocalStore(store);
  }

  async appendTraces(traces: AgentTrace[]): Promise<void> {
    const store = readLocalStore();
    store.traces.push(...traces);
    writeLocalStore(store);
  }

  async getAllDisputes(): Promise<Dispute[]> {
    return readLocalStore().disputes;
  }

  async getPolicy(): Promise<StorePolicy> {
    return readLocalStore().policy;
  }

  async updatePolicy(
    patch: Omit<StorePolicy, "id" | "updatedAt">,
  ): Promise<StorePolicy> {
    const store = readLocalStore();
    store.policy = {
      ...store.policy,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.policy;
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    const store = readLocalStore();
    return [...store.auditLogs].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async appendAuditLog(log: AuditLog): Promise<AuditLog> {
    const store = readLocalStore();
    store.auditLogs.unshift(log);
    writeLocalStore(store);
    return log;
  }

  async resetDemo(): Promise<{
    disputes: DisputeWithRelations[];
    metrics: DashboardMetrics;
  }> {
    const fresh = createInitialSeedState();
    writeLocalStore(fresh);
    return this.listDisputes();
  }
}

// ============================================================================
// Supabase PostgreSQL Repository (Used when NEXT_PUBLIC_SUPABASE_URL is set)
// ============================================================================

function mapPolicyRow(r: Record<string, unknown>): StorePolicy {
  return {
    id: String(r.id),
    storeName: String(r.store_name),
    maxClaimHours: Number(r.max_claim_hours),
    lowRiskMaxScore: Number(r.low_risk_max_score),
    mediumRiskMaxScore: Number(r.medium_risk_max_score),
    anomalyValueThreshold: Number(r.anomaly_value_threshold),
    voucherCompensationPercent: Number(r.voucher_compensation_percent),
    requireUnboxingVideoOnHighRisk: Boolean(
      r.require_unboxing_video_on_high_risk,
    ),
    updatedAt: String(r.updated_at),
  };
}

function mapBuyerRow(r: Record<string, unknown>): Buyer {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone),
    totalOrders90d: Number(r.total_orders_90d),
    totalClaims90d: Number(r.total_claims_90d),
    refundRatio90d: Number(r.refund_ratio_90d),
    accountAgeDays: Number(r.account_age_days),
  };
}

function mapOrderRow(r: Record<string, unknown>): Order {
  return {
    id: String(r.id),
    buyerId: String(r.buyer_id),
    sku: String(r.sku),
    productName: String(r.product_name),
    unitPrice: Number(r.unit_price),
    quantity: Number(r.quantity),
    totalAmount: Number(r.total_amount),
    courierName: String(r.courier_name),
    trackingNumber: String(r.tracking_number),
    deliveryStatus: r.delivery_status as Order["deliveryStatus"],
    shippedAt: String(r.shipped_at),
    deliveredAt: String(r.delivered_at),
    expectedVisualDesc: String(r.expected_visual_desc),
  };
}

function mapDisputeRow(r: Record<string, unknown>): Dispute {
  return {
    id: String(r.id),
    orderId: String(r.order_id),
    buyerId: String(r.buyer_id),
    complaintText: String(r.complaint_text),
    claimedAt: String(r.claimed_at),
    evidencePhotoUrl: String(r.evidence_photo_url),
    evidencePhotoHash: String(r.evidence_photo_hash),
    evidenceVisualHint: r.evidence_visual_hint as Dispute["evidenceVisualHint"],
    preferredResolution:
      r.preferred_resolution as Dispute["preferredResolution"],
    status: r.status as Dispute["status"],
    fraudScore: r.fraud_score === null ? null : Number(r.fraud_score),
    riskLevel: (r.risk_level as Dispute["riskLevel"]) ?? null,
    scoreBreakdown:
      (r.score_breakdown as Dispute["scoreBreakdown"]) ?? null,
    recommendation: (r.recommendation as Dispute["recommendation"]) ?? null,
    investigationSource:
      (r.investigation_source as Dispute["investigationSource"]) ?? null,
    investigationSummary:
      r.investigation_summary === null
        ? null
        : String(r.investigation_summary),
    draftResponse:
      r.draft_response === null ? null : String(r.draft_response),
    investigationDurationMs:
      r.investigation_duration_ms === null
        ? null
        : Number(r.investigation_duration_ms),
    finalAction: (r.final_action as Dispute["finalAction"]) ?? null,
    finalAmount: r.final_amount === null ? null : Number(r.final_amount),
    savedAmount: Number(r.saved_amount ?? 0),
    resolutionRef:
      r.resolution_ref === null ? null : String(r.resolution_ref),
    resolvedAt: r.resolved_at === null ? null : String(r.resolved_at),
    createdAt: String(r.created_at),
  };
}

function mapTraceRow(r: Record<string, unknown>): AgentTrace {
  return {
    id: String(r.id),
    disputeId: String(r.dispute_id),
    stepOrder: Number(r.step_order),
    toolName: String(r.tool_name),
    phase: r.phase as AgentTrace["phase"],
    status: r.status as AgentTrace["status"],
    summary: String(r.summary),
    durationMs: Number(r.duration_ms),
    toolInput: (r.tool_input as Record<string, unknown>) ?? {},
    toolOutput: (r.tool_output as Record<string, unknown>) ?? {},
    source: r.source as AgentTrace["source"],
    createdAt: String(r.created_at),
  };
}

function mapAuditRow(r: Record<string, unknown>): AuditLog {
  return {
    id: String(r.id),
    disputeId: String(r.dispute_id),
    orderId: String(r.order_id),
    buyerName: String(r.buyer_name),
    sku: String(r.sku),
    actor: String(r.actor),
    decisionMode: r.decision_mode as AuditLog["decisionMode"],
    agentRecommendation:
      r.agent_recommendation as AuditLog["agentRecommendation"],
    finalAction: r.final_action as AuditLog["finalAction"],
    disputeAmount: Number(r.dispute_amount),
    compensatedAmount: Number(r.compensated_amount),
    savedMarginAmount: Number(r.saved_margin_amount),
    fraudScore: Number(r.fraud_score),
    responseSent: String(r.response_sent),
    transactionRef: String(r.transaction_ref),
    notes: r.notes === null ? null : String(r.notes),
    createdAt: String(r.created_at),
  };
}

class SupabaseRepository implements DisputeRepository {
  readonly mode = "supabase" as const;
  private readonly fallback = new LocalJsonRepository();

  constructor(private readonly client: SupabaseClient) {}

  async listDisputes(): Promise<{
    disputes: DisputeWithRelations[];
    metrics: DashboardMetrics;
  }> {
    try {
      const [disputesRes, buyersRes, ordersRes, policy, auditLogs] =
        await Promise.all([
          this.client
            .from("disputes")
            .select("*")
            .order("created_at", { ascending: false }),
          this.client.from("buyers").select("*"),
          this.client.from("orders").select("*"),
          this.getPolicy(),
          this.listAuditLogs(),
        ]);

      if (disputesRes.error || buyersRes.error || ordersRes.error) {
        return this.fallback.listDisputes();
      }

      const buyers = (buyersRes.data ?? []).map(mapBuyerRow);
      const orders = (ordersRes.data ?? []).map(mapOrderRow);
      const disputes = (disputesRes.data ?? []).map(mapDisputeRow);

      if (disputes.length === 0) {
        return this.resetDemo();
      }

      const buyersMap = new Map(buyers.map((b) => [b.id, b]));
      const ordersMap = new Map(orders.map((o) => [o.id, o]));

      const joined = disputes
        .map((d) => {
          const buyer = buyersMap.get(d.buyerId);
          const order = ordersMap.get(d.orderId);
          if (!buyer || !order) return null;
          return { ...d, buyer, order };
        })
        .filter((d): d is DisputeWithRelations => d !== null);

      const metrics = computeDashboardMetrics({
        policy,
        buyers,
        orders,
        disputes,
        traces: [],
        auditLogs,
      });

      return { disputes: joined, metrics };
    } catch {
      return this.fallback.listDisputes();
    }
  }

  async getDisputeDetail(id: string): Promise<DisputeDetail | null> {
    const targetId = normalizeDisputeId(id);
    try {
      const { data: dRow, error } = await this.client
        .from("disputes")
        .select("*")
        .eq("id", targetId)
        .maybeSingle();
      if (error) return this.fallback.getDisputeDetail(id);
      if (!dRow) return null;

      const dispute = mapDisputeRow(dRow);
      const [buyerRes, orderRes, tracesRes, auditRes, policy] =
        await Promise.all([
          this.client
            .from("buyers")
            .select("*")
            .eq("id", dispute.buyerId)
            .single(),
          this.client
            .from("orders")
            .select("*")
            .eq("id", dispute.orderId)
            .single(),
          this.client
            .from("agent_traces")
            .select("*")
            .eq("dispute_id", targetId)
            .order("step_order", { ascending: true }),
          this.client
            .from("audit_logs")
            .select("*")
            .eq("dispute_id", targetId)
            .maybeSingle(),
          this.getPolicy(),
        ]);

      if (buyerRes.error || orderRes.error) {
        return this.fallback.getDisputeDetail(id);
      }

      return {
        ...dispute,
        buyer: mapBuyerRow(buyerRes.data),
        order: mapOrderRow(orderRes.data),
        policy,
        traces: (tracesRes.data ?? []).map(mapTraceRow),
        auditLog: auditRes.data ? mapAuditRow(auditRes.data) : null,
      };
    } catch {
      return this.fallback.getDisputeDetail(id);
    }
  }

  async createSimulatedDispute(
    input: Parameters<DisputeRepository["createSimulatedDispute"]>[0],
  ): Promise<DisputeDetail> {
    try {
      const existing = await this.getAllDisputes();
      const nextNum =
        1001 +
        existing.reduce((max, d) => {
          const m = /^DSP-(\d+)$/.exec(d.id);
          return m ? Math.max(max, Number(m[1]) - 1000) : max;
        }, 5);
      const now = Date.now();
      const buyerId = `BUY-${nextNum}`;
      const orderId = `ORD-${8800 + nextNum}`;
      const disputeId = `DSP-${nextNum}`;
      const ordersCount = Math.max(input.buyerOrders90d, input.buyerClaims90d, 1);

      await this.client.from("buyers").insert({
        id: buyerId,
        name: input.buyerName,
        email: `${input.buyerName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.id`,
        phone: `0812-9000-${nextNum}`,
        total_orders_90d: ordersCount,
        total_claims_90d: input.buyerClaims90d,
        refund_ratio_90d: Number((input.buyerClaims90d / ordersCount).toFixed(4)),
        account_age_days: 140,
      });

      const deliveredAt = new Date(
        now - input.hoursSinceDelivery * 3600_000,
      ).toISOString();
      const shippedAt = new Date(
        now - (input.hoursSinceDelivery + 36) * 3600_000,
      ).toISOString();

      await this.client.from("orders").insert({
        id: orderId,
        buyer_id: buyerId,
        sku: input.sku.toUpperCase(),
        product_name: input.productName,
        unit_price: input.orderAmount,
        quantity: 1,
        total_amount: input.orderAmount,
        courier_name: input.courierName,
        tracking_number: input.trackingNumber.toUpperCase(),
        delivery_status: "DELIVERED",
        shipped_at: shippedAt,
        delivered_at: deliveredAt,
        expected_visual_desc: `${input.productName} (${input.sku.toUpperCase()}) kondisi baru.`,
      });

      await this.client.from("disputes").insert({
        id: disputeId,
        order_id: orderId,
        buyer_id: buyerId,
        complaint_text: input.complaintText,
        claimed_at: new Date(now).toISOString(),
        evidence_photo_url: input.evidencePhotoUrl,
        evidence_photo_hash: input.evidencePhotoHash,
        evidence_visual_hint: {
          detectedObject:
            input.detectedObject?.trim() ||
            (input.skuMatch
              ? input.productName
              : `Produk tidak sesuai SKU (${input.sku.toUpperCase()})`),
          skuMatch: input.skuMatch,
          damageClearlyVisible: input.damageClearlyVisible,
          damageSeverity: input.damageSeverity,
          isDuplicateHash: input.isDuplicateHash,
          confidence: 0.91,
          notes: input.skuMatch
            ? `Bukti foto untuk ${input.productName} (${input.damageSeverity}).`
            : `Produk pada foto tidak sesuai dengan SKU pesanan ${input.sku.toUpperCase()}.`,
        },
        preferred_resolution: input.preferredResolution,
        status: "NEW",
        saved_amount: 0,
      });

      const created = await this.getDisputeDetail(disputeId);
      if (created) return created;
      return this.fallback.createSimulatedDispute(input);
    } catch {
      return this.fallback.createSimulatedDispute(input);
    }
  }

  async updateDispute(
    id: string,
    patch: Partial<Dispute>,
  ): Promise<Dispute | null> {
    const targetId = normalizeDisputeId(id);
    const dbPatch: Record<string, unknown> = {};
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.fraudScore !== undefined) dbPatch.fraud_score = patch.fraudScore;
    if (patch.riskLevel !== undefined) dbPatch.risk_level = patch.riskLevel;
    if (patch.scoreBreakdown !== undefined)
      dbPatch.score_breakdown = patch.scoreBreakdown;
    if (patch.recommendation !== undefined)
      dbPatch.recommendation = patch.recommendation;
    if (patch.investigationSource !== undefined)
      dbPatch.investigation_source = patch.investigationSource;
    if (patch.investigationSummary !== undefined)
      dbPatch.investigation_summary = patch.investigationSummary;
    if (patch.draftResponse !== undefined)
      dbPatch.draft_response = patch.draftResponse;
    if (patch.investigationDurationMs !== undefined)
      dbPatch.investigation_duration_ms = patch.investigationDurationMs;
    if (patch.finalAction !== undefined)
      dbPatch.final_action = patch.finalAction;
    if (patch.finalAmount !== undefined)
      dbPatch.final_amount = patch.finalAmount;
    if (patch.savedAmount !== undefined)
      dbPatch.saved_amount = patch.savedAmount;
    if (patch.resolutionRef !== undefined)
      dbPatch.resolution_ref = patch.resolutionRef;
    if (patch.resolvedAt !== undefined) dbPatch.resolved_at = patch.resolvedAt;

    const { data, error } = await this.client
      .from("disputes")
      .update(dbPatch)
      .eq("id", targetId)
      .select("*")
      .maybeSingle();

    if (error || !data) return this.fallback.updateDispute(id, patch);
    return mapDisputeRow(data);
  }

  async replaceInvestigationTraces(
    disputeId: string,
    traces: AgentTrace[],
  ): Promise<void> {
    const targetId = normalizeDisputeId(disputeId);
    await this.client
      .from("agent_traces")
      .delete()
      .eq("dispute_id", targetId)
      .eq("phase", "INVESTIGATION");
    await this.appendTraces(traces);
  }

  async appendTraces(traces: AgentTrace[]): Promise<void> {
    if (traces.length === 0) return;
    await this.client.from("agent_traces").upsert(
      traces.map((t) => ({
        id: t.id,
        dispute_id: t.disputeId,
        step_order: t.stepOrder,
        tool_name: t.toolName,
        phase: t.phase,
        status: t.status,
        summary: t.summary,
        duration_ms: t.durationMs,
        tool_input: t.toolInput,
        tool_output: t.toolOutput,
        source: t.source,
        created_at: t.createdAt,
      })),
    );
  }

  async getAllDisputes(): Promise<Dispute[]> {
    const { data, error } = await this.client.from("disputes").select("*");
    if (error || !data) return this.fallback.getAllDisputes();
    return data.map(mapDisputeRow);
  }

  async getPolicy(): Promise<StorePolicy> {
    const { data, error } = await this.client
      .from("store_policies")
      .select("*")
      .eq("id", "default")
      .maybeSingle();
    if (error || !data) return this.fallback.getPolicy();
    return mapPolicyRow(data);
  }

  async updatePolicy(
    patch: Omit<StorePolicy, "id" | "updatedAt">,
  ): Promise<StorePolicy> {
    const { data, error } = await this.client
      .from("store_policies")
      .upsert({
        id: "default",
        store_name: patch.storeName,
        max_claim_hours: patch.maxClaimHours,
        low_risk_max_score: patch.lowRiskMaxScore,
        medium_risk_max_score: patch.mediumRiskMaxScore,
        anomaly_value_threshold: patch.anomalyValueThreshold,
        voucher_compensation_percent: patch.voucherCompensationPercent,
        require_unboxing_video_on_high_risk:
          patch.requireUnboxingVideoOnHighRisk,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error || !data) return this.fallback.updatePolicy(patch);
    return mapPolicyRow(data);
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    const { data, error } = await this.client
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return this.fallback.listAuditLogs();
    return data.map(mapAuditRow);
  }

  async appendAuditLog(log: AuditLog): Promise<AuditLog> {
    const { data, error } = await this.client
      .from("audit_logs")
      .insert({
        id: log.id,
        dispute_id: log.disputeId,
        order_id: log.orderId,
        buyer_name: log.buyerName,
        sku: log.sku,
        actor: log.actor,
        decision_mode: log.decisionMode,
        agent_recommendation: log.agentRecommendation,
        final_action: log.finalAction,
        dispute_amount: log.disputeAmount,
        compensated_amount: log.compensatedAmount,
        saved_margin_amount: log.savedMarginAmount,
        fraud_score: log.fraudScore,
        response_sent: log.responseSent,
        transaction_ref: log.transactionRef,
        notes: log.notes ?? null,
        created_at: log.createdAt,
      })
      .select("*")
      .single();
    if (error || !data) return this.fallback.appendAuditLog(log);
    return mapAuditRow(data);
  }

  async resetDemo(): Promise<{
    disputes: DisputeWithRelations[];
    metrics: DashboardMetrics;
  }> {
    const fresh = createInitialSeedState();
    await this.client.from("agent_traces").delete().neq("id", "");
    await this.client.from("audit_logs").delete().neq("id", "");
    await this.client.from("disputes").delete().neq("id", "");
    await this.client.from("orders").delete().neq("id", "");
    await this.client.from("buyers").delete().neq("id", "");

    await this.updatePolicy({
      storeName: fresh.policy.storeName,
      maxClaimHours: fresh.policy.maxClaimHours,
      lowRiskMaxScore: fresh.policy.lowRiskMaxScore,
      mediumRiskMaxScore: fresh.policy.mediumRiskMaxScore,
      anomalyValueThreshold: fresh.policy.anomalyValueThreshold,
      voucherCompensationPercent: fresh.policy.voucherCompensationPercent,
      requireUnboxingVideoOnHighRisk:
        fresh.policy.requireUnboxingVideoOnHighRisk,
    });

    await this.client.from("buyers").insert(
      fresh.buyers.map((b) => ({
        id: b.id,
        name: b.name,
        email: b.email,
        phone: b.phone,
        total_orders_90d: b.totalOrders90d,
        total_claims_90d: b.totalClaims90d,
        refund_ratio_90d: b.refundRatio90d,
        account_age_days: b.accountAgeDays,
      })),
    );

    await this.client.from("orders").insert(
      fresh.orders.map((o) => ({
        id: o.id,
        buyer_id: o.buyerId,
        sku: o.sku,
        product_name: o.productName,
        unit_price: o.unitPrice,
        quantity: o.quantity,
        total_amount: o.totalAmount,
        courier_name: o.courierName,
        tracking_number: o.trackingNumber,
        delivery_status: o.deliveryStatus,
        shipped_at: o.shippedAt,
        delivered_at: o.deliveredAt,
        expected_visual_desc: o.expectedVisualDesc,
      })),
    );

    await this.client.from("disputes").insert(
      fresh.disputes.map((d) => ({
        id: d.id,
        order_id: d.orderId,
        buyer_id: d.buyerId,
        complaint_text: d.complaintText,
        claimed_at: d.claimedAt,
        evidence_photo_url: d.evidencePhotoUrl,
        evidence_photo_hash: d.evidencePhotoHash,
        evidence_visual_hint: d.evidenceVisualHint,
        preferred_resolution: d.preferredResolution,
        status: d.status,
        fraud_score: d.fraudScore,
        risk_level: d.riskLevel,
        score_breakdown: d.scoreBreakdown,
        recommendation: d.recommendation,
        investigation_source: d.investigationSource,
        investigation_summary: d.investigationSummary,
        draft_response: d.draftResponse,
        investigation_duration_ms: d.investigationDurationMs,
        final_action: d.finalAction,
        final_amount: d.finalAmount,
        saved_amount: d.savedAmount,
        resolution_ref: d.resolutionRef,
        resolved_at: d.resolvedAt,
        created_at: d.createdAt,
      })),
    );

    await this.appendTraces(fresh.traces);
    for (const log of fresh.auditLogs) {
      await this.appendAuditLog(log);
    }

    // Keep local store synchronized too
    await this.fallback.resetDemo();
    return this.listDisputes();
  }
}

export function getRepository(): DisputeRepository {
  const client = createSupabaseServerClient();
  if (client) {
    return new SupabaseRepository(client);
  }
  return new LocalJsonRepository();
}

export function computePhotoHash(rawUrlOrBase64: string): string {
  const digest = crypto
    .createHash("sha256")
    .update(rawUrlOrBase64)
    .digest("hex")
    .slice(0, 16);
  return `sha256:${digest}`;
}
