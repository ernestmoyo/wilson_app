// The Issue dialog's expiry by kind, and a refusal with no validity dates
// (docs/20261129-expiry/CHANGE_GRAPH.md, B1-B4).

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/models/certificate_expiry.dart';
import 'package:assure_field/screens/job_screen.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/sync/sync_service.dart';
import 'package:assure_field/theme.dart';

import 'fake_server.dart';

void main() {
  late FakeServer server;
  late SyncService sync;

  setUp(() {
    server = FakeServer();
    final api = ApiClient(baseUrl: Uri.parse('http://fake.test'), deviceId: 'test', userId: 1, httpClient: server.client_());
    sync = SyncService(outbox: Outbox(InMemoryOutboxStore()), api: api);
  });

  Future<void> pump(WidgetTester t) async {
    t.view.physicalSize = const Size(1200, 2400);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    await t.pumpWidget(MaterialApp(theme: buildTheme(), home: JobScreen(jobId: 7, sync: sync)));
    await t.pumpAndSettle();
  }

  Future<void> openIssue(WidgetTester t) async {
    await t.tap(find.byKey(const ValueKey('issue-certificate')));
    await t.pumpAndSettle();
  }

  Future<Map<String, dynamic>> confirm(WidgetTester t) async {
    await t.tap(find.byKey(const ValueKey('issue-confirm')));
    await t.pumpAndSettle();
    return server.issued.single;
  }

  DateTime sent(Map<String, dynamic> b, String k) => DateTime.parse(b[k] as String);

  testWidgets('class 6/8: 12 months by default (Bryan, 29 Nov), 36 the most allowed', (t) async {
    server.classKey = 'class_6_8';
    await pump(t);
    await openIssue(t);
    expect(find.text('12 months by default. Classes 6 and 8 allow up to 36 months.'), findsOneWidget);
    final b = await confirm(t);
    expect(sent(b, 'expiryDate'), addMonths(sent(b, 'issueDate'), 12));
  });

  testWidgets('class 2/3.1: the expiry defaults to 12 months, with the LPG and extension cases named', (t) async {
    server.classKey = 'class_2_3';
    await pump(t);
    await openIssue(t);
    expect(find.textContaining('Classes 2 to 5: up to 12 months'), findsOneWidget);
    final b = await confirm(t);
    expect(sent(b, 'expiryDate'), addMonths(sent(b, 'issueDate'), 12));
  });

  testWidgets('handler: a certified handler certificate is valid for 5 years (Bryan, 29 Nov)', (t) async {
    server.classKey = 'handler_6';
    await pump(t);
    await openIssue(t);
    expect(find.textContaining('valid for 5 years'), findsOneWidget);
    final b = await confirm(t);
    expect(sent(b, 'expiryDate'), addMonths(sent(b, 'issueDate'), 60));
  });

  testWidgets('a refusal has no expiry: no button, none sent (r 6.23(2))', (t) async {
    await pump(t);
    await openIssue(t);
    await t.tap(find.byType(DropdownButtonFormField<String>));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('issue-decision-refused')).last);
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('expiry-date')), findsNothing);
    final b = await confirm(t);
    expect(b['decision'], 'refused');
    expect(b.containsKey('expiryDate'), isFalse);
  });

  testWidgets('moving the issue date moves the default expiry with it', (t) async {
    server.classKey = 'class_6_8';
    await pump(t);
    await openIssue(t);
    await t.tap(find.byKey(const ValueKey('issue-date')));
    await t.pumpAndSettle();
    final day = DateTime.now().day == 15 ? '16' : '15';
    await t.tap(find.text(day));
    await t.tap(find.text('OK'));
    await t.pumpAndSettle();
    final b = await confirm(t);
    expect(sent(b, 'issueDate').day, int.parse(day));
    expect(sent(b, 'expiryDate'), addMonths(sent(b, 'issueDate'), 12));
  });

  testWidgets('a stored refusal shows no In force or Expiry on the job screen', (t) async {
    server.stage = 'certificate_issued';
    server.certificate = {
      'id': 1, 'decision': 'refused', 'certificate_number': 'TST100250-2026-0007',
      'issue_date': '2026-11-01', 'in_force_date': '2026-11-01', 'expiry_date': '2027-11-01',
      'conditions': [], 'requirements_not_met': ['No signage'],
    };
    await pump(t);
    await t.tap(find.text('Certificate').first);
    await t.pumpAndSettle();
    expect(find.text('Requirements not met'), findsOneWidget);
    expect(find.text('Expiry'), findsNothing);
    expect(find.text('In force'), findsNothing);
  });
}
