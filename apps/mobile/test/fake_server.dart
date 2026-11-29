// A fake apps/server for widget tests: answers the routes the app uses the
// way the real one does, and keeps enough state that a sync event changes
// what the next GET returns. Shared by the board, hub, sheet and login tests.

import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

class FakeServer {
  bool declared = false;
  String caStatus = 'open';
  String stage = 'final_validation';
  bool requireLogin = false;
  String? token;
  String role = 'certifier';
  final List<Map<String, dynamic>> sent = [];
  final List<Map<String, dynamic>> events = [];
  final List<Map<String, dynamic>> findings = [
    {
      'id': 11,
      'inspection_id': 3,
      'template_code': 'wks17-general',
      'section_ordinal': 4,
      'item_ordinal': 4,
      'status': 'non_compliant',
      'failure_reason': 'reg 2.6(3): no signage at the room entrance',
      'updated_at': '2026-09-09T00:00:00Z',
    },
    {
      'id': 12,
      'inspection_id': 3,
      'template_code': 'wks17-general',
      'section_ordinal': 1,
      'item_ordinal': 1,
      'status': 'compliant',
      'comment': 'Class 6.1B 310 kg and 6.1C 2510 kg exceed thresholds',
      'updated_at': '2026-09-09T00:00:00Z',
    },
  ];
  final List<Map<String, dynamic>> comms = [
    {
      'id': 1,
      'direction': 'outbound',
      'medium': 'email',
      'party': 'Jesh Chandra',
      'summary': 'Sent application form, required documents checklist, terms and fee estimate',
      'body': null,
      'occurred_at': '2026-09-02T00:00:00Z',
    },
  ];

  Map<String, dynamic> get client => {
        'id': 1,
        'legalName': 'Argenta Manufacturing Limited',
        'tradingName': 'Argenta Manufacturing Limited',
        'postalAddress': 'PO Box 75340, Manurewa',
        'phone': '64 9 2503100',
        'website': 'www.argentaglobal.com',
        'nzbn': '9429033971360',
      };

  /// Which sheet set the job uses; the board and job carry its kind.
  String classKey = 'class_6_8';
  /// When set, a job.purge is refused with this clause (as the server would).
  String? rejectPurgeWith;
  String get kind => switch (classKey) { 'handler_6' => 'handler', 'cylinder_fern' || 'cylinder_un' => 'cylinder', _ => 'location' };

  Map<String, dynamic> get location => {'id': 1, 'name': 'G2 Chiller', 'address': '2 Sterling Avenue, Manurewa East, Auckland 2102', 'summary': 'Cool room', 'siteId': 1, 'place': sitePlace};

  /// A server with nothing on it yet.
  bool noJobs = false;

  /// Refuse the next interest.declare with this clause (null: accept).
  String? rejectDeclareWith;

  /// Further jobs for the clients board: other clients, or a second job
  /// under client 1. Each row as /api/jobs returns it (see [row]).
  final List<Map<String, dynamic>> extraJobs = [];

  /// Client ids archived through a client.archive event.
  final Set<int> archivedClients = {};

  /// Refuse every client.archive with this reason (null: accept).
  String? rejectArchiveWith;

  /// The network is down for POST /api/sync: the request fails before it
  /// reaches the server, so the events stay queued on the device.
  bool syncOffline = false;

  /// The certificate once issued through POST /api/jobs/7/certificate (null:
  /// not issued), and the bodies that route received.
  Map<String, dynamic>? certificate;
  final List<Map<String, dynamic>> issued = [];

  /// No reminders on the dashboard (the empty state of Needs attention).
  bool noReminders = false;

  /// Further dashboard reminders, shaped as /api/dashboard returns them.
  final List<Map<String, dynamic>> extraReminders = [];

  /// GET /api/insights: the body served, the ?class= of each request, and a
  /// status to refuse with (the Overview hides itself on an error).
  Map<String, dynamic> insights = {
    'classKey': null,
    'totals': {'activeJobs': 4, 'waitingOnClient': 1, 'inForce': 6, 'renewalsDue': 2, 'openNonCompliances': 5, 'overdueActions': 1},
    'stages': [
      {'stage': 'site_inspection', 'n': 2},
      {'stage': 'gap_closure', 'n': 1},
      {'stage': 'final_validation', 'n': 1},
    ],
    'renewals': [
      for (var i = 0; i < 12; i++) {'month': '2027-${(i + 1).toString().padLeft(2, '0')}', 'n': i == 1 ? 2 : (i == 4 ? 1 : (i == 9 ? 3 : 0))},
    ],
    'issued': [
      for (var i = 0; i < 12; i++) {'month': '2026-${(i + 1).toString().padLeft(2, '0')}', 'granted': i % 3 == 0 ? 1 : 0, 'conditional': i == 10 ? 2 : 0, 'refused': i == 11 ? 1 : 0},
    ],
    'fails': {
      'inspections': 8,
      'sections': [
        {'template': 'wks17-general', 'ordinal': 4, 'title': 'Signage', 'n': 5, 'of': 8},
        {'template': 'wks17-general', 'ordinal': 6, 'title': 'Emergency response plans (ERP)', 'n': 3, 'of': 8},
      ],
    },
  };
  final List<String?> insightsQueries = [];

  /// Renewals (Phase 5): starts asked for, and the renewal under way.
  int renewCalls = 0;
  int? renewalJobId;

  /// The maximum quantities job 7 must state (quantity limits); null: none.
  Map<String, dynamic>? quantities;

  // ── the map (Phase 2) ─────────────────────────────────────────────────────
  /// Where job 7's address is on the map (null: not placed).
  Map<String, dynamic>? sitePlace;

  /// GET /api/places: one placed site, one not placed.
  List<Map<String, dynamic>> places = [
    {
      'key': '2|1 wharf road', 'clientId': 2, 'clientName': 'Harbour Chemicals', 'address': '1 Wharf Road, Napier', 'siteId': 2,
      'place': {'lat': -39.48, 'lon': 176.91, 'region': "Hawke's Bay", 'source': 'lookup'},
      'state': 'renewal_due',
      'locations': [
        {'name': 'Dangerous goods store', 'jobId': 8, 'stage': 'monitoring', 'state': 'renewal_due'},
        {'name': 'Tank farm', 'jobId': 9, 'stage': 'site_inspection', 'state': 'in_progress'},
      ],
      'jobs': [
        {'jobId': 8, 'location': 'Dangerous goods store', 'stage': 'monitoring', 'state': 'renewal_due', 'inForce': true, 'renewalDue': true, 'openNc': false},
        {'jobId': 9, 'location': 'Tank farm', 'stage': 'site_inspection', 'state': 'in_progress', 'inForce': false, 'renewalDue': false, 'openNc': true},
      ],
    },
    {
      'key': '1|2 sterling avenue, manurewa east, auckland 2102', 'clientId': 1, 'clientName': 'Argenta Manufacturing Limited',
      'address': '2 Sterling Avenue, Manurewa East, Auckland 2102', 'siteId': 1, 'place': null, 'state': 'in_progress',
      'locations': [
        {'name': 'G2 Chiller', 'jobId': 7, 'stage': 'site_inspection', 'state': 'in_progress'},
      ],
      'jobs': [
        {'jobId': 7, 'location': 'G2 Chiller', 'stage': 'site_inspection', 'state': 'in_progress', 'inForce': false, 'renewalDue': false, 'openNc': true},
      ],
    },
  ];
  final List<String?> placesQueries = [];
  int placesStatus = 200;

  /// POST /api/geocode: what the lookup finds, whether it is switched on, and each request.
  List<Map<String, dynamic>> geocodeCandidates = [
    {'lat': -37.0021, 'lon': 174.8943, 'region': 'Auckland', 'label': '2 Sterling Avenue, Manurewa East, Auckland'},
  ];
  bool geocodeEnabled = true;
  bool geocodeFailed = false;
  int geocodeStatus = 200;
  final List<Map<String, dynamic>> geocodeRequests = [];
  /// 200: every board test runs with the Overview on the page, as users see it
  /// (adviser 29 Nov, 4).
  int insightsStatus = 200;

  /// Sections the job does not assess (scope choices not picked, or work
  /// outside the authorisation), as GET /api/jobs/:id reports them.
  final List<Map<String, dynamic>> excludedSections = [];

  /// When true, class_2_3 is authorised and offers scope choices (19 Oct 2026).
  bool class23WithChoices = false;

  // ── evidence ──────────────────────────────────────────────────────────────
  /// Evidence rows as GET /api/jobs/:id returns them.
  final List<Map<String, dynamic>> evidence = [];

  /// 'server' (disk: bytes POSTed here) or 'direct' (Blob/Spaces: PUT to storage).
  String evidenceMode = 'server';

  /// The job's document ticket (?t=), as the server hands it out (17 Nov 2026).
  String? docTicket;

  /// Bytes as they reached the server route or the storage PUT, by key.
  final Map<String, List<int>> stored = {};

  /// Headers each storage PUT carried (must not include our session token).
  final List<Map<String, String>> storagePutHeaders = [];

  // ── peer review and conditions (phase 2, package B) ───────────────────────
  /// Job 7 is flagged for a reg 17.91 peer review.
  bool peerReviewRequired = false;

  /// Peer review decisions and comments as GET /api/jobs/:id returns them.
  final List<Map<String, dynamic>> peerReviews = [];
  final List<Map<String, dynamic>> peerReviewComments = [];

  /// Force a state the fake cannot work out (e.g. 'lapsed'); null: derived.
  String? peerReviewStateOverride;

  /// certificate_condition rows of the issued certificate.
  final List<Map<String, dynamic>> conditions = [];

  /// The signed-in person manages people without deciding.
  bool canAdminister = false;

  String get peerReviewState => peerReviewStateOverride ??
      (!peerReviewRequired
          ? 'not_required'
          : peerReviews.isEmpty
              ? 'not_requested'
              : peerReviews.last['decision'] as String);

  Map<String, dynamic> peerReviewPayload() => {
        'peerReviewRequired': peerReviewRequired,
        'peerReviewState': peerReviewState,
        'peerReviews': peerReviews,
        'peerReviewComments': peerReviewComments,
        'conditions': conditions,
        'holderAuthorisationNumber': 'TST100250',
        if (quantities != null) 'quantities': quantities,
        if (renewalJobId != null) 'renewalJobId': renewalJobId,
      };

  String get _signedInName => switch (role) {
        'certifier' => 'Bryan Wilson',
        'peer_reviewer' => 'Peer Reviewer',
        _ => 'Document reviewer',
      };

  /// The phase 2 events; true when [type] was one of them.
  bool _applyReview(String type, Map<String, dynamic> p) {
    switch (type) {
      case 'peer_review.comment':
        peerReviewComments.add({'id': peerReviewComments.length + 1, 'body': p['body'], 'author_name': _signedInName, 'author_role': role, 'created_at': '2026-10-20T00:00:00Z'});
      case 'peer_review.decide':
        peerReviewStateOverride = null;
        peerReviews.add({'id': peerReviews.length + 1, 'decision': p['decision'], 'comment': p['comment'], 'reviewer_name': _signedInName, 'decided_at': '2026-10-20T00:00:00Z', 'current': true});
      case 'job.peer_review_required':
        peerReviewRequired = p['required'] == true;
      case 'condition.verify':
        final c = conditions.firstWhere((x) => x['id'] == p['conditionId']);
        c['verified_at'] = '2026-10-20T00:00:00Z';
        c['verified_by_name'] = _signedInName;
        c['verification_note'] = p['note'];
      default:
        return false;
    }
    return true;
  }

  /// A board row for another job, shaped like the real /api/jobs row.
  static Map<String, dynamic> row(int id, int clientId, String client, String location,
          {String stage = 'site_inspection', String? address, String? lastActivity}) =>
      {
        'id': id,
        'stage': stage,
        'class_key': 'class_6_8',
        'kind': 'location',
        'subject': <String, dynamic>{},
        'opened_at': '2026-09-01T00:00:00Z',
        'client_id': clientId,
        'client_archived': false,
        'client': client,
        'trading_name': null,
        'location': location,
        'address': address ?? '1 Test Road',
        'inspection_id': null,
        'inspected_at': null,
        'item_total': 0,
        'assessed': 0,
        'non_compliant': 0,
        'certificate_decision': null,
        'last_activity': lastActivity ?? '2026-09-05T00:00:00Z',
      };

  /// /api/jobs: archived clients only with ?archived=1, never otherwise.
  List<Map<String, dynamic>> board({bool archived = false}) => [
        ..._allJobs().where((j) => archivedClients.contains(j['client_id']) == archived)
            .map((j) => {...j, 'client_archived': archived}),
      ];

  List<Map<String, dynamic>> _allJobs() => noJobs ? [] : [
        {
          'id': 7,
          'client_id': 1,
          'client_archived': false,
          'stage': stage,
          'class_key': classKey,
          'kind': kind,
          'subject': subject,
          'opened_at': '2026-09-01T00:00:00Z',
          'client': client['legalName'],
          'trading_name': client['tradingName'],
          'location': location['name'],
          'address': location['address'],
          'inspection_id': 3,
          'inspected_at': '2026-09-09T00:00:00Z',
          'item_total': 54,
          'assessed': findings.where((f) => f['status'] != 'pending').length,
          'non_compliant': findings.where((f) => f['status'] == 'non_compliant').length,
          'certificate_decision': null,
          'last_activity': '2026-09-09T00:00:00Z',
        },
        ...extraJobs,
      ];

  /// People as the server lists them.
  final List<Map<String, dynamic>> users = [
    {'id': 1, 'fullName': 'Bryan Wilson', 'occupation': 'Compliance certifier', 'email': 'compliancecertifier@assuresafety.co.nz', 'role': 'certifier', 'authorisationNumber': 'TST100250', 'active': true, 'hasPasscode': true, 'isCertificateHolder': true},
    {'id': 2, 'fullName': 'Document reviewer', 'occupation': 'Compliance reviewer', 'email': 'reviewer@assuresafety.co.nz', 'role': 'reviewer', 'active': true, 'hasPasscode': false},
  ];
  final List<Map<String, dynamic>> passcodesSet = [];
  final List<Map<String, dynamic>> patches = [];
  final List<String> requests = [];

  /// Bodies posted to /api/jobs, in order.
  final List<Map<String, dynamic>> created = [];

  /// Substance rows as the server returns them (the G2 job's one by default).
  final List<Map<String, dynamic>> substances = [
    {'id': 1, 'name': 'Abamectin', 'hazard_class': '6.1B'},
  ];

  /// Subject and units as the server keeps them (form sheets).
  final Map<String, dynamic> subject = {};
  final List<Map<String, dynamic>> units = [];

  Map<String, dynamic> job() => {
        ...peerReviewPayload(),
        'doc_ticket': ?docTicket,
        'id': 7,
        'stage': stage,
        'class_key': classKey,
        'kind': kind,
        'subject': subject,
        'units': units,
        'substances': substances,
        'client': client,
        'location': location,
        'inspections': [
          // Opened before the site plan tab: the general and class sheets only.
          {'id': 3, 'inspected_at': '2026-09-09T00:00:00Z', 'status': 'in_progress', 'template_codes': ['wks17-class-6-1a-6-1b-6-1c-8-2a-8', 'wks17-general']}
        ],
        'findings': findings,
        'excludedSections': excludedSections,
        'correctiveActions': [
          {
            'id': 1,
            'finding_id': 11,
            'severity': 'major',
            'description': 'Install compliant signage',
            'due_date': '2026-10-01',
            'status': caStatus,
            'reverified_by': caStatus == 'verified' ? 1 : null,
            'reverified_at': caStatus == 'verified' ? '2026-09-10T00:00:00Z' : null,
          },
        ],
        'transitions': [
          {'from_stage': 'enquiry', 'to_stage': 'application', 'occurred_at': '2026-09-01T00:00:00Z'},
          {'from_stage': 'compliance_evaluation', 'to_stage': 'final_validation', 'occurred_at': '2026-09-09T00:00:00Z', 'reason': 'All actions verified'},
        ],
        'interestDeclarations': declared ? [{'conflict_found': false}] : [],
        'certificate': certificate,
        'retention': null,
        'contacts': [
          {'id': 1, 'name': 'Jesh Chandra', 'role': 'Site manager', 'phone': '0226787761', 'email': 'jesh@argenta.example', 'is_site_manager': true}
        ],
        'allowedNext': stage == 'document_review'
            ? ['rfi', 'site_inspection']
            : stage == 'site_inspection'
                ? ['compliance_evaluation']
                : ['gap_closure', 'site_inspection', 'certificate_issued'],
        'communications': comms,
        'evidence': evidence,
        'events': [
          for (final e in events.reversed)
            {
              'type': e['type'],
              'payload': e['payload'],
              'occurred_at': '2026-09-10T00:00:00Z',
              'outcome': 'applied',
              'reject_clause': null,
              'user_name': role == 'certifier' ? 'Bryan Wilson' : 'Document reviewer',
              'user_role': role,
            },
          {
            'type': 'inspection.sign',
            'payload': {'inspectionId': 3, 'which': 'declaration'},
            'occurred_at': '2026-09-09T00:00:00Z',
            'outcome': 'applied',
            'reject_clause': null,
            'user_name': 'Bryan Wilson',
            'user_role': 'certifier',
          },
          {
            'type': 'inspection.sign',
            'payload': {'inspectionId': 3, 'which': 'declaration'},
            'occurred_at': '2026-09-08T00:00:00Z',
            'outcome': 'rejected',
            'reject_clause': 'Role',
            'user_name': 'Document reviewer',
            'user_role': 'reviewer',
          },
        ],
      };

  Map<String, dynamic> dashboard() => {
        'reminders': noReminders ? [] : [
          {'kind': 'action', 'jobId': 7, 'client': client['legalName'], 'location': location['name'], 'when': '2026-09-15', 'text': 'Corrective action due 2026-09-15: Install compliant signage'},
          ...extraReminders,
        ],
        'activity': [
          {'type': 'inspection.sign', 'occurred_at': '2026-09-09T00:00:00Z', 'payload': {'inspectionId': 3, 'which': 'declaration'}, 'user_name': 'Bryan Wilson', 'job_id': 7, 'client': client['legalName'], 'location': location['name']},
          {'type': 'finding.upsert', 'occurred_at': '2026-09-09T00:00:00Z', 'payload': {'sectionOrdinal': 4, 'itemOrdinal': 4, 'status': 'non_compliant'}, 'user_name': 'Document reviewer', 'job_id': 7, 'client': client['legalName'], 'location': location['name']},
        ],
        'mailConfigured': false,
      };

  Map<String, dynamic> sheetSets() => {
        'sets': [
          {'key': 'class_6_8', 'kind': 'location', 'name': 'Location: classes 6 or 8', 'templates': ['wks17-general', 'wks17-class-6-1a-6-1b-6-1c-8-2a-8'], 'authorised': true, 'authorisationEntry': {'regulation': 'Regulation 13.38'}},
          {'key': 'class_2_3', 'name': 'Location: classes 2 and 3.1', 'templates': ['wks17-general', 'wks17-class-2-and-3-1-substances'],
           'authorised': class23WithChoices, 'authorisationEntry': null,
           if (class23WithChoices) 'choices': [
             {'key': '2_1_1_gases', 'label': 'Class 2.1.1 gases'},
             {'key': '3_1_cabinet', 'label': 'Class 3.1: packages in cabinets'},
           ]},
          {'key': 'class_3_2_4', 'kind': 'location', 'name': 'Location: classes 3.2 and 4', 'templates': ['wks17-general', 'wks17-class-3-2-and-4'], 'authorised': true, 'authorisationEntry': {'regulation': 'Regulation 10.36'}},
          {'key': 'handler_6', 'kind': 'handler', 'name': 'Certified handler: class 6', 'templates': ['ch-class-6-handler-assessment'], 'authorised': true, 'authorisationEntry': {'regulation': 'Regulation 4.1'}},
          {'key': 'cylinder_fern', 'kind': 'cylinder', 'name': 'Cylinder importation: fire extinguishers (FERN)', 'templates': ['ci-cylinder-importation-fern'], 'authorised': true, 'authorisationEntry': {'regulation': 'Regulation 15.16'}},
          {'key': 'scs_process_containers', 'kind': 'container', 'name': 'Stationary container system: process container',
           'templates': ['scs-process-containers', 'site-plan'], 'authorised': true, 'authorisationEntry': {'regulation': 'Regulation 17.91(2)(e)'},
           'peerReview': 'always', 'choicesExclusive': true,
           'choices': [
             {'key': 'from_2006', 'label': 'Installed on or after 1 July 2006'},
             {'key': 'pre_2006', 'label': 'Pre-2006 (existing) system'},
           ]},
        ],
        'planned': [],
        'certifier': {'number': 'TST100250'},
      };

  /// Issuance-check warnings (not blockers), e.g. evidence not yet accepted.
  final List<Map<String, dynamic>> checkWarnings = [];

  Map<String, dynamic> check() => {
        'warnings': checkWarnings,
        'canGrant': false,
        'canIssueConditional': declared,
        'unresolvedNonCompliances': caStatus == 'verified' ? 0 : 1,
        'blockers': declared
            ? []
            : [
                {'clause': 'IPS 23(1)', 'reason': 'no interest declaration recorded for job 7'}
              ],
      };

  void _apply(Map<String, dynamic> e) {
    events.add(e);
    final p = (e['payload'] as Map).cast<String, dynamic>();
    if (_applyReview(e['type'] as String, p)) return;
    switch (e['type']) {
      case 'interest.declare':
        declared = true;
      case 'corrective_action.update':
        caStatus = p['status'] as String;
      case 'communication.record':
        comms.add({...p, 'id': comms.length + 1, 'occurred_at': '2026-09-10T00:00:00Z'});
      case 'job.transition':
        stage = p['toStage'] as String;
      case 'site.place':
        final at = {'lat': p['lat'], 'lon': p['lon'], 'region': p['region'], 'source': p['source']};
        if (p['siteId'] == 1) sitePlace = at;
        for (final x in places) {
          if (x['siteId'] == p['siteId']) x['place'] = at;
        }
      case 'client.archive':
        final id = p['clientId'] as int;
        p['archived'] == false ? archivedClients.remove(id) : archivedClients.add(id);
      case 'job.subject.set':
        subject.addAll((p['fields'] as Map).cast<String, dynamic>());
      case 'job.unit.upsert':
        final ord = p['ordinal'] as int;
        while (units.length < ord) {
          units.add({'ordinal': units.length + 1, 'fields': <String, dynamic>{}});
        }
        (units[ord - 1]['fields'] as Map).addAll((p['fields'] as Map? ?? const {}).cast<String, dynamic>());
      case 'evidence.attach':
        final f = findings.where((x) =>
            x['template_code'] == p['templateCode'] &&
            x['section_ordinal'] == p['sectionOrdinal'] &&
            x['item_ordinal'] == p['itemOrdinal']);
        // A new version (supersedesId): the old row stays, no longer current.
        final prior = evidence.where((x) => x['id'] == p['supersedesId']).firstOrNull;
        prior?['current'] = false;
        evidence.add({
          'id': 500 + evidence.length,
          'finding_id': prior != null ? prior['finding_id'] : (f.isEmpty ? null : f.first['id']),
          'kind': p['kind'] ?? 'photo',
          'sha256': p['sha256'],
          'storage_key': p['storageKey'],
          'original_name': p['originalName'],
          'mime': p['mime'],
          'bytes': p['bytes'],
          'captured_by_name': p['capturedByName'],
          'captured_at': p['capturedAt'],
          'version': prior == null ? 1 : (prior['version'] as int? ?? 1) + 1,
          'supersedes_id': prior?['id'],
          'uploaded_by_name': p['capturedByName'],
          'uploaded_at': '2026-10-20T01:00:00Z',
          'review_state': 'submitted',
          'current': true,
        });
      case 'evidence.review':
        final row = evidence.firstWhere((x) => x['id'] == p['evidenceId']);
        row['review_state'] = p['state'];
        row['review_note'] = p['note'];
        row['reviewed_by_name'] = 'Reviewer On Test';
        row['reviewed_at'] = '2026-10-20T02:00:00Z';
      case 'job.unit.remove':
        units.removeWhere((u) => u['ordinal'] == p['ordinal']);
      case 'finding.upsert':
        String key(Map<String, dynamic> f) => '${f['template_code']}/${f['section_ordinal']}/${f['item_ordinal']}';
        final k = '${p['templateCode']}/${p['sectionOrdinal']}/${p['itemOrdinal']}';
        findings.removeWhere((f) => key(f) == k);
        findings.add({
          'id': 100 + findings.length,
          'inspection_id': 3,
          'template_code': p['templateCode'],
          'section_ordinal': p['sectionOrdinal'],
          'item_ordinal': p['itemOrdinal'],
          'status': p['status'],
          'comment': p['comment'],
          'verification_method': p['verificationMethod'],
          'failure_reason': p['failureReason'],
          'general_comment': p['generalComment'],
          'na_reason': p['naReason'],
          'updated_at': '2026-09-10T00:00:00Z',
        });
    }
  }

  http.Client client_() => MockClient((req) async {
        final path = req.url.path;
        requests.add('${req.method} $path');
        if (path == '/api/auth/login') {
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          if (b['passcode'] != 'chiller-2026') {
            return http.Response(jsonEncode({'error': 'email or passcode not recognised'}), 401);
          }
          token = 'tok-123';
          return http.Response(
              jsonEncode({
                'token': token,
                'expiresAt': '2026-10-10T00:00:00Z',
                'user': {'id': 1, 'fullName': role == 'certifier' ? 'Bryan Wilson' : 'Document reviewer', 'occupation': 'Compliance certifier', 'email': b['email'], 'authorisationNumber': 'TST100250', 'role': role},
              }),
              200);
        }
        if (path == '/api/auth/logout') return http.Response('{"ok":true}', 200);
        if (path == '/api/health') return http.Response('{"ok":true}', 200);
        // Object storage, for a direct (presigned) upload.
        if (req.url.host == 'storage.invalid' && req.method == 'PUT') {
          storagePutHeaders.add(req.headers);
          stored[req.url.pathSegments.last] = req.bodyBytes;
          return http.Response('{}', 200);
        }
        if (requireLogin && req.headers['authorization'] != 'Bearer $token') {
          return http.Response('{"error":"login required"}', 401);
        }
        if (path == '/api/jobs' && req.method == 'GET') {
          return http.Response(jsonEncode(board(archived: req.url.queryParameters['archived'] == '1')), 200);
        }
        if (path == '/api/users' && req.method == 'GET') {
          if (role != 'certifier' && !canAdminister) return http.Response('{"error":"managing people needs a compliance certifier","clause":"Role"}', 403);
          return http.Response(jsonEncode(users), 200);
        }
        if (path == '/api/users' && req.method == 'POST') {
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          if ((b['passcode'] as String? ?? '').length < 6) return http.Response('{"error":"a passcode of at least 6 characters is required"}', 400);
          final u = {'id': users.length + 1, ...b, 'email': (b['email'] as String).toLowerCase(), 'active': true, 'hasPasscode': true}..remove('passcode');
          users.add(u);
          return http.Response(jsonEncode(u), 201);
        }
        final pm = RegExp(r'^/api/users/(\d+)/passcode$').firstMatch(path);
        if (pm != null && req.method == 'POST') {
          passcodesSet.add({'id': int.parse(pm.group(1)!), ...jsonDecode(req.body) as Map<String, dynamic>});
          return http.Response('{"ok":true}', 200);
        }
        final um = RegExp(r'^/api/users/(\d+)$').firstMatch(path);
        if (um != null && req.method == 'PATCH') {
          final u = users.firstWhere((x) => x['id'] == int.parse(um.group(1)!));
          patches.add(jsonDecode(req.body) as Map<String, dynamic>);
          u.addAll(jsonDecode(req.body) as Map<String, dynamic>);
          return http.Response(jsonEncode(u), 200);
        }
        if (path == '/api/jobs' && req.method == 'POST') {
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          // As apps/server (30 Oct 2026): the check sheet set is a choice.
          if (b['classKey'] == null) {
            return http.Response('{"error":"classKey is required: choose which check sheets this job uses"}', 400);
          }
          created.add(b);
          for (final x in (b['substances'] as List?) ?? const []) {
            substances.add({'name': x['name'], 'hazard_class': x['hazardClass'], 'lifecycles': x['lifecycles']});
          }
          return http.Response(jsonEncode({'jobId': 7, 'clientId': 1, 'siteId': 1, 'hsLocationId': 1, 'stage': 'enquiry'}), 201);
        }
        if (path == '/api/jobs/7') return http.Response(jsonEncode(job()), 200);
        if (path == '/api/jobs/7/issuance-check') return http.Response(jsonEncode(check()), 200);
        if (path == '/api/jobs/7/site-block') return http.Response('{"ok":true}', 200);
        if (path == '/api/dashboard') return http.Response(jsonEncode(dashboard()), 200);
        if (path == '/api/insights') {
          insightsQueries.add(req.url.queryParameters['class']);
          if (insightsStatus != 200) return http.Response('{"error":"refused"}', insightsStatus);
          return http.Response(jsonEncode(insights), 200);
        }
        if (path == '/api/places') {
          placesQueries.add(req.url.queryParameters['class']);
          if (placesStatus != 200) return http.Response('{"error":"refused"}', placesStatus);
          return http.Response(jsonEncode({'classKey': req.url.queryParameters['class'], 'places': noJobs ? [] : places}), 200);
        }
        if (path == '/api/geocode' && req.method == 'POST') {
          geocodeRequests.add(jsonDecode(req.body) as Map<String, dynamic>);
          if (geocodeStatus != 200) return http.Response('{"error":"down"}', geocodeStatus);
          return http.Response(jsonEncode({'enabled': geocodeEnabled, if (geocodeFailed) 'failed': true, 'candidates': geocodeEnabled ? geocodeCandidates : []}), 200);
        }
        if (path == '/api/sheet-sets') return http.Response(jsonEncode(sheetSets()), 200);
        if (path == '/api/jobs/7/renew' && req.method == 'POST') {
          renewCalls++;
          return http.Response(jsonEncode({'jobId': 7, 'existing': false}), 201);
        }
        if (path == '/api/jobs/7/send') {
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          sent.add(b);
          comms.add({'id': comms.length + 1, 'direction': 'outbound', 'medium': 'email', 'party': b['to'], 'summary': 'Prepared the ${b['document'] == 'certificate' ? 'certificate' : 'non-compliance report'} for ${b['to']} (email not sent: SMTP_URL not configured)', 'occurred_at': '2026-09-10T00:00:00Z'});
          return http.Response(jsonEncode({'sent': false, 'reason': 'SMTP_URL not configured', 'summary': 'Prepared for ${b['to']}'}), 200);
        }
        if (path == '/api/evidence/upload-url' && req.method == 'POST') {
          if (role == 'viewer') return http.Response('{"error":"a viewer cannot upload evidence","clause":"Role"}', 403);
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          final ext = switch (b['mime']) { 'application/pdf' => 'pdf', 'image/png' => 'png', 'image/jpeg' => 'jpg', _ => null };
          if (ext == null) return http.Response('{"error":"not accepted as evidence"}', 415);
          final key = '${b['sha256']}.$ext';
          // Already stored (same bytes from another device): no PUT URL.
          if (stored.containsKey(key) && evidenceMode == 'direct') {
            return http.Response(jsonEncode({'mode': 'exists', 'storageKey': 'evidence/$key'}), 200);
          }
          return http.Response(
              jsonEncode(evidenceMode == 'direct'
                  ? {
                      'mode': 'direct',
                      'method': 'PUT',
                      'url': 'https://storage.invalid/evidence/$key?sig=1',
                      'headers': {'x-content-type': b['mime']},
                      'storageKey': 'evidence/$key',
                    }
                  : {
                      'mode': 'server',
                      'method': 'POST',
                      'url': '/api/evidence/upload',
                      'headers': {'content-type': b['mime'], 'x-sha256': b['sha256']},
                      'storageKey': key,
                    }),
              200);
        }
        if (path == '/api/evidence/upload' && req.method == 'POST') {
          final sha = req.headers['x-sha256']!;
          final ext = req.headers['content-type'] == 'application/pdf' ? 'pdf' : 'jpg';
          stored['$sha.$ext'] = req.bodyBytes;
          return http.Response(
              jsonEncode({'sha256': sha, 'bytes': req.bodyBytes.length, 'mime': req.headers['content-type'], 'storageKey': '$sha.$ext', 'url': null, 'backend': 'disk'}),
              201);
        }
        if (path == '/api/evidence/confirm' && req.method == 'POST') {
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          final key = (b['storageKey'] as String).replaceFirst('evidence/', '');
          if (!stored.containsKey(key)) return http.Response('{"error":"nothing has been uploaded under that key"}', 404);
          return http.Response(
              jsonEncode({'sha256': b['sha256'], 'bytes': stored[key]!.length, 'mime': b['mime'], 'storageKey': b['storageKey'], 'url': null, 'backend': 'fake-direct'}),
              201);
        }
        final lm = RegExp(r'^/api/evidence/([0-9a-f]{64}\.[a-z]+)/link$').firstMatch(path);
        if (lm != null && req.method == 'GET') {
          return http.Response(
              jsonEncode(evidenceMode == 'direct'
                  ? {'url': 'https://storage.invalid/evidence/${lm.group(1)}?sig=get', 'expiresAt': '2026-10-19T00:10:00Z'}
                  : {'url': '/api/evidence/${lm.group(1)}', 'expiresAt': null}),
              200);
        }
        if (path == '/api/jobs/7/certificate' && req.method == 'POST') {
          final b = jsonDecode(req.body) as Map<String, dynamic>;
          issued.add(b);
          certificate = {
            'id': 1,
            'decision': b['decision'],
            'certificate_number': b['certificateNumber'],
            'issue_date': b['issueDate'],
            'in_force_date': b['issueDate'],
            'expiry_date': b['expiryDate'],
            'conditions': b['conditions'] ?? [],
            'requirements_not_met': b['requirementsNotMet'] ?? [],
          };
          stage = 'certificate_issued';
          return http.Response(jsonEncode({'certificateId': 1}), 201);
        }
        if (path == '/api/sync' && syncOffline) {
          throw http.ClientException('Failed host lookup: fake.test');
        }
        if (path == '/api/sync') {
          final body = jsonDecode(req.body) as Map<String, dynamic>;
          final applied = <Map<String, dynamic>>[];
          final rejected = <Map<String, dynamic>>[];
          for (final e in (body['events'] as List).cast<Map<String, dynamic>>()) {
            if (e['type'] == 'client.archive' && rejectArchiveWith != null) {
              rejected.add({'id': e['id'], 'type': e['type'], 'clause': 'Role', 'reason': rejectArchiveWith});
              continue;
            }
            if (e['type'] == 'evidence.review' && !const {'reviewer', 'admin', 'certifier'}.contains(role)) {
              rejected.add({'id': e['id'], 'type': e['type'], 'clause': 'Role', 'reason': 'reviewing evidence needs a reviewer'});
              continue;
            }
            if (e['type'] == 'job.purge' && rejectPurgeWith != null) {
              rejected.add({'id': e['id'], 'type': e['type'], 'clause': rejectPurgeWith, 'reason': 'job 7 has a certificate: a job with a certificate cannot be deleted'});
              continue;
            }
            if (e['type'] == 'interest.declare' && rejectDeclareWith != null) {
              rejected.add({'id': e['id'], 'type': e['type'], 'clause': rejectDeclareWith, 'reason': 'refused for the test'});
              rejectDeclareWith = null;
              continue;
            }
            _apply(e);
            applied.add({'id': e['id'], 'result': e['type'] == 'inspection.open' ? {'inspectionId': 3} : {}});
          }
          return http.Response(jsonEncode({'applied': applied, 'rejected': rejected, 'duplicate': []}), 200);
        }
        return http.Response('{"error":"not found"}', 404);
      });
}
