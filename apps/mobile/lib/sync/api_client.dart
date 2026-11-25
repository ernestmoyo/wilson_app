import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

import '../auth/session.dart';
import '../models/dashboard.dart';
import '../models/person.dart';
import 'outbox.dart';

/// The wire to the server. One method per endpoint the app uses; nothing
/// clever. Identity travels in headers until real auth lands — the server
/// reads the same two headers, so this is the one place to change.
class ApiClient {
  final Uri baseUrl;
  final String deviceId;
  final int? userId;
  final http.Client _http;

  /// Bearer token from login. When set it is the identity the server uses;
  /// the x-user-id header is only honoured by servers not enforcing sign-in.
  String? token;

  ApiClient({
    required this.baseUrl,
    required this.deviceId,
    this.userId,
    http.Client? httpClient,
  }) : _http = httpClient ?? http.Client();

  Map<String, String> get _headers => {
        'content-type': 'application/json',
        'x-device-id': deviceId,
        if (userId != null) 'x-user-id': '$userId',
        if (token != null) 'authorization': 'Bearer $token',
      };

  Uri _u(String path) => baseUrl.resolve(path);

  /// POST /api/sync — the offline contract. Returns outcomes keyed by event id.
  Future<Map<String, SyncOutcome>> sync(List<SyncEvent> events) async {
    if (events.isEmpty) return {};
    final res = await _http.post(
      _u('/api/sync'),
      headers: _headers,
      body: jsonEncode({
        'deviceId': deviceId,
        if (userId != null) 'userId': userId,
        'events': events.map((e) => e.toWire()).toList(),
      }),
    );
    if (res.statusCode != 200) {
      throw ApiException(res.statusCode, _reason(res.body));
    }
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    final out = <String, SyncOutcome>{};
    for (final a in (body['applied'] as List? ?? const [])) {
      final m = a as Map<String, dynamic>;
      out[m['id'] as String] = SyncOutcome(
        status: 'applied',
        result: m['result'] == null ? null : Map<String, dynamic>.from(m['result'] as Map),
      );
    }
    for (final r in (body['rejected'] as List? ?? const [])) {
      final m = r as Map<String, dynamic>;
      out[m['id'] as String] = SyncOutcome(
        status: 'rejected',
        clause: m['clause'] as String?,
        reason: m['reason'] as String?,
      );
    }
    for (final d in (body['duplicate'] as List? ?? const [])) {
      final m = d as Map<String, dynamic>;
      final wasRejected = m['previousOutcome'] == 'rejected';
      out[m['id'] as String] = SyncOutcome(
        status: wasRejected ? 'rejected' : 'duplicate',
        clause: m['clause'] as String?,
        reason: m['reason'] as String?,
        // A lost response, then a replay: the server hands back what the
        // original application returned (e.g. the inspection id).
        result: m['result'] == null ? null : Map<String, dynamic>.from(m['result'] as Map),
      );
    }
    return out;
  }

  /// GET /api/jobs/:id — everything needed to render a job.
  Future<Map<String, dynamic>> job(int jobId) async {
    final res = await _http.get(_u('/api/jobs/$jobId'), headers: _headers);
    if (res.statusCode != 200) throw ApiException(res.statusCode, _reason(res.body));
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  /// GET /api/jobs/:id/issuance-check — the server-authoritative "can grant".
  Future<IssuanceCheck> issuanceCheck(int jobId) async {
    final res = await _http.get(_u('/api/jobs/$jobId/issuance-check'), headers: _headers);
    if (res.statusCode != 200) throw ApiException(res.statusCode, _reason(res.body));
    final j = jsonDecode(res.body) as Map<String, dynamic>;
    return IssuanceCheck(
      canGrant: j['canGrant'] == true,
      canIssueConditional: j['canIssueConditional'] == true,
      unresolvedNonCompliances: (j['unresolvedNonCompliances'] as num?)?.toInt() ?? 0,
      blockers: ((j['blockers'] as List?) ?? const [])
          .map((b) => Blocker(
                clause: (b as Map)['clause'] as String?,
                reason: b['reason'] as String? ?? '',
              ))
          .toList(),
      warnings: ((j['warnings'] as List?) ?? const [])
          .map((b) => Blocker(
                clause: (b as Map)['clause'] as String?,
                reason: b['reason'] as String? ?? '',
              ))
          .toList(),
      decisions: j['decisions'] is List ? [for (final d in j['decisions'] as List) '$d'] : IssuanceCheck.allDecisions,
      grantBlockers: ((j['grantBlockers'] as List?) ?? const [])
          .map((b) => Blocker(
                clause: (b as Map)['clause'] as String?,
                reason: b['reason'] as String? ?? '',
              ))
          .toList(),
    );
  }

  /// POST /api/evidence/upload — raw bytes, content-addressed. The server
  /// recomputes the hash and refuses a mismatch, so the digest computed at
  /// capture is what is stored.
  Future<Map<String, dynamic>> uploadEvidence(
    Uint8List bytes, {
    required String mime,
    required String sha256,
  }) async {
    final res = await _http.post(
      _u('/api/evidence/upload'),
      headers: {..._headers, 'content-type': mime, 'x-sha256': sha256},
      body: bytes,
    );
    if (res.statusCode != 201) throw ApiException(res.statusCode, _reason(res.body));
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  /// A file of any accepted size (PDF or photo, up to 50 MB):
  ///   1. POST /api/evidence/upload-url says where the bytes go;
  ///   2. `direct`: PUT them straight to storage with the returned headers
  ///      (no session token: storage is not our server), then
  ///      POST /api/evidence/confirm so the server re-hashes what landed;
  ///      `server`: POST them to the server's own upload route.
  /// Returns the upload record ({sha256, bytes, mime, storageKey, ...}).
  Future<Map<String, dynamic>> uploadEvidenceFile(
    Uint8List bytes, {
    required String mime,
    required String sha256,
    String? name,
  }) async {
    final plan = (await postJson('/api/evidence/upload-url', {
      'sha256': sha256,
      'mime': mime,
      'bytes': bytes.length,
      'name': ?name,
    })) as Map<String, dynamic>;
    final headers = ((plan['headers'] as Map?) ?? const {}).map((k, v) => MapEntry('$k', '$v'));
    if (plan['mode'] == 'exists') {
      // Already stored (the same bytes, from here or another device): the
      // server re-hashes what is there; nothing is uploaded again.
      return (await postJson('/api/evidence/confirm', {
        'sha256': sha256,
        'storageKey': plan['storageKey'],
        'mime': mime,
        'bytes': bytes.length,
      })) as Map<String, dynamic>;
    }
    if (plan['mode'] == 'direct') {
      final put = await _http.put(Uri.parse(plan['url'] as String), headers: headers, body: bytes);
      if (put.statusCode < 200 || put.statusCode >= 300) {
        throw ApiException(put.statusCode, 'storage refused the upload: ${put.body}');
      }
      return (await postJson('/api/evidence/confirm', {
        'sha256': sha256,
        'storageKey': plan['storageKey'],
        'mime': mime,
        'bytes': bytes.length,
      })) as Map<String, dynamic>;
    }
    final res = await _http.post(
      _u(plan['url'] as String? ?? '/api/evidence/upload'),
      headers: {..._headers, 'content-type': mime, 'x-sha256': sha256, ...headers},
      body: bytes,
    );
    if (res.statusCode != 201) throw ApiException(res.statusCode, _reason(res.body));
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  /// GET /api/evidence/:key/link — where to open a stored file. A presigned
  /// storage URL as is; the server's own route as a plain document address.
  Future<Uri> evidenceLink(String storageKey) async {
    final key = storageKey.replaceFirst(RegExp(r'^evidence/'), '');
    final j = (await getJson('/api/evidence/$key/link')) as Map<String, dynamic>;
    final url = j['url'] as String;
    return url.startsWith('/') ? documentUri(url) : Uri.parse(url);
  }

  /// Absolute URL for a server path, for things the browser opens itself
  /// (the rendered certificate).
  Uri uri(String path) => _u(path);

  /// A document the browser opens in a tab (check sheet PDF, ZIP, reports,
  /// evidence). The address carries no token: a tab sends no header, so the
  /// server opens documents by the HttpOnly cookie set at sign-in. A token in
  /// the address showed in a screenshot shared on WhatsApp (17 Nov 2026).
  /// [ticket], from the job, opens it where the cookie does not reach (an
  /// iPad home-screen app): that one job's documents, two hours, never the session.
  Uri documentUri(String path, {String? ticket}) {
    final base = _u(path);
    if (ticket == null || ticket.isEmpty) return base;
    return base.replace(queryParameters: {...base.queryParameters, 't': ticket});
  }

  /// POST /api/auth/login — email + passcode → session. Sets [token].
  Future<Session> login(String email, String passcode) async {
    final res = await _http.post(
      _u('/api/auth/login'),
      headers: {'content-type': 'application/json', 'x-device-id': deviceId},
      body: jsonEncode({'email': email, 'passcode': passcode, 'deviceId': deviceId}),
    );
    if (res.statusCode != 200) throw ApiException(res.statusCode, _reason(res.body));
    final s = Session.fromLogin(jsonDecode(res.body) as Map<String, dynamic>);
    token = s.token;
    return s;
  }

  /// POST /api/auth/logout — revokes the token server-side, then forgets it.
  Future<void> logout() async {
    try {
      await _http.post(_u('/api/auth/logout'), headers: _headers);
    } catch (_) {
      // Offline: the token still dies locally; the server copy expires.
    }
    token = null;
  }


  /// POST /api/jobs/:id/certificate — issue. The stage change and the
  /// certificate row share one transaction on the server; a rejection comes
  /// back with its clause in the message.
  Future<Map<String, dynamic>> issueCertificate(int jobId, Map<String, dynamic> body) async =>
      (await postJson('/api/jobs/$jobId/certificate', body)) as Map<String, dynamic>;

  /// GET /api/dashboard — reminders and recent activity, server-computed.
  Future<DashboardData> dashboard() async =>
      DashboardData.fromJson((await getJson('/api/dashboard')) as Map<String, dynamic>);

  /// GET /api/sheet-sets — what a job can inspect against, and whether the
  /// certifier's authorisation covers it.
  Future<List<SheetSet>> sheetSets() async {
    final j = (await getJson('/api/sheet-sets')) as Map<String, dynamic>;
    return [for (final x in (j['sets'] as List?) ?? const []) SheetSet.fromJson((x as Map).cast<String, dynamic>())];
  }

  /// POST /api/jobs/:id/send — email a document to the client; the server
  /// records the communication whether or not mail is configured.
  Future<Map<String, dynamic>> sendDocument(int jobId, {required String document, required String to}) async =>
      (await postJson('/api/jobs/$jobId/send', {'document': document, 'to': to})) as Map<String, dynamic>;

  Future<dynamic> getJson(String path) async {
    final res = await _http.get(_u(path), headers: _headers);
    if (res.statusCode != 200) throw ApiException(res.statusCode, _reason(res.body));
    return jsonDecode(res.body);
  }

  Future<dynamic> postJson(String path, Map<String, dynamic> body) async {
    final res = await _http.post(_u(path), headers: _headers, body: jsonEncode(body));
    if (res.statusCode != 200 && res.statusCode != 201) {
      throw ApiException(res.statusCode, _reason(res.body));
    }
    return jsonDecode(res.body);
  }

  Future<dynamic> patchJson(String path, Map<String, dynamic> body) async {
    final res = await _http.patch(_u(path), headers: _headers, body: jsonEncode(body));
    if (res.statusCode != 200) throw ApiException(res.statusCode, _reason(res.body));
    return jsonDecode(res.body);
  }

  // ── people: Person → Role, managed by a compliance certifier ──────────────
  Future<List<Person>> users() async =>
      [for (final x in (await getJson('/api/users')) as List) Person.fromJson((x as Map).cast<String, dynamic>())];
  Future<Person> createPerson(Map<String, dynamic> body) async =>
      Person.fromJson((await postJson('/api/users', body) as Map).cast<String, dynamic>());
  Future<Person> updatePerson(int id, Map<String, dynamic> body) async =>
      Person.fromJson((await patchJson('/api/users/$id', body) as Map).cast<String, dynamic>());
  Future<void> setPasscode(int id, String passcode) => postJson('/api/users/$id/passcode', {'passcode': passcode});

  Future<bool> health() async {
    try {
      final res = await _http.get(_u('/api/health'));
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  static String _reason(String body) {
    try {
      final j = jsonDecode(body) as Map<String, dynamic>;
      final clause = j['clause'];
      return clause == null ? '${j['error']}' : '$clause: ${j['error']}';
    } catch (_) {
      return body;
    }
  }

  void close() => _http.close();
}

class ApiException implements Exception {
  final int status;
  final String message;
  ApiException(this.status, this.message);
  @override
  String toString() => 'ApiException($status): $message';
}

class IssuanceCheck {
  final bool canGrant;
  final bool canIssueConditional;
  final int unresolvedNonCompliances;
  final List<Blocker> blockers;
  /// Worth knowing before issuing, but not a blocker (e.g. evidence not yet
  /// accepted by a reviewer, scope of work Q3).
  final List<Blocker> warnings;
  /// The decisions this job's set may take (a stationary container: granted
  /// or refused, 25 Nov 2026). Older servers send none: all three.
  final List<String> decisions;
  /// What stops a grant but not a refusal (r 17.97(1) details missing).
  final List<Blocker> grantBlockers;
  static const allDecisions = ['granted', 'conditional', 'refused'];
  const IssuanceCheck({
    required this.canGrant,
    required this.canIssueConditional,
    required this.unresolvedNonCompliances,
    required this.blockers,
    this.warnings = const [],
    this.decisions = allDecisions,
    this.grantBlockers = const [],
  });
  /// A refusal needs only the shared blockers clear.
  bool get canRefuse => blockers.isEmpty && decisions.contains('refused');
}

class Blocker {
  final String? clause;
  final String reason;
  const Blocker({this.clause, required this.reason});
}
