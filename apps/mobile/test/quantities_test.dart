// Maximum quantities against the authorisation (docs/20261129-quantity-limits;
// Bryan, 29 Nov 2026: stop certification over the limits).

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/widgets/place_dialog.dart';

import 'fake_server.dart';

const kg = 'Maximum quantity, classes 6 and 8 (kg)';
const litres = 'Maximum quantity, classes 6 and 8 (L)';

void main() {
  setUp(() => MapTiles.layer = () => null);

  Future<FakeServer> openJob(WidgetTester t, {Map<String, dynamic>? cert}) async {
    t.view.physicalSize = const Size(1400, 3000);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    final s = FakeServer()
      ..stage = 'final_validation'
      ..quantities = {
        'fields': [
          {'key': kg, 'unit': 'kg', 'limit': 5000},
          {'key': litres, 'unit': 'L', 'limit': 5000},
        ],
        'over': [],
        'missing': [kg, litres],
        'invalid': [],
      };
    if (cert != null) s.certificate = cert;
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

  testWidgets('the job asks for each maximum quantity, with its limit; over says the certificate will be stopped', (t) async {
    final s = await openJob(t);
    expect(find.byKey(const ValueKey('quantities')), findsOneWidget);
    expect(find.text('Not entered (0 if none). Your limit is 5,000 kg'), findsOneWidget);
    await t.ensureVisible(find.byKey(const ValueKey('quantity-$kg')));
    await t.enterText(find.byKey(const ValueKey('quantity-$kg')), '6,500');
    await t.pump();
    expect(find.text('Over your 5,000 kg limit: the certificate will be stopped'), findsOneWidget);
    await t.enterText(find.byKey(const ValueKey('quantity-$litres')), 'lots');
    await t.pump();
    expect(find.text('Enter a number, e.g. 4500'), findsOneWidget);
    expect(t.widget<FilledButton>(find.byKey(const ValueKey('quantities-save'))).onPressed, isNull, reason: 'not a number: no save');
    await t.enterText(find.byKey(const ValueKey('quantity-$litres')), '200');
    await t.pump();
    await t.ensureVisible(find.byKey(const ValueKey('quantities-save')));
    await t.tap(find.byKey(const ValueKey('quantities-save')));
    await t.pumpAndSettle();
    final e = s.events.lastWhere((x) => x['type'] == 'job.subject.set');
    expect((e['payload'] as Map)['fields'], {kg: '6,500', litres: '200'});
  });

  testWidgets('after the certificate, the figures stay as issued', (t) async {
    await openJob(t, cert: {
      'id': 1, 'decision': 'granted', 'certificate_number': 'TST100250-2026-0007',
      'issue_date': '2026-11-01', 'in_force_date': '2026-11-01', 'expiry_date': '2027-11-01', 'conditions': [], 'requirements_not_met': [],
    });
    expect(find.byKey(const ValueKey('quantities-save')), findsNothing);
    expect(t.widget<TextField>(find.byKey(const ValueKey('quantity-$kg'))).enabled, isFalse);
  });
}
