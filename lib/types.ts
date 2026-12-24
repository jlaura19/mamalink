export type Lang = "sw" | "en";
export type Risk = "RED" | "AMBER" | "GREEN";
export type ReportLevel = Risk | "UNCLEAR";
export type Sign =
  | "bleeding" | "convulsions" | "headache" | "baby" | "fever" | "breathing" | "abdominal"
  | "swelling" | "vomiting" | "dizziness" | "urination";

export interface Mother {
  id: string; // keyed hash of the phone number, so one phone is one mother
  firstName: string;
  encryptedPhone: string;
  language: Lang;
  consentGivenAt: number;
  consentWithdrawnAt?: number;
  areaId: string;
  facilityId: string;
  chpId: string;
  pregnancyId: string;
  estimatedDueDate: number;
  registeredInSession?: string;
  openAlertId?: string;
  nextVisitDate?: string;
  lastReport?: { at: number; riskLevel: ReportLevel; signs: Sign[] };
  smsWindow?: { start: number; count: number };
}
export interface Pregnancy {
  id: string; motherId: string; months: number; estimatedDueDate: number;
  status: "active" | "withdrawn"; createdAt: number;
}
export interface SymptomReport {
  id: string; motherId: string; pregnancyId: string; channel: "ussd" | "sms";
  signs: Sign[]; riskLevel: ReportLevel; ruleTriggered: string; reportedAt: number; text?: string;
}
export interface Alert {
  id: string; motherId: string; motherSnapshot: { firstName: string; areaId: string };
  chpId: string; openFor?: string; // chpId while open: lets the dashboard query open cases only
  riskLevel: "RED" | "AMBER"; signs: Sign[]; status: "open" | "closed";
  createdAt: number; lastReportAt: number; seenAt?: number; closedAt?: number;
  closeReason?: string; voucherId?: string; lastReportId: string;
}
export interface Voucher {
  id: string; reportId: string; alertId: string; motherId: string; chpId: string; areaId: string;
  code: string; amount: number; driverId?: string; requestedBy: string;
  status: "searching" | "accepted" | "no_driver" | "arrived" | "cancelled";
  payment: "none" | "pending" | "paid" | "failed";
  requestedAt: number; expiresAt: number; acceptedAt?: number; paidAt?: number;
  paymentFailedAt?: number; noDriverAt?: number; arrivedAt?: number; paymentRef?: string;
}
export interface Chp {
  id: string; name: string; phone: string; areaIds: string[]; pinHash: string;
  failedLogins: number; lockedUntil?: number;
}
export interface Driver {
  id: string; name: string; phone: string; mpesaNumber: string; areaId: string; verified: boolean;
}
export interface Message {
  id: string; direction: "in" | "out"; role: "mother" | "chp" | "driver"; text: string;
  phoneRef: string; deliveryStatus: string; sentAt: number;
}
export interface Note {
  id: string; motherId: string; chpId: string; kind: "note" | "visited"; text: string;
  createdAt: number; syncedAt: number;
}
export interface Audit {
  id: string; actorId: string; action: string; subjectId: string;
  metadata: Record<string, unknown>; createdAt: number;
}
export interface Collections {
  mothers: Mother; pregnancies: Pregnancy; symptomReports: SymptomReport; alerts: Alert;
  vouchers: Voucher; chps: Chp; drivers: Driver; messages: Message; notes: Note; auditLog: Audit;
}
