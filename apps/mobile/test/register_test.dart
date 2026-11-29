// The WorkSafe register entry (reg 6.22(5): 15 working days after issue).

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/widgets/place_dialog.dart';

import 'fake_server.dart';

void main() {
  setUp(() => MapTiles.layer = () => null);

  Future<FakeServer> openJob(WidgetTester t, Map<String, dynamic> cert) async {
    t.view.physicalSize = const Size(1400, 3000);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    final s = FakeServer()
      ..stage = 'certificate_issued'
      ..certificate = cert;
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

  final today = DateTime.now();
  String two(int n) => n.toString().padLeft(2, '0');
  final todayIso = '${today.year}-${two(today.month)}-${two(today.day)}';
  Map<String, dynamic> granted({String? registeredAt}) => {
        'id': 41, 'decision': 'granted', 'certificate_number': 'TST100250-2026-0007',
        'issue_date': todayIso, 'in_force_date': todayIso, 'expiry_date': '2099-01-01',
        'conditions': [], 'requirements_not_met': [], 'worksafe_register_due': '2099-01-01',
        'worksafe_registered_at': registeredAt,
      };

  testWidgets('not yet entered: the due date and Record entry; recording sends the day and the register number', (t) async {
    final s = await openJob(t, granted());
    expect(find.byKey(const ValueKey('register-row')), findsOneWidget);
    await t.ensureVisible(find.byKey(const ValueKey('register-record')));
    await t.tap(find.byKey(const ValueKey('register-record')));
    await t.pumpAndSettle();
    await t.enterText(find.byKey(const ValueKey('register-number')), 'WS-777');
    await t.tap(find.byKey(const ValueKey('register-save')));
    await t.pumpAndSettle();
    final e = s.events.lastWhere((x) => x['type'] == 'certificate.register');
    expect(e['payload'], {'jobId': 7, 'certificateId': 41, 'registeredOn': todayIso, 'registerNumber': 'WS-777'});
  });

  testWidgets('entered: the date shows and the button is gone', (t) async {
    await openJob(t, granted(registeredAt: '${todayIso}T00:00:00Z'));
    expect(find.text('Entered in the WorkSafe register'), findsOneWidget);
    expect(find.byKey(const ValueKey('register-record')), findsNothing);
  });
}
