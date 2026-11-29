// The Overview above the clients (docs/20261129-landing, Q2): key figures,
// pipeline, where sites fail, renewals and output, with a class filter.
// Hidden for a peer reviewer, and when the numbers cannot be had.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';

import 'fake_server.dart';

SessionStore signedIn({String role = 'certifier'}) => MemorySessionStore()
  ..save(Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', authorisationNumber: 'TST100250', role: role));

void main() {
  Future<FakeServer> open(WidgetTester t, {FakeServer? server, String role = 'certifier', Size size = const Size(1400, 2600)}) async {
    t.view.physicalSize = size;
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    final s = server ?? (FakeServer()..stage = 'site_inspection');
    // The fake serves no insights unless asked (the board tests predate it).
    if (s.insightsStatus == 404) s.insightsStatus = 200;
    final api = ApiClient(baseUrl: Uri.parse('http://fake.test'), deviceId: 'd', httpClient: s.client_());
    await t.pumpWidget(AssureFieldApp(app: AppSession(store: signedIn(role: role), api: api, outboxStore: InMemoryOutboxStore())));
    await t.pumpAndSettle();
    return s;
  }

  Finder inKey(String key, Finder f) => find.descendant(of: find.byKey(ValueKey(key)), matching: f);

  testWidgets('the Overview sits above the clients, with the four key figures', (t) async {
    await open(t);
    expect(find.byKey(const ValueKey('overview')), findsOneWidget);
    expect(inKey('kpi-active', find.text('4')), findsOneWidget);
    expect(inKey('kpi-active', find.text('Not yet decided · 1 waiting on the client')), findsOneWidget);
    expect(inKey('kpi-in-force', find.text('6')), findsOneWidget);
    expect(inKey('kpi-renewals', find.text('2')), findsOneWidget);
    expect(inKey('kpi-open-nc', find.text('5')), findsOneWidget);
    expect(inKey('kpi-open-nc', find.text('1 corrective action overdue')), findsOneWidget);
    expect(t.getTopLeft(find.byKey(const ValueKey('overview'))).dy, lessThan(t.getTopLeft(find.byKey(const ValueKey('client-1'))).dy));
  });

  testWidgets('order: Needs attention first, then the Overview, then the clients', (t) async {
    await open(t);
    double y(String k) => t.getTopLeft(find.byKey(ValueKey(k))).dy;
    expect(y('attention'), lessThan(y('overview')));
    expect(y('overview'), lessThan(y('client-1')));
  });

  testWidgets('pipeline: stages in process order, the client loops named', (t) async {
    await open(t);
    expect(inKey('pipeline', find.text('Client remediating')), findsOneWidget);
    expect(inKey('pipeline', find.text('Site inspection')), findsOneWidget);
    // A stage with no jobs is not drawn.
    expect(inKey('pipeline', find.text('Enquiry')), findsNothing);
  });

  testWidgets('where sites fail: counts with their base, never a bare percentage', (t) async {
    await open(t);
    expect(inKey('fails', find.text('Signage')), findsOneWidget);
    expect(inKey('fails', find.text('5 of 8 inspections')), findsOneWidget);
    expect(find.byKey(const ValueKey('fails-sentence')), findsNothing);
  });

  testWidgets('under 5 inspections, where sites fail is a sentence, not a chart', (t) async {
    final s = FakeServer()..stage = 'site_inspection';
    s.insights = {
      ...s.insights,
      'fails': {
        'inspections': 3,
        'sections': [
          {'template': 'wks17-general', 'ordinal': 4, 'title': 'Signage', 'n': 2, 'of': 3},
        ],
      },
    };
    await open(t, server: s);
    expect(find.byKey(const ValueKey('fails-sentence')), findsOneWidget);
    expect(find.textContaining('Only 3 inspections so far'), findsOneWidget);
    expect(find.textContaining('Signage (2)'), findsOneWidget);
  });

  testWidgets('renewals: bars when there are enough, a sentence when there are few', (t) async {
    await open(t);
    expect(find.byKey(const ValueKey('renewals-chart')), findsOneWidget);
    expect(find.text('6 certificates expire in the next 12 months'), findsOneWidget);
  });

  testWidgets('one renewal ahead reads as a sentence naming the month', (t) async {
    final s = FakeServer()..stage = 'site_inspection';
    s.insights = {
      ...s.insights,
      'renewals': [for (var i = 0; i < 12; i++) {'month': '2027-${(i + 1).toString().padLeft(2, '0')}', 'n': i == 2 ? 1 : 0}],
    };
    await open(t, server: s);
    expect(find.byKey(const ValueKey('renewals-chart')), findsNothing);
    expect(find.textContaining('1 certificate expires in the next 12 months: Mar 2027'), findsOneWidget);
  });

  testWidgets('the class filter asks for that class, and All goes back', (t) async {
    final s = await open(t);
    expect(s.insightsQueries.last, isNull);
    await t.tap(find.byKey(const ValueKey('overview-class-class_6_8')));
    await t.pumpAndSettle();
    expect(s.insightsQueries.last, 'class_6_8');
    await t.tap(find.byKey(const ValueKey('overview-class-all')));
    await t.pumpAndSettle();
    expect(s.insightsQueries.last, isNull);
  });

  testWidgets('a peer reviewer gets no Overview and never asks for it', (t) async {
    final s = await open(t, role: 'peer_reviewer');
    expect(find.byKey(const ValueKey('overview')), findsNothing);
    expect(s.insightsQueries, isEmpty);
  });

  testWidgets('if the numbers cannot be had, the Overview says so with Retry, and the clients still show', (t) async {
    final s = FakeServer()
      ..stage = 'site_inspection'
      ..insightsStatus = 500;
    await open(t, server: s);
    expect(find.byKey(const ValueKey('overview-error')), findsOneWidget);
    expect(find.byKey(const ValueKey('kpi-active')), findsNothing);
    expect(find.byKey(const ValueKey('client-1')), findsOneWidget);
    s.insightsStatus = 200;
    await t.tap(find.byKey(const ValueKey('overview-retry')));
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('kpi-active')), findsOneWidget);
  });

  testWidgets('a lapsed certificate is named on the renewals tile', (t) async {
    final s = FakeServer()..stage = 'site_inspection';
    s.insights = {
      ...s.insights,
      'totals': {...(s.insights['totals'] as Map<String, dynamic>), 'renewalsDue': 3, 'lapsed': 1},
    };
    await open(t, server: s);
    expect(find.descendant(of: find.byKey(const ValueKey('kpi-renewals')), matching: find.text('1 already lapsed, not renewed')), findsOneWidget);
  });

  testWidgets('phone width: the figures and charts stack without overflow', (t) async {
    await open(t, size: const Size(390, 3200));
    expect(find.byKey(const ValueKey('overview')), findsOneWidget);
    expect(t.takeException(), isNull);
  });
}
