import 'generated/checksheets.g.dart';
import 'auth/session.dart';
import 'models/finding.dart';
import 'models/inspection.dart';
import 'models/site_block.dart';
import 'sync/api_client.dart';
import 'sync/sync_service.dart';

/// The certifier the app runs as until real auth lands. Mirrors the server's
/// seeded user id 1 — IPS 21(4)(a) needs both the name and the occupation on
/// every photograph, so both live here, once.
class CurrentUser {
  static int id = 1;
  static String name = 'Bryan Wilson';
  static String occupation = 'Compliance certifier';
  static String authorisationNumber = 'TST100250';
  static String role = 'certifier';
  static bool get canDecide => role == 'certifier' || role == 'admin';
  // A peer reviewer reads the flagged jobs; the sheet is read-only for them.
  static bool get canRecord => role != 'viewer' && role != 'peer_reviewer';
  static bool get isPeerReviewer => role == 'peer_reviewer';
  static bool canAdminister = false;
  static bool get canManagePeople => canDecide || canAdminister;

  /// After login the server's description of the person replaces the
  /// defaults; the defaults only matter to a server not enforcing sign-in.
  static void apply(Session s) {
    id = s.userId;
    name = s.fullName;
    occupation = s.occupation;
    if (s.authorisationNumber != null) authorisationNumber = s.authorisationNumber!;
    role = s.role;
    canAdminister = s.canAdminister;
  }
}

/// Site block rows 10, 12 and 13 for the G2 Chiller job, from the workbook.
/// Used both when the job is first created and to backfill an older job.
const List<Map<String, dynamic>> g2Contacts = [
  {
    'name': 'Jesh Chandra',
    'role': 'Site manager',
    'phone': '0226787761',
    'email': 'jesh.chandra@argentaglobal.com',
    'isSiteManager': true,
  },
];

const List<Map<String, dynamic>> g2Substances = [
  {'name': 'Abamectin', 'hazardClass': '6.1B', 'quantity': 190, 'unit': 'kg'},
  {'name': 'Eprinomectin', 'hazardClass': '6.1C', 'quantity': 2500, 'unit': 'kg'},
  {'name': 'Ivermectin', 'hazardClass': '6.1B', 'quantity': 10, 'unit': 'kg'},
  {'name': 'Moxidectin', 'hazardClass': '6.1B', 'quantity': 120, 'unit': 'kg'},
];

/// Ids may arrive as numbers (PGlite) or strings (node-postgres int8). The
/// server now normalises them, but the app must not fall over if it meets an
/// older server or a different driver.
int toInt(Object? v) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  if (v is String) return int.parse(v);
  throw FormatException('expected an integer id, got ${v.runtimeType}: $v');
}

class ServerJob {
  final int jobId;
  final int hsLocationId;
  final int? inspectionId;
  final String stage;
  final String? classKey;
  final List<dynamic> findings;

  /// The full GET /api/jobs/:id payload — the site block, signatures and
  /// certificate are read from here.
  final Map<String, dynamic> raw;

  const ServerJob({
    required this.jobId,
    required this.hsLocationId,
    required this.inspectionId,
    required this.stage,
    required this.classKey,
    required this.findings,
    required this.raw,
  });

  Map<String, dynamic>? get inspection =>
      (raw['inspections'] as List?)?.isEmpty ?? true
          ? null
          : Map<String, dynamic>.from((raw['inspections'] as List).first as Map);

  /// Rows 2–14 of the sheet, from the job's client, site, location, contacts,
  /// substances and inspection.
  SiteBlock siteBlock() {
    final client = Map<String, dynamic>.from(raw['client'] as Map);
    final loc = Map<String, dynamic>.from(raw['location'] as Map);
    final contacts = ((raw['contacts'] as List?) ?? const []).cast<Map>();
    final manager = contacts.isEmpty ? null : Map<String, dynamic>.from(contacts.first);
    final subs = ((raw['substances'] as List?) ?? const []).cast<Map>();
    final insp = inspection;
    return SiteBlock(
      legalEntityName: client['legalName'] as String?,
      tradingAsName: client['tradingName'] as String?,
      siteAddress: loc['address'] as String?,
      postalAddress: client['postalAddress'] as String?,
      businessPhone: client['phone'] as String?,
      website: client['website'] as String?,
      nzbn: client['nzbn'] as String?,
      industry: client['industry'] as String?,
      managerName: manager?['name'] as String?,
      inspectionDate: insp?['inspected_at'] == null ? null : DateTime.tryParse('${insp!['inspected_at']}'),
      inspectionStatus: insp?['status'] as String?,
      directDial: manager?['phone'] as String?,
      substanceNames: subs.map((s) => '${s['name']}').toList(),
      hsLocation: [loc['name'], client['legalName'], loc['address']]
          .where((x) => x != null && '$x'.isNotEmpty)
          .join(' '),
      summary: loc['summary'] as String?,
    );
  }
}

/// Find the G2 Chiller job on the server, creating it on first run.
///
/// Idempotent: the demo can be reloaded any number of times and there is one
/// job. This is where a real job list will come from once there is more than
/// one client in the system.
Future<ServerJob> ensureG2Job(ApiClient api) async {
  final jobs = (await api.getJson('/api/jobs') as List).cast<Map<String, dynamic>>();
  Map<String, dynamic>? found;
  for (final j in jobs) {
    if (j['location'] == 'G2 Chiller') {
      found = j;
      break;
    }
  }

  int jobId;
  if (found != null) {
    jobId = toInt(found['id']);
  } else {
    final created = await api.postJson('/api/jobs', {
      'client': {
        'legalName': 'Argenta Manufacturing Limited',
        'tradingName': 'Argenta Manufacturing Limited',
        'nzbn': '9429033971360',
        'companiesNumber': '1846134',
        'postalAddress': 'PO Box 75340, Manurewa, Auckland, 2243 New Zealand',
        'phone': '64 9 2503100',
        'website': 'www.argentaglobal.com',
        'industry':
            'Argenta Manufacturing Limited is an animal health pharmaceutical manufacturer. The company '
            'produces a wide range of bespoke animal health products for both local and export markets.',
      },
      // Site block rows 10, 12 and 13, from the G2 Chiller workbook.
      'contacts': g2Contacts,
      'substances': g2Substances,
      'site': {'address': '2 Sterling Avenue, Manurewa East, Auckland 2102'},
      'location': {
        'name': 'G2 Chiller',
        'summary':
            'G2 Chiller is a dedicated storage area for Class 6.1B (320 kg) and Class 6.1C (2500 kg) '
            'used in veterinary medicine. At this site, these hazardous substances are kept closed and '
            'are stored in a temperature-controlled cool room.',
      },
      'classKey': 'class_6_8',
    }) as Map<String, dynamic>;
    jobId = toInt(created['jobId']);
  }

  var full = await api.getJson('/api/jobs/$jobId') as Map<String, dynamic>;

  // Jobs created before contacts and substances were captured render rows
  // 10–13 blank. Backfill is idempotent by name on the server, so this is
  // safe to attempt on every open.
  final noContacts = ((full['contacts'] as List?) ?? const []).isEmpty;
  final noSubstances = ((full['substances'] as List?) ?? const []).isEmpty;
  if (noContacts || noSubstances) {
    await api.postJson('/api/jobs/$jobId/site-block', {
      'contacts': g2Contacts,
      'substances': g2Substances,
    });
    full = await api.getJson('/api/jobs/$jobId') as Map<String, dynamic>;
  }

  final inspections = (full['inspections'] as List?) ?? const [];
  final loc = full['location'] as Map<String, dynamic>;
  return ServerJob(
    jobId: jobId,
    hsLocationId: toInt(loc['id']),
    inspectionId: inspections.isEmpty ? null : toInt((inspections.first as Map)['id']),
    stage: full['stage'] as String,
    classKey: full['class_key'] as String?,
    findings: (full['findings'] as List?) ?? const [],
    raw: full,
  );
}

/// The sheets a job's class calls for: the general sheet plus one class sheet.
List<ChecksheetTemplate> templatesFor(String? classKey) {
  final set = kSheetSetsByKey[classKey] ?? kSheetSetsByKey['class_6_8']!;
  return [for (final code in set.templates) kTemplatesByCode[code]!];
}

/// The sheets one job shows. Before its inspection is open: the class set.
/// After: only the sheets the inspection was opened on (its pins), in the
/// set's order, so a sheet added to the class later never reaches a job in
/// progress (17 Nov 2026, F2; the server refuses answers outside the pins).
/// An open inspection with no pins (older data) shows the class set without
/// the site plan tab, which arrived after pins did; the server refuses it there.
///
/// [pinnedSheets] is the job payload's `pinned_sheets` (24 Nov 2026, B5): for
/// a pin whose revision has been superseded, the sections and items it was
/// opened on. They replace the compiled ones, so the screen shows the wording
/// the answers are filed against, not a newer revision's.
List<ChecksheetTemplate> templatesForJob(String? classKey, List<String>? pinnedCodes,
    {bool open = false, List? pinnedSheets}) {
  if (pinnedCodes == null || pinnedCodes.isEmpty) {
    final all = templatesFor(classKey);
    return open ? [for (final t in all) if (t.code != 'site-plan') t] : all;
  }
  final set = (kSheetSetsByKey[classKey] ?? kSheetSetsByKey['class_6_8']!).templates;
  final ordered = [...set.where(pinnedCodes.contains), ...pinnedCodes.where((c) => !set.contains(c))];
  final known = [for (final code in ordered) ?kTemplatesByCode[code]];
  // Pins this build does not know at all (a newer server): never an empty sheet.
  if (known.isEmpty) return templatesForJob(classKey, null, open: true);
  final pinned = <String, ChecksheetTemplate>{};
  for (final p in pinnedSheets ?? const []) {
    final t = p is Map ? _pinnedTemplate(p) : null;
    if (t != null) pinned[t.code] = t;
  }
  return [for (final t in known) pinned[t.code] ?? t];
}

/// One `pinned_sheets` entry as a template: the compiled sheet nodes (title,
/// banner, declaration…) with the pinned sections and items. Null when the
/// code is unknown or the entry is not usable, so the compiled one stays.
ChecksheetTemplate? _pinnedTemplate(Map p) {
  final base = kTemplatesByCode['${p['code']}'];
  final rawSections = p['sections'];
  if (base == null || rawSections is! List || rawSections.isEmpty) return null;
  try {
    final sections = [
      for (final s in rawSections.cast<Map>())
        ChecksheetSection(
          ordinal: (s['ordinal'] as num).toInt(),
          number: s['number'] as String?,
          title: '${s['title']}',
          items: [
            for (final i in (s['items'] as List).cast<Map>())
              ChecksheetItem(
                ordinal: (i['ordinal'] as num).toInt(),
                number: i['number'] as String?,
                regulationRefs: [for (final r in (i['regulation_refs'] as List? ?? const [])) '$r'],
                regulationRefsByClass: i['regulation_refs_by_class'] is Map
                    ? {
                        for (final e in (i['regulation_refs_by_class'] as Map).entries)
                          '${e.key}': [for (final r in (e.value as List)) '$r'],
                      }
                    : null,
                regulationRaw: i['regulation_raw'] as String?,
                guidanceUrl: i['guidance_url'] as String?,
                action: '${i['action']}',
                records: '${i['records']}',
                evidenceRequired: i['evidence_required'] == true,
              ),
          ],
        ),
    ];
    if (sections.isEmpty) return null;
    return ChecksheetTemplate(
      code: base.code,
      title: base.title,
      psReference: base.psReference,
      classScope: base.classScope,
      revision: p['revision'] is num ? (p['revision'] as num).toInt() : base.revision,
      status: 'superseded',
      sheet: base.sheet,
      sheetByClass: base.sheetByClass,
      sections: sections,
    );
  } catch (_) {
    return null;
  }
}

/// location | handler | cylinder for a sheet set key.
String kindFor(String? classKey) => (kSheetSetsByKey[classKey] ?? kSheetSetsByKey['class_6_8']!).kind;


/// Read one job from the server into a ServerJob (the site block, signatures
/// and certificate come from the same payload).
Future<ServerJob> fetchJob(ApiClient api, int jobId) async {
  final full = await api.getJson('/api/jobs/$jobId') as Map<String, dynamic>;
  final inspections = (full['inspections'] as List?) ?? const [];
  final loc = full['location'] as Map<String, dynamic>;
  return ServerJob(
    jobId: jobId,
    hsLocationId: toInt(loc['id']),
    inspectionId: inspections.isEmpty ? null : toInt((inspections.first as Map)['id']),
    stage: full['stage'] as String,
    classKey: full['class_key'] as String?,
    findings: (full['findings'] as List?) ?? const [],
    raw: full,
  );
}

/// Open any job's inspection: build the local model from the payload, walk
/// the job to site_inspection if it is still ahead of it, open the inspection
/// on the server if needed, then hydrate. Works the same from a phone or a
/// laptop, which is what lets an inspection start on one and finish on the
/// other.
Future<Inspection> openInspectionForJob(ApiClient api, SyncService sync, int jobId) async {
  var job = await fetchJob(api, jobId);
  final client = Map<String, dynamic>.from(job.raw['client'] as Map);
  final loc = Map<String, dynamic>.from(job.raw['location'] as Map);

  // The demo job predates contacts and substances on the server; backfill
  // its site block once. Other jobs carry theirs from creation.
  if (loc['name'] == 'G2 Chiller' &&
      (((job.raw['contacts'] as List?) ?? const []).isEmpty ||
          ((job.raw['substances'] as List?) ?? const []).isEmpty)) {
    await api.postJson('/api/jobs/$jobId/site-block', {'contacts': g2Contacts, 'substances': g2Substances});
    job = await fetchJob(api, jobId);
  }

  final insp = Inspection(
    locationName: loc['name'] as String? ?? '',
    pcbuName: client['legalName'] as String? ?? '',
    siteAddress: loc['address'] as String? ?? '',
    certifierName: CurrentUser.name,
    classKey: job.classKey ?? 'class_6_8',
    // An inspection already open shows the sheets it was opened on.
    templates: templatesForJob(job.classKey ?? 'class_6_8', () {
      final inspections = (job.raw['inspections'] as List?) ?? const [];
      final codes = inspections.isEmpty ? null : (inspections.first as Map)['template_codes'] as List?;
      return codes?.map((c) => '$c').toList();
    }(),
        open: ((job.raw['inspections'] as List?) ?? const []).isNotEmpty,
        pinnedSheets: () {
          final inspections = (job.raw['inspections'] as List?) ?? const [];
          return inspections.isEmpty ? null : (inspections.first as Map)['pinned_sheets'] as List?;
        }()),
  )..jobId = job.jobId;

  // Opening the sheet from "Start site inspection" walks the job to stage 4.
  // Only someone who records may move it; a viewer just looks.
  const path = ['application', 'document_review', 'site_inspection'];
  if (CurrentUser.canRecord && (job.stage == 'enquiry' || job.stage == 'application' || job.stage == 'document_review')) {
    final start = job.stage == 'enquiry' ? 0 : path.indexOf(job.stage) + 1;
    for (final stage in path.sublist(start)) {
      await sync.outbox.enqueue('job.transition', {'jobId': job.jobId, 'toStage': stage, 'reason': 'Site inspection started from the check sheet'});
    }
    await sync.flush();
  }

  sync.track(insp);
  if (job.inspectionId != null) {
    insp.inspectionId = job.inspectionId;
  } else {
    await sync.openInspection(insp, jobId: job.jobId, hsLocationId: job.hsLocationId);
    // Opening decides which sections are out of scope; read them back so the
    // sheet hides them from its first frame.
    job = await fetchJob(api, jobId);
  }
  applyJobToInspection(insp, job);
  return insp;
}

/// Everything in a job payload that the inspection model shows: findings,
/// rows 2 to 14, the two signatures, the certificate decision. Used on first
/// open and on every pull, so a change made on another device lands here.
void applyJobToInspection(Inspection insp, ServerJob job, {Set<String> keepLocal = const {}, bool keepSubject = false}) {
  if (!keepSubject) {
    insp.hydrateSubject(
      ((job.raw['subject'] as Map?) ?? const {}).cast<String, dynamic>(),
      ((job.raw['units'] as List?) ?? const []).cast<Map>().map((u) => u.cast<String, dynamic>()).toList(),
    );
  }
  insp.excludedSections
    ..clear()
    ..addAll(((job.raw['excludedSections'] as List?) ?? const [])
        .cast<Map>()
        .where((x) => insp.inspectionId == null || toInt(x['inspection_id']) == insp.inspectionId)
        .map((x) => '${x['template_code']}/${toInt(x['section_ordinal'])}'));
  insp.hydrate(job.findings
      .cast<Map<String, dynamic>>()
      .where((f) => job.inspectionId == null || toInt(f['inspection_id']) == insp.inspectionId)
      .where((f) => !keepLocal.contains('${f['template_code']}/${f['section_ordinal']}/${f['item_ordinal']}'))
      .map((f) => HydratedFinding(
            templateCode: f['template_code'] as String,
            sectionOrdinal: toInt(f['section_ordinal']),
            itemOrdinal: toInt(f['item_ordinal']),
            status: FindingStatus.fromWire(f['status'] as String),
            comment: f['comment'] as String? ?? '',
            verificationMethod: f['verification_method'] as String? ?? '',
            failureReason: f['failure_reason'] as String? ?? '',
            generalComment: f['general_comment'] as String? ?? '',
            naReason: f['na_reason'] as String? ?? '',
            evidenceCount: f['evidence_count'] == null ? 0 : toInt(f['evidence_count']),
          )));

  final sb = job.siteBlock();
  insp.siteBlock = insp.kind != 'location'
      ? null
      : sb.inspectionDate != null
      ? sb
      : SiteBlock(
          legalEntityName: sb.legalEntityName,
          tradingAsName: sb.tradingAsName,
          siteAddress: sb.siteAddress,
          postalAddress: sb.postalAddress,
          businessPhone: sb.businessPhone,
          website: sb.website,
          nzbn: sb.nzbn,
          industry: sb.industry,
          managerName: sb.managerName,
          inspectionDate: insp.inspectedAt,
          inspectionStatus: 'in_progress',
          directDial: sb.directDial,
          substanceNames: sb.substanceNames,
          hsLocation: sb.hsLocation,
          summary: sb.summary,
        );
  final si = job.inspection;
  if (si != null) {
    insp.declarationSignedAt =
        si['declaration_signed_at'] == null ? null : DateTime.tryParse('${si['declaration_signed_at']}');
    // The name of whoever signed, from the server: never the person looking.
    insp.declarationSignedBy = si['declaration_signed_by'] == null ? null : '${si['declaration_signed_by_name'] ?? 'Compliance certifier'}';
    insp.scopeConfirmedAt =
        si['scope_confirmed_at'] == null ? null : DateTime.tryParse('${si['scope_confirmed_at']}');
    insp.scopeConfirmedBy = si['scope_confirmed_by'] == null ? null : '${si['scope_confirmed_by_name'] ?? 'Compliance certifier'}';
  }
  final cert = job.raw['certificate'];
  if (cert is Map) {
    insp.certificateDecision = cert['decision'] as String?;
    insp.requirementsNotMet = ((cert['requirements_not_met'] as List?) ?? const []).map((x) => '$x').toList();
    insp.conditions = ((cert['conditions'] as List?) ?? const []).map((x) => '$x').toList();
  }
}

/// Build the local inspection model for the G2 job, attach sync, and make
/// sure it exists on the server (opening it if needed), then hydrate the
/// findings the server already holds so state survives a reload.
Future<Inspection> openG2Inspection(ApiClient api, SyncService sync) async {
  final job = await ensureG2Job(api);
  return openInspectionForJob(api, sync, job.jobId);
}
