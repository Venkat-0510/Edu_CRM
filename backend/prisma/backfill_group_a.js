const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = path.resolve(__dirname, "..");
require(path.join(ROOT_DIR, "node_modules/dotenv")).config({ path: path.join(ROOT_DIR, ".env") });
const { PrismaClient } = require(path.join(ROOT_DIR, "node_modules/@prisma/client"));

function deterministicUuid(seed) {
  const hash = crypto.createHash("sha256").update(String(seed)).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function parseFlexibleDate(val, fallback) {
  if (!val) return fallback ? new Date(fallback) : null;
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(`${s}T10:00:00+05:30`);
  }
  const dmyMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmyMatch) {
    const dd = dmyMatch[1].padStart(2, "0");
    const mm = dmyMatch[2].padStart(2, "0");
    const yyyy = dmyMatch[3];
    return new Date(`${yyyy}-${mm}-${dd}T10:00:00+05:30`);
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    if (d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0) {
      return new Date(d.getTime() + (4 * 60 + 30) * 60 * 1000);
    }
    return d;
  }
  return fallback ? new Date(fallback) : null;
}

function formatIsoDateKey(d) {
  if (!d || isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  // Asia/Kolkata local calendar key
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(d);
}

function matchUserInOrg(users, orgId, candidateName) {
  if (!candidateName) return null;
  const clean = String(candidateName).trim().toLowerCase();
  if (!clean || clean === "unassigned" || clean === "-") return null;

  const orgUsers = users.filter((u) => u.organizationId === orgId && u.deletedAt === null);
  return (
    orgUsers.find((u) => {
      if (u.id === candidateName) return true;
      if (u.email && u.email.toLowerCase() === clean) return true;
      const full = `${u.firstName || ""} ${u.lastName || ""}`.trim().toLowerCase();
      return full === clean || (u.firstName && u.firstName.trim().toLowerCase() === clean);
    }) ||
    orgUsers.find((u) => {
      const full = `${u.firstName || ""} ${u.lastName || ""}`.trim().toLowerCase();
      return full && (full.includes(clean) || clean.includes(full));
    }) ||
    null
  );
}

function resolveCanonicalCounselingCode(leadNumber) {
  const raw = String(leadNumber || "")
    .replace(/^LEAD-(BULK-)?/i, "")
    .replace(/^LEAD-?/i, "")
    .trim();
  return raw ? `CNS-${raw}` : null;
}

const DRY_RUN = process.argv.includes("--dry-run");
const SKIP_WA_CACHE = process.argv.includes("--skip-whatsapp-cache");

async function runBackfill() {
  const prisma = new PrismaClient();
  const stats = {
    dryRun: DRY_RUN,
    skipWhatsappCache: SKIP_WA_CACHE,
    whatsappLeadsCreated: 0,
    leadsAssignedUpdated: 0,
    followupsCreated: 0,
    counselingsCreated: 0,
    timelineEventsCreated: 0,
    duplicatesSkipped: 0,
  };
  const reconciliation = {
    totalEvaluated: 0,
    assignedCount: 0,
    unassignedCount: 0,
    unmatchedUsers: [],
    invalidTenantOrBranch: [],
    mappedLeads: [],
  };

  try {
    const cachePath = path.join(ROOT_DIR, "leads_cache.json");
    const assignPath = path.join(ROOT_DIR, "leads_assignments.json");

    const rawCache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, "utf-8")) : [];
    const rawAssignments = fs.existsSync(assignPath) ? JSON.parse(fs.readFileSync(assignPath, "utf-8")) : {};

    // Deduplicate leads_cache.json entries cleanly (merge non-empty fields, preserving most recent/complete entry)
    const cacheByKey = new Map();
    for (const item of rawCache) {
      if (!item) continue;
      const key = item.leadNumber || item.leadId || item.id;
      if (!key) continue;
      const existing = cacheByKey.get(key);
      cacheByKey.set(key, existing ? { ...existing, ...item } : item);
    }
    const dedupCache = Array.from(cacheByKey.values());

    await prisma.$transaction(async (tx) => {
      const orgs = await tx.organization.findMany({ where: { deletedAt: null } });
      const branches = await tx.branch.findMany({ where: { deletedAt: null } });
      const users = await tx.user.findMany({ where: { deletedAt: null } });

      const defaultOrg = orgs[0];
      if (!defaultOrg) return;

      const promotedCacheLeads = [];
      // 1. Backfill cache-only WhatsApp leads (e.g. LEAD-WA-6807) into PostgreSQL leads + lead_occurrences
      if (!SKIP_WA_CACHE) {
        for (const item of dedupCache) {
          const cleanMob = String(item.mobile || "").replace(/\D/g, "");
          if (!cleanMob) continue;
          const leadNum = item.leadNumber || item.leadId;

          const targetBranch =
            branches.find((b) => item.branchId && b.id === item.branchId) ||
            branches.find(
              (b) =>
                item.branch &&
                (b.branchName.toLowerCase().trim() === String(item.branch).toLowerCase().trim() ||
                  b.branchName.toLowerCase().includes(String(item.branch).toLowerCase().trim())),
            ) ||
            branches.find((b) => b.organizationId === defaultOrg.id) ||
            branches[0];

          if (!targetBranch) continue;
          const orgId = item.organizationId || targetBranch.organizationId;

          const existingLead = await tx.lead.findFirst({
            where: {
              organizationId: orgId,
              deletedAt: null,
              OR: [
                ...(leadNum ? [{ leadNumber: leadNum }] : []),
                ...(/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(item.id || "")) ? [{ id: item.id }] : []),
              ],
            },
          });

          if (!existingLead) {
            const fallbackCreator =
              users.find((u) => u.organizationId === orgId && u.branchId === targetBranch.id) ||
              users.find((u) => u.organizationId === orgId) ||
              users[0];
            if (!fallbackCreator) continue;

            const nameParts = String(item.studentName || "WhatsApp Lead").trim().split(/\s+/);
            const firstName = nameParts[0] || "Lead";
            const lastName = nameParts.slice(1).join(" ") || null;
            const leadUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(item.id || ""))
              ? item.id
              : deterministicUuid(`lead-backfill:${orgId}:${leadNum || cleanMob}`);
            const waEpochMatch = String(item.id || "").match(/lead-wa-(\d{13})-/);
            const createdDt = waEpochMatch
              ? new Date(Number(waEpochMatch[1]))
              : parseFlexibleDate(item.createdAt || item.createdDate, new Date()) || new Date();

            if (DRY_RUN) {
              promotedCacheLeads.push({
                id: leadUuid,
                organizationId: orgId,
                branchId: targetBranch.id,
                leadNumber: leadNum || `LEAD-WA-${cleanMob.slice(-4)}`,
                firstName,
                lastName,
                mobile: cleanMob,
                leadSource: item.leadSource || "WhatsApp Ad",
                interestedCourse: item.interestedCourse || "WhatsApp Inquiry",
                status: item.status || "Open",
                remarks: item.notes || null,
                createdBy: fallbackCreator.id,
                createdAt: createdDt,
                updatedAt: createdDt,
                assignedUserId: null,
                assignedTelecallerId: null,
                assignedCounselorId: null,
                createdUser: fallbackCreator,
                branch: targetBranch,
                occurrences: [],
              });
            } else {
              const inserted = await tx.lead.create({
                data: {
                  id: leadUuid,
                  organizationId: orgId,
                  branchId: targetBranch.id,
                  leadNumber: leadNum || `LEAD-WA-${cleanMob.slice(-4)}`,
                  firstName,
                  lastName,
                  mobile: cleanMob,
                  email: item.email && item.email !== "-" ? item.email : null,
                  interestedCourse: item.interestedCourse || "WhatsApp Inquiry",
                  leadSource: item.leadSource || "WhatsApp Ad",
                  status: item.status || "Open",
                  remarks: item.notes || null,
                  createdBy: fallbackCreator.id,
                  createdAt: createdDt,
                  updatedAt: createdDt,
                },
              });

              await tx.leadOccurrence.create({
                data: {
                  primaryLeadId: inserted.id,
                  organizationId: orgId,
                  branchId: targetBranch.id,
                  submittedBy: fallbackCreator.id,
                  mobile: cleanMob,
                  leadSource: inserted.leadSource,
                  submissionType: "PRIMARY",
                  createdAt: createdDt,
                },
              });
            }
            stats.whatsappLeadsCreated++;
          }
        }
      }

      // Reload all active DB leads with occurrences
      const dbAllLeads = await tx.lead.findMany({
        where: { deletedAt: null },
        include: {
          createdUser: true,
          branch: true,
          occurrences: {
            include: { submittedUser: true, branch: true },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      });
      const allLeads = DRY_RUN ? [...dbAllLeads, ...promotedCacheLeads] : dbAllLeads;

      for (const lead of allLeads) {
        const cacheMatch = dedupCache.find((c) => {
          if (c.organizationId && c.organizationId !== lead.organizationId) return false;
          return (
            c.id === lead.id ||
            c.leadNumber === lead.leadNumber ||
            c.leadId === lead.leadNumber
          );
        });
        const assignEntry = rawAssignments[lead.id] || rawAssignments[lead.leadNumber];

        // 2. Reconcile & persist lead assignments
        let teleName =
          assignEntry?.telecaller && assignEntry.telecaller !== "Unassigned"
            ? assignEntry.telecaller
            : assignEntry?.assignedTelecaller && assignEntry.assignedTelecaller !== "Unassigned"
              ? assignEntry.assignedTelecaller
              : assignEntry?.assignedToRole === "Telecaller"
                ? assignEntry.assignedTo
                : cacheMatch?.telecaller && cacheMatch.telecaller !== "Unassigned"
                  ? cacheMatch.telecaller
                  : null;

        let counName =
          assignEntry?.counselor && assignEntry.counselor !== "Unassigned"
            ? assignEntry.counselor
            : assignEntry?.assignedToRole === "Counselor"
              ? assignEntry.assignedTo
              : cacheMatch?.counselor && cacheMatch.counselor !== "Unassigned"
                ? cacheMatch.counselor
                : null;

        if (!teleName && !counName && lead.remarks && lead.remarks.startsWith("Assigned to ")) {
          teleName = lead.remarks.replace("Assigned to ", "").trim();
        }

        const teleUser = matchUserInOrg(users, lead.organizationId, teleName);
        const counUser = matchUserInOrg(users, lead.organizationId, counName);
        if (teleName && !teleUser) reconciliation.unmatchedUsers.push({ leadNumber: lead.leadNumber, role: "Telecaller", rawName: teleName });
        if (counName && !counUser) reconciliation.unmatchedUsers.push({ leadNumber: lead.leadNumber, role: "Counselor", rawName: counName });
        if (teleUser && teleUser.branchId && teleUser.branchId !== lead.branchId) {
          reconciliation.invalidTenantOrBranch.push({ leadNumber: lead.leadNumber, userEmail: teleUser.email, issue: "Telecaller branch mismatch" });
        }
        if (counUser && counUser.branchId && counUser.branchId !== lead.branchId) {
          reconciliation.invalidTenantOrBranch.push({ leadNumber: lead.leadNumber, userEmail: counUser.email, issue: "Counselor branch mismatch" });
        }

        const resolvedPrimaryUserId = counUser?.id || teleUser?.id || lead.assignedUserId || null;
        const resolvedTeleId = teleUser?.id || lead.assignedTelecallerId || null;
        const resolvedCounId = counUser?.id || lead.assignedCounselorId || null;

        reconciliation.totalEvaluated++;
        if (resolvedPrimaryUserId || resolvedTeleId || resolvedCounId) {
          reconciliation.assignedCount++;
          reconciliation.mappedLeads.push({
            leadNumber: lead.leadNumber,
            leadId: lead.id,
            assignedUserId: resolvedPrimaryUserId,
            assignedTelecallerId: resolvedTeleId,
            assignedCounselorId: resolvedCounId,
            telecallerName: teleUser ? `${teleUser.firstName} ${teleUser.lastName || ""}`.trim() : null,
            counselorName: counUser ? `${counUser.firstName} ${counUser.lastName || ""}`.trim() : null,
          });
        } else {
          reconciliation.unassignedCount++;
        }

        if (
          resolvedPrimaryUserId !== lead.assignedUserId ||
          resolvedTeleId !== lead.assignedTelecallerId ||
          resolvedCounId !== lead.assignedCounselorId
        ) {
          const assignedDt = parseFlexibleDate(assignEntry?.assignedAt, lead.updatedAt) || lead.updatedAt;
          if (!DRY_RUN) {
            await tx.lead.update({
              where: { id: lead.id },
              data: {
                assignedUserId: resolvedPrimaryUserId,
                assignedTelecallerId: resolvedTeleId,
                assignedCounselorId: resolvedCounId,
                assignedAt: assignedDt,
              },
            });
          }
          stats.leadsAssignedUpdated++;
        }

        // 3. Backfill Follow-ups from cacheMatch followUpDate / Lead status
        const isProgressedPastFollowup = ["counseling scheduled", "in counseling", "admission ready", "converted"].includes(
          String(lead.status || "").toLowerCase(),
        );
        if (cacheMatch?.followUpDate) {
          const schedAt = parseFlexibleDate(cacheMatch.followUpDate, lead.createdAt);
          if (schedAt) {
            const schedKey = formatIsoDateKey(schedAt);
            const existingFlp = await tx.leadFollowup.findFirst({
              where: {
                leadId: lead.id,
                scheduledDate: schedKey,
                deletedAt: null,
              },
            });
            if (!existingFlp) {
              const flpStatus = isProgressedPastFollowup
                ? "COMPLETED"
                : String(cacheMatch.followUpStatus || "").toUpperCase() === "COMPLETED"
                  ? "COMPLETED"
                  : "PENDING";
              const rawNum = String(lead.leadNumber || "").replace(/^LEAD-(BULK-)?/i, "").replace(/^LEAD-?/i, "");
              if (!DRY_RUN) {
                await tx.leadFollowup.create({
                  data: {
                    organizationId: lead.organizationId,
                    branchId: lead.branchId,
                    leadId: lead.id,
                    assignedUserId: resolvedTeleId || resolvedPrimaryUserId,
                    createdBy: lead.createdBy,
                    completedBy: flpStatus === "COMPLETED" ? resolvedTeleId || resolvedPrimaryUserId || lead.createdBy : null,
                    followupCode: rawNum ? `FLP-${rawNum}` : null,
                    title: "Initial Follow-up Call",
                    followupType: "Phone Call",
                    priority: cacheMatch.priority || "Medium",
                    scheduledAt: schedAt,
                    scheduledDate: schedKey,
                    scheduledTime: cacheMatch.followUpTime || "10:00 AM",
                    status: flpStatus,
                    outcome: flpStatus === "COMPLETED" ? "Interested" : null,
                    nextAction: flpStatus === "COMPLETED" ? "Counseling" : null,
                    notes: cacheMatch.notes || lead.remarks || null,
                    notesLog: [],
                    completedAt: flpStatus === "COMPLETED" ? lead.updatedAt : null,
                    createdAt: lead.createdAt,
                    updatedAt: lead.updatedAt,
                  },
                });
              }
              stats.followupsCreated++;
            } else {
              stats.duplicatesSkipped++;
            }
          }
        }

        // 4. Backfill Counseling Sessions
        const hasCounselingEvidence =
          Boolean(cacheMatch?.counselingDate) ||
          Boolean(cacheMatch?.isCounselingCompleted) ||
          Boolean(cacheMatch?.counselingStatus) ||
          isProgressedPastFollowup;

        if (hasCounselingEvidence) {
          const existingCns = await tx.counselingSession.findFirst({
            where: { leadId: lead.id, deletedAt: null },
          });
          if (!existingCns) {
            const cSchedAt = parseFlexibleDate(cacheMatch?.counselingDate, lead.updatedAt) || lead.updatedAt;
            const cSchedKey = formatIsoDateKey(cSchedAt);
            const isCompleted =
              Boolean(cacheMatch?.isCounselingCompleted) ||
              String(cacheMatch?.counselingStatus || "").toLowerCase() === "completed" ||
              ["admission ready", "converted"].includes(String(lead.status || "").toLowerCase());

            if (!DRY_RUN) {
              await tx.counselingSession.create({
                data: {
                  counselingCode: cacheMatch?.counselingId || resolveCanonicalCounselingCode(lead.leadNumber),
                  organizationId: lead.organizationId,
                  branchId: lead.branchId,
                  leadId: lead.id,
                  counselorId: resolvedCounId || resolvedPrimaryUserId,
                  createdBy: lead.createdBy,
                  completedBy: isCompleted ? resolvedCounId || resolvedPrimaryUserId : null,
                  scheduledAt: cSchedAt,
                  scheduledDate: cSchedKey,
                  scheduledTime: cacheMatch?.counselingTime || "11:00 AM",
                  mode: cacheMatch?.counselingMode || "In-Person / Campus Visit",
                  interestedCourse: lead.interestedCourse,
                  status: isCompleted ? "COMPLETED" : "SCHEDULED",
                  outcome: isCompleted ? cacheMatch?.counselingOutcome || "Highly Interested" : null,
                  recommendation: isCompleted ? cacheMatch?.counselorRecommendation || "Strongly Recommend" : null,
                  nextAction: isCompleted
                    ? cacheMatch?.nextAction || (lead.status === "Converted" ? "Converted" : "Convert to Admission")
                    : null,
                  counselingNotes: cacheMatch?.counselingNotes || (lead.remarks ? { counselorRemarks: lead.remarks } : null),
                  feeDiscussion: cacheMatch?.feeDiscussion || null,
                  academicProfile: cacheMatch?.academicProfile || null,
                  parentDiscussion: cacheMatch?.parentDiscussion || null,
                  completedAt: isCompleted ? parseFlexibleDate(cacheMatch?.completedAt, lead.updatedAt) || lead.updatedAt : null,
                  createdAt: lead.createdAt,
                  updatedAt: lead.updatedAt,
                },
              });
            }
            stats.counselingsCreated++;
          } else {
            stats.duplicatesSkipped++;
          }
        }

        // 5. Backfill Timeline Events idempotently
        const timelineCandidates = [
          {
            eventType: "CREATED",
            title: lead.leadSource.toLowerCase().includes("website")
              ? "Form Submitted on Website"
              : lead.leadSource.toLowerCase().includes("whatsapp")
                ? "WhatsApp Inbound Lead Captured"
                : "Lead Created in System",
            description: `Student lead recorded for ${lead.interestedCourse} at ${lead.branch?.branchName || "Branch"}.`,
            userId: lead.createdBy,
            actorName: lead.createdUser ? `${lead.createdUser.firstName} ${lead.createdUser.lastName || ""}`.trim() : "System",
            actorRole: "Submission Source",
            createdAt: lead.createdAt,
          },
        ];

        if (teleUser) {
          timelineCandidates.push({
            eventType: "ASSIGNED_TELECALLER",
            title: "Lead Assigned to Telecaller",
            description: `Assigned to telecaller ${teleUser.firstName} ${teleUser.lastName || ""}`.trim(),
            userId: teleUser.id,
            actorName: `${teleUser.firstName} ${teleUser.lastName || ""}`.trim(),
            actorRole: "Telecaller",
            createdAt: parseFlexibleDate(assignEntry?.assignedAt, lead.createdAt) || lead.createdAt,
          });
        }
        if (counUser) {
          timelineCandidates.push({
            eventType: "ASSIGNED_COUNSELOR",
            title: "Lead Assigned to Counselor",
            description: `Assigned to counselor ${counUser.firstName} ${counUser.lastName || ""}`.trim(),
            userId: counUser.id,
            actorName: `${counUser.firstName} ${counUser.lastName || ""}`.trim(),
            actorRole: "Counselor",
            createdAt: parseFlexibleDate(assignEntry?.assignedAt, lead.updatedAt) || lead.updatedAt,
          });
        }

        for (const ev of timelineCandidates) {
          const existsEv = await tx.leadTimelineEvent.findFirst({
            where: {
              leadId: lead.id,
              eventType: ev.eventType,
              title: ev.title,
            },
          });
          if (!existsEv) {
            if (!DRY_RUN) {
              await tx.leadTimelineEvent.create({
                data: {
                  organizationId: lead.organizationId,
                  branchId: lead.branchId,
                  leadId: lead.id,
                  userId: ev.userId,
                  eventType: ev.eventType,
                  title: ev.title,
                  description: ev.description,
                  actorName: ev.actorName,
                  actorRole: ev.actorRole,
                  status: "Completed",
                  createdAt: ev.createdAt,
                },
              });
            }
            stats.timelineEventsCreated++;
          } else {
            stats.duplicatesSkipped++;
          }
        }
      }
    });

    const summary = await prisma.$queryRawUnsafe(`
      SELECT
        (SELECT COUNT(*)::int FROM leads WHERE deleted_at IS NULL) AS total_leads,
        (SELECT COUNT(*)::int FROM leads WHERE deleted_at IS NULL AND assigned_user_id IS NOT NULL) AS assigned_leads,
        (SELECT COUNT(*)::int FROM lead_followups WHERE deleted_at IS NULL) AS total_followups,
        (SELECT COUNT(*)::int FROM lead_followups WHERE deleted_at IS NULL AND status = 'PENDING') AS pending_followups,
        (SELECT COUNT(*)::int FROM lead_followups WHERE deleted_at IS NULL AND status = 'COMPLETED') AS completed_followups,
        (SELECT COUNT(*)::int FROM counseling_sessions WHERE deleted_at IS NULL) AS total_counseling,
        (SELECT COUNT(*)::int FROM counseling_sessions WHERE deleted_at IS NULL AND status = 'COMPLETED') AS completed_counseling,
        (SELECT COUNT(*)::int FROM lead_timeline_events) AS timeline_events
    `);

    console.log("BACKFILL_STATS:", JSON.stringify(stats, null, 2));
    console.log("ASSIGNMENT_RECONCILIATION:", JSON.stringify(reconciliation, null, 2));
    console.log("POST_BACKFILL_DB_SUMMARY:", JSON.stringify(summary[0], null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

runBackfill().catch((e) => {
  console.error("BACKFILL_FAILED:", e);
  process.exit(1);
});
