import { randomUUID } from 'node:crypto';
import { PlatformError } from '../shared/platform-error.js';
import {
  SandboxCircleUsdcPayoutAdapter,
  SandboxKycAmlProviderAdapter,
} from './adapters.js';
import type {
  CircleUsdcPayoutAdapter,
  KycAmlProviderAdapter,
  RevenueAllocation,
  WithdrawalAuditEvent,
  WithdrawalManager,
  WithdrawalRecord,
  WithdrawalRequestInput,
} from './contracts.js';

const DAILY_LIMIT_CENTS = 100_000;
const WEEKLY_LIMIT_CENTS = 500_000;
const MONTHLY_LIMIT_CENTS = 2_000_000;
const TWO_FACTOR_THRESHOLD_CENTS = 500_000;
const TEST_BALANCE_CENTS = 1_250_000;

const MAX_FIXTURE_RECORDS = 500;

function periodStart(period: 'day' | 'week' | 'month', now: Date): number {
  const date = new Date(now);
  date.setUTCHours(0, 0, 0, 0);
  if (period === 'week') date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  if (period === 'month') date.setUTCDate(1);
  return date.getTime();
}

export class RevenueAutoDistributor {
  distribute(grossUsdCents: number): RevenueAllocation {
    void grossUsdCents;
    throw new PlatformError(503, 'MCN_SETTLEMENT_NOT_VERIFIED', 'Revenue allocation is disabled pending approved MCN and settlement terms.');
  }
}

export class MonetizationService implements WithdrawalManager {
  private readonly payoutAdapter: CircleUsdcPayoutAdapter = new SandboxCircleUsdcPayoutAdapter();
  private readonly complianceAdapter: KycAmlProviderAdapter = new SandboxKycAmlProviderAdapter();
  private readonly withdrawals: WithdrawalRecord[] = [];
  private readonly auditEvents: WithdrawalAuditEvent[] = [];
  private pending: Promise<void> = Promise.resolve();

  constructor(private readonly enableMockFixtures = false) {}

  private requireFixture(): void {
    if (!this.enableMockFixtures) throw new PlatformError(503, 'MCN_SETTLEMENT_NOT_VERIFIED',
      'Monetization and settlement are not verified; no external request or financial operation was performed.');
  }

  async status(userId: string): Promise<object> {
    this.requireFixture();
    const kycLevel = await this.complianceAdapter.getKycLevel(userId);
    const completedCents = this.withdrawals
      .filter((withdrawal) => withdrawal.userId === userId && withdrawal.status === 'SANDBOX_EXECUTED')
      .reduce((total, withdrawal) => total + withdrawal.amountUsdCents, 0);
    return {
      mode: 'SANDBOX_ONLY',
      mockOnly: true, networkRequestPerformed: false, mcnVerified: false,
      realMoneyMovementEnabled: false,
      currency: 'USDC',
      testBalanceUsdCents: Math.max(0, TEST_BALANCE_CENTS - completedCents),
      kycLevel,
      limitsUsdCents: { daily: DAILY_LIMIT_CENTS, weekly: WEEKLY_LIMIT_CENTS, monthly: MONTHLY_LIMIT_CENTS },
    };
  }

  history(userId: string): readonly WithdrawalRecord[] {
    this.requireFixture();
    return structuredClone(this.withdrawals.filter((withdrawal) => withdrawal.userId === userId));
  }

  audits(userId: string): readonly WithdrawalAuditEvent[] {
    const withdrawalIds = new Set(this.history(userId).map((withdrawal) => withdrawal.id));
    return structuredClone(this.auditEvents.filter((event) => withdrawalIds.has(event.withdrawalId)));
  }

  async request(input: WithdrawalRequestInput): Promise<WithdrawalRecord> {
    this.requireFixture();
    // Serialize fixture decisions so concurrent requests cannot both pass the same limit.
    const previous = this.pending;
    let release!: () => void;
    this.pending = new Promise<void>((resolve) => { release = resolve; });
    try {
      await previous;
      if (this.withdrawals.length >= MAX_FIXTURE_RECORDS) throw new PlatformError(429, 'FIXTURE_STORE_FULL', 'Disposable fixture store is full.');
      return structuredClone(await this.requestFixture(input));
    } finally { release(); }
  }

  private async requestFixture(input: WithdrawalRequestInput): Promise<WithdrawalRecord> {
    const withdrawalId = randomUUID();
    const createdAt = new Date().toISOString();
    const block = (reason: string): WithdrawalRecord => {
      const record: WithdrawalRecord = {
        id: withdrawalId, userId: input.userId, amountUsdCents: input.amountUsdCents,
        destinationAddress: input.destinationAddress, mockOnly: true, realMoneyMovement: false, status: 'BLOCKED', decision: 'BLOCKED', reason, createdAt,
      };
      this.withdrawals.unshift(record);
      this.audit(record, 'WITHDRAWAL_DECISION', { reason, approved: false });
      return record;
    };

    if (!Number.isSafeInteger(input.amountUsdCents) || input.amountUsdCents <= 0) return block('Amount must be a positive whole number of USD cents.');
    if (!/^0x[a-fA-F0-9]{40}$/.test(input.destinationAddress)) return block('A valid USDC-compatible destination address is required.');
    const kycLevel = await this.complianceAdapter.getKycLevel(input.userId);
    if (kycLevel < 1) return block('KYC level 1 or higher is required for withdrawals.');
    if (input.amountUsdCents >= TWO_FACTOR_THRESHOLD_CENTS && !input.twoFactorConfirmed) return block('Two-factor confirmation is required for withdrawals of $5,000 or more.');
    if (input.amountUsdCents > (await this.status(input.userId) as { testBalanceUsdCents: number }).testBalanceUsdCents) return block('Insufficient sandbox wallet balance.');
    const now = Date.now();
    for (const [period, limit] of [['day', DAILY_LIMIT_CENTS], ['week', WEEKLY_LIMIT_CENTS], ['month', MONTHLY_LIMIT_CENTS]] as const) {
      const used = this.withdrawals.filter((item) => item.userId === input.userId && item.status === 'SANDBOX_EXECUTED' && new Date(item.createdAt).getTime() >= periodStart(period, new Date(now))).reduce((total, item) => total + item.amountUsdCents, 0);
      if (used + input.amountUsdCents > limit) return block(`The ${period} withdrawal limit would be exceeded.`);
    }
    const screening = await this.complianceAdapter.screenWithdrawal({ userId: input.userId, withdrawalId, amountUsdCents: input.amountUsdCents });
    if (!screening.cleared) return block('Mandatory AML screening did not clear this withdrawal.');

    const payout = await this.payoutAdapter.executeSandboxPayout({ withdrawalId, userId: input.userId, amountUsdCents: input.amountUsdCents, destinationAddress: input.destinationAddress });
    const record: WithdrawalRecord = {
      id: withdrawalId, userId: input.userId, amountUsdCents: input.amountUsdCents, destinationAddress: input.destinationAddress,
      mockOnly: true, realMoneyMovement: false, status: payout.status, decision: 'APPROVED', providerReference: payout.providerReference,
      amlScreeningReference: screening.screeningReference, createdAt,
    };
    this.withdrawals.unshift(record);
    this.audit(record, 'WITHDRAWAL_DECISION', { approved: true, kycLevel, amlScreened: true });
    this.audit(record, 'WITHDRAWAL_EXECUTION', { sandbox: true, realMoneyMovement: this.payoutAdapter.performsRealMoneyMovement });
    return record;
  }

  private audit(record: WithdrawalRecord, type: WithdrawalAuditEvent['type'], details: WithdrawalAuditEvent['details']): void {
    this.auditEvents.unshift({ id: randomUUID(), withdrawalId: record.id, type, decision: record.decision, occurredAt: new Date().toISOString(), details });
  }
}
