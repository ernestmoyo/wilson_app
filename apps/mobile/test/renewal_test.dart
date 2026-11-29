// Renewals as booked work (Phase 5): Start renewal, Draft renewal email.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/screens/job_screen.dart' show openExternalDocument;
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/widgets/place_dialog.dart';

import 'fake_server.dart';

void main() {
  final opened = <Uri>[];
  setUp(() {
    MapTiles.layer = () => null;
    opened.clear();
    openExternalDocument = (u) async {
      opened.add(u);
      return true;
    };
  });

  Future<FakeServer> openJob(WidgetTester t, {String decision = 'granted', int? renewalJobId}) async {
    t.view.physicalSize = const Size(1400, 3000);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    final s = FakeServer()
      ..stage = 'monitoring'
      ..renewalJobId = renewalJobId
      ..certificate = {
        'id': 41, 'decision': decision, 'certificate_number': 'TST100250-2026-0007',
        'issue_date': '2026-01-10', 'in_force_date': '2026-01-10', 'expiry_date': decision == 'refused' ? null : '2027-01-10',
        'conditions': [], 'requirements_not_met': decision == 'refused' ? ['Signage'] : [], 'worksafe_register_due': '2026-01-30',
        'worksafe_registered_at': '2026-01-20',
      };
    final api = ApiClient(baseUrl: Uri.parse('http://fake.test'), deviceId: 'd', httpClient: s.client_());
    await t.pumpWidget(AssureFieldApp(
        app: AppSession(
            store: MemorySessionStore()
              ..save(const Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', authorisationNumber: 'TST100250')),
            api: api,
            outboxStore: InMemoryOutboxStore())));
    await t.pumpAndSettle();
    final board = find.descendant(of: find.byKey(const ValueKey('board-list')), matching: find.byType(Scrollable)).first;
    await t.scrollUntilVisible(find.byKey(const ValueKey('job-7')), 300, scrollable: board);
    await t.ensureVisible(find.byKey(const ValueKey('job-7')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('job-7')));
    await t.pumpAndSettle();
    return s;
  }

  testWidgets('Start renewal asks the server to start it', (t) async {
    final s = await openJob(t);
    await t.ensureVisible(find.byKey(const ValueKey('renewal-start')));
    await t.tap(find.byKey(const ValueKey('renewal-start')));
    await t.pumpAndSettle();
    expect(s.renewCalls, 1);
  });

  testWidgets('a renewal under way is opened, not started again', (t) async {
    await openJob(t, renewalJobId: 12);
    expect(find.byKey(const ValueKey('renewal-start')), findsNothing);
    expect(find.text('Renewal under way: job 12'), findsOneWidget);
  });

  testWidgets('Draft renewal email opens the mail app with the certificate, place and expiry', (t) async {
    await openJob(t);
    await t.ensureVisible(find.byKey(const ValueKey('renewal-email')));
    await t.tap(find.byKey(const ValueKey('renewal-email')));
    await t.pumpAndSettle();
    final u = opened.single;
    expect(u.scheme, 'mailto');
    final q = Uri.decodeComponent(u.query);
    expect(q, contains('Certificate renewal: G2 Chiller'));
    expect(q, contains('TST100250-2026-0007'));
    expect(q, contains('expires on 10 January 2027'));
  });

  testWidgets('a refusal offers no renewal', (t) async {
    await openJob(t, decision: 'refused');
    expect(find.byKey(const ValueKey('renewal-start')), findsNothing);
    expect(find.byKey(const ValueKey('renewal-email')), findsNothing);
  });
}
