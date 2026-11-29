// Where the work is (docs/20261129-landing, Phase 2, adviser round 3): sites
// by region by default, the map only on request, Place on map with the
// address looked up and the map moved under the pin.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/widgets/place_dialog.dart';

import 'fake_server.dart';

SessionStore signedIn({String role = 'certifier'}) => MemorySessionStore()
  ..save(Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', authorisationNumber: 'TST100250', role: role));

void main() {
  // No tiles in tests: nothing goes to the network.
  setUp(() => MapTiles.layer = () => null);

  Future<FakeServer> open(WidgetTester t, {FakeServer? server, String role = 'certifier', Size size = const Size(1400, 3000)}) async {
    t.view.physicalSize = size;
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    final s = server ?? (FakeServer()..stage = 'site_inspection');
    s.role = role;
    final api = ApiClient(baseUrl: Uri.parse('http://fake.test'), deviceId: 'd', httpClient: s.client_());
    await t.pumpWidget(AssureFieldApp(app: AppSession(store: signedIn(role: role), api: api, outboxStore: InMemoryOutboxStore())));
    await t.pumpAndSettle();
    return s;
  }

  Finder inKey(String key, Finder f) => find.descendant(of: find.byKey(ValueKey(key)), matching: f);

  Future<void> tapKey(WidgetTester t, String key) async {
    await t.ensureVisible(find.byKey(ValueKey(key)));
    await t.pumpAndSettle();
    await t.tap(find.byKey(ValueKey(key)));
    await t.pumpAndSettle();
  }

  testWidgets('by region first, the sites not placed listed with Place, and no map until asked', (t) async {
    final s = await open(t);
    expect(find.byKey(const ValueKey('where')), findsOneWidget);
    expect(inKey("region-Hawke's Bay", find.text('1 site')), findsOneWidget);
    expect(find.byKey(const ValueKey('unplaced-1')), findsOneWidget);
    expect(find.byKey(const ValueKey('place-1')), findsOneWidget);
    // The map (and its tiles) loads only on request.
    expect(find.byKey(const ValueKey('map')), findsNothing);
    await tapKey(t, 'show-map');
    expect(find.byKey(const ValueKey('map')), findsOneWidget);
    expect(s.placesQueries, [null]);
  });

  testWidgets('the class chips filter the sites too', (t) async {
    final s = await open(t);
    await tapKey(t, 'overview-class-class_6_8');
    expect(s.placesQueries.last, 'class_6_8');
  });

  testWidgets('Place: the address is looked up, the region prefilled, and Save records site.place', (t) async {
    final s = await open(t);
    await tapKey(t, 'place-1');
    expect(find.byKey(const ValueKey('place-dialog')), findsOneWidget);
    expect(s.geocodeRequests.single['siteId'], 1);
    expect(find.textContaining('Found.'), findsOneWidget);
    expect(inKey('place-region', find.text('Auckland')), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('place-save')));
    await t.pumpAndSettle();
    final e = s.events.lastWhere((x) => x['type'] == 'site.place');
    expect(e['payload'], {'siteId': 1, 'lat': -37.0021, 'lon': 174.8943, 'region': 'Auckland', 'source': 'lookup'});
    expect(find.byKey(const ValueKey('place-dialog')), findsNothing);
    // Re-read: it now counts under Auckland and is no longer waiting to be placed.
    expect(find.byKey(const ValueKey('unplaced-1')), findsNothing);
    expect(inKey('region-Auckland', find.text('1 site')), findsOneWidget);
  });

  testWidgets('lookup switched off: said so; a hand placement needs the region and the map zoomed in', (t) async {
    final s = FakeServer()
      ..stage = 'site_inspection'
      ..geocodeEnabled = false;
    await open(t, server: s);
    await tapKey(t, 'place-1');
    expect(find.textContaining('Address lookup is not switched on'), findsOneWidget);
    Finder save() => find.byKey(const ValueKey('place-save'));
    expect(t.widget<FilledButton>(save()).onPressed, isNull);
    expect(find.text('Pick the region to save.'), findsOneWidget);
    // Moved at country zoom: still no Save, and the hint says why (adviser round 4, 4).
    await t.drag(find.byKey(const ValueKey('place-map')), const Offset(-60, 40));
    await t.pumpAndSettle();
    expect(find.text('Zoom in on the site to place the pin.'), findsOneWidget);
    expect(t.widget<FilledButton>(save()).onPressed, isNull);
    expect(s.events.where((x) => x['type'] == 'site.place'), isEmpty);
  });

  testWidgets('a provider failure reads as a failure, not "not found"', (t) async {
    final s = FakeServer()..stage = 'site_inspection';
    s.geocodeCandidates = [];
    s.geocodeFailed = true;
    await open(t, server: s);
    await tapKey(t, 'place-1');
    expect(find.textContaining('could not be looked up'), findsOneWidget);
    expect(find.textContaining('was not found'), findsNothing);
  });

  testWidgets('offline: the placement is kept on the device and said so', (t) async {
    final s = FakeServer()
      ..stage = 'site_inspection'
      ..syncOffline = true;
    await open(t, server: s);
    await tapKey(t, 'place-1');
    await t.tap(find.byKey(const ValueKey('place-save')));
    await t.pump();
    await t.pump(const Duration(milliseconds: 600));
    expect(find.textContaining('Saved on this device'), findsOneWidget);
    expect(find.byKey(const ValueKey('place-dialog')), findsNothing);
  });

  testWidgets('lookup fails (no connection): placing by hand is still offered', (t) async {
    final s = FakeServer()
      ..stage = 'site_inspection'
      ..geocodeStatus = 503;
    await open(t, server: s);
    await tapKey(t, 'place-1');
    expect(find.textContaining('could not be looked up'), findsOneWidget);
    expect(find.byKey(const ValueKey('place-map')), findsOneWidget);
  });

  testWidgets('a viewer sees the sites but cannot place them', (t) async {
    await open(t, role: 'viewer');
    expect(find.byKey(const ValueKey('unplaced-1')), findsOneWidget);
    expect(find.byKey(const ValueKey('place-1')), findsNothing);
  });

  testWidgets('a pin opens a card: each location, its stage and state, and Open job', (t) async {
    await open(t);
    await tapKey(t, 'show-map');
    await t.tap(find.byKey(const ValueKey('pin-2|1 wharf road')));
    await t.pumpAndSettle();
    expect(find.byKey(const ValueKey('pin-card')), findsOneWidget);
    expect(find.textContaining('Dangerous goods store'), findsOneWidget);
    expect(find.textContaining('Renewal due or lapsed'), findsWidgets);
    expect(find.byKey(const ValueKey('pin-open-8')), findsOneWidget);
    expect(find.byKey(const ValueKey('pin-open-9')), findsOneWidget);
  });

  testWidgets('if the sites cannot be had, the card says so; the rest of the Overview stays', (t) async {
    final s = FakeServer()
      ..stage = 'site_inspection'
      ..placesStatus = 500;
    await open(t, server: s);
    expect(find.byKey(const ValueKey('map-error')), findsOneWidget);
    expect(find.byKey(const ValueKey('kpi-active')), findsOneWidget);
  });

  testWidgets('job page: "Not placed yet", Place on map, then its region', (t) async {
    final s = await open(t);
    await t.scrollUntilVisible(find.byKey(const ValueKey('job-7')), 300,
        scrollable: find.descendant(of: find.byKey(const ValueKey('board-list')), matching: find.byType(Scrollable)).first);
    await tapKey(t, 'job-7');
    expect(inKey('site-place', find.text('Not placed yet')), findsOneWidget);
    await tapKey(t, 'place-on-map');
    await t.tap(find.byKey(const ValueKey('place-save')));
    await t.pumpAndSettle();
    expect(s.sitePlace?['region'], 'Auckland');
    expect(inKey('site-place', find.text('Auckland · placed')), findsOneWidget);
  });

  // ── Phase 2b: the page answers clicks ────────────────────────────────────

  String focusText(WidgetTester t) => t.widget<Text>(find.byKey(const ValueKey('map-focus-text'))).data!;

  testWidgets('tap "Jobs in progress": the map opens on those sites, and the count reconciles with the figure', (t) async {
    await open(t);
    expect(find.byKey(const ValueKey('map')), findsNothing);
    await tapKey(t, 'kpi-active-tap');
    expect(find.byKey(const ValueKey('map')), findsOneWidget);
    // Jobs 7 and 9 are in progress; the figure says 4, so 2 cannot be mapped; Argenta is not placed.
    expect(focusText(t), 'Jobs in progress: 1 site on the map · 2 of 4 jobs · 2 cannot be mapped (handler, cylinder or no address) · 1 not placed yet');
    expect(find.byKey(const ValueKey('pin-2|1 wharf road')), findsOneWidget);
    expect(find.byKey(const ValueKey('unplaced-1')), findsOneWidget);
    // Tap again: everything.
    await tapKey(t, 'kpi-active-tap');
    expect(find.byKey(const ValueKey('map-focus')), findsNothing);
  });

  testWidgets('tap "Certificates in force": only the sites holding one, counted by location', (t) async {
    await open(t);
    await tapKey(t, 'kpi-in-force-tap');
    expect(focusText(t), startsWith('Certificates in force: 1 site on the map · 1 of 6 locations'));
    expect(find.byKey(const ValueKey('unplaced-1')), findsNothing, reason: 'Argenta holds no certificate');
    await tapKey(t, 'map-focus-clear');
    expect(find.byKey(const ValueKey('map-focus')), findsNothing);
    expect(find.byKey(const ValueKey('unplaced-1')), findsOneWidget);
  });

  testWidgets('tap a pipeline stage: the sites of the jobs at it', (t) async {
    await open(t);
    await tapKey(t, 'stage-site_inspection');
    expect(focusText(t), startsWith('Site inspection: 1 site on the map · 2 jobs'));
    await tapKey(t, 'stage-site_inspection');
    expect(find.byKey(const ValueKey('map-focus')), findsNothing);
  });

  testWidgets('tap a region: the map opens zoomed to it; the zoom buttons work in place of the mouse wheel', (t) async {
    await open(t);
    await tapKey(t, "region-Hawke's Bay");
    expect(find.byKey(const ValueKey('map')), findsOneWidget);
    expect(find.byKey(const ValueKey('map-zoom-in')), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('map-zoom-in')));
    await t.pumpAndSettle();
    expect(t.takeException(), isNull);
  });

  testWidgets('with map tiles set up, a wide screen opens on the map; a phone opens on the list', (t) async {
    MapTiles.layer = () => const SizedBox.shrink();
    await open(t);
    expect(find.byKey(const ValueKey('map')), findsOneWidget);
    await open(t, size: const Size(390, 4200));
    expect(find.byKey(const ValueKey('map')), findsNothing);
  });

  testWidgets('Map or Aerial: the switch on the Overview map and in Place on map (opens on aerial)', (t) async {
    await open(t);
    await tapKey(t, 'show-map');
    expect(find.byKey(const ValueKey('background-aerial')), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('background-aerial')));
    await t.pumpAndSettle();
    expect(t.takeException(), isNull);
    await tapKey(t, 'place-1');
    expect(find.descendant(of: find.byKey(const ValueKey('place-dialog')), matching: find.byKey(const ValueKey('background-map'))), findsOneWidget);
  });

  testWidgets('phone width: the card stacks without overflow, map included', (t) async {
    await open(t, size: const Size(390, 4200));
    await tapKey(t, 'show-map');
    expect(find.byKey(const ValueKey('map')), findsOneWidget);
    expect(t.takeException(), isNull);
  });
}
