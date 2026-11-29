// Every screen has a URL. A deep link lands on the sheet; back pops to the
// hub and then the board; the logo goes home; signed-out lands on /login
// and returns to where it was going after sign-in.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';

import 'fake_server.dart';

/// A store that takes a moment, like shared_preferences on a cold web load.
class SlowSessionStore implements SessionStore {
  final Session? s;
  SlowSessionStore(this.s);
  @override
  Future<Session?> load() => Future.delayed(const Duration(milliseconds: 300), () => s);
  @override
  Future<void> save(Session s) async {}
  @override
  Future<void> clear() async {}
}

SessionStore signedIn() => MemorySessionStore()
  ..save(const Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', authorisationNumber: 'TST100250'));

void main() {
  late FakeServer server;
  late AppSession app;

  setUp(() {
    server = FakeServer()..stage = 'site_inspection';
    final api = ApiClient(baseUrl: Uri.parse('http://fake.test'), deviceId: 'd', httpClient: server.client_());
    app = AppSession(store: signedIn(), api: api, outboxStore: InMemoryOutboxStore());
  });

  Future<void> pumpAt(WidgetTester t, String location) async {
    t.view.physicalSize = const Size(1200, 2200);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    await t.pumpWidget(AssureFieldApp(app: app, initialLocation: location));
    await t.pumpAndSettle();
  }

  testWidgets('a deep link to /jobs/7/sheet opens the check sheet directly', (t) async {
    await pumpAt(t, '/jobs/7/sheet');
    expect(find.text('G2 Chiller · Check sheet'), findsOneWidget);
    expect(find.textContaining('Determining which regulations apply'), findsWidgets);
  });

  testWidgets('an item has its own URL: deep link, next item, back to the sheet', (t) async {
    // General 4.4 is the fake server's non-compliance (reason recorded).
    await pumpAt(t, '/jobs/7/sheet/item/wks17-general/4/4');
    expect(find.textContaining('Signage'), findsWidgets);
    expect(find.text('reg 2.6(3): no signage at the room entrance'), findsOneWidget);

    await t.tap(find.byKey(const ValueKey('item-next')));
    await t.pumpAndSettle();
    final router = GoRouter.of(t.element(find.byKey(const ValueKey('item-next'))));
    expect(router.routerDelegate.currentConfiguration.uri.path, '/jobs/7/sheet/item/wks17-general/4/5');

    await t.tap(find.byTooltip('Back'));
    await t.pumpAndSettle();
    expect(find.text('G2 Chiller · Check sheet'), findsOneWidget);
  });

  testWidgets('an unknown item URL says so instead of failing', (t) async {
    await pumpAt(t, '/jobs/7/sheet/item/wks17-general/99/1');
    expect(find.textContaining('No such item'), findsOneWidget);
  });

  testWidgets('back from the sheet returns to the hub, then the board; the logo goes home', (t) async {
    await pumpAt(t, '/');
    // Below the Overview on this small window: scroll to it as Bryan would.
    final board = find.descendant(of: find.byKey(const ValueKey('board-list')), matching: find.byType(Scrollable)).first;
    await t.scrollUntilVisible(find.byKey(const ValueKey('job-7')), 300, scrollable: board);
    await t.ensureVisible(find.byKey(const ValueKey('job-7')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('job-7')));
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('now-card')), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('open-sheet')));
    await t.pumpAndSettle();
    expect(find.text('G2 Chiller · Check sheet'), findsOneWidget);

    // Job (top right) pops back to the hub, as the browser's back does.
    await t.tap(find.byKey(const ValueKey('to-job')));
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('now-card')), findsOneWidget);

    // Logo from the hub: home.
    await t.tap(find.byKey(const ValueKey('logo-home')).first);
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('job-7')), findsOneWidget);
  });

  testWidgets('a deep link waits for the saved session before asking the server', (t) async {
    server.requireLogin = true;
    server.token = 't';
    app = AppSession(
      store: SlowSessionStore(const Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier')),
      api: app.api,
      outboxStore: InMemoryOutboxStore(),
    );
    await t.pumpWidget(AssureFieldApp(app: app, initialLocation: '/jobs/7'));
    await t.pump(); // spinner while the store loads; no request yet
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('now-card')), findsOneWidget);
    expect(find.textContaining('login required'), findsNothing);
  });

  testWidgets('signed out, a deep link goes to /login and comes back after sign-in', (t) async {
    app = AppSession(store: MemorySessionStore(), api: app.api, outboxStore: InMemoryOutboxStore());
    await pumpAt(t, '/jobs/7');
    expect(find.byKey(const ValueKey('login-submit')), findsOneWidget);
    await t.enterText(find.byKey(const ValueKey('login-passcode')), 'chiller-2026');
    await t.tap(find.byKey(const ValueKey('login-submit')));
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('now-card')), findsOneWidget, reason: 'should land on the job it was going to');
  });
}
