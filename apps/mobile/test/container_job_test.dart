// Process containers (25 Nov 2026, docs/20261125-scs): the New job dialog for
// a stationary container job, and the issuance check that offers only what
// the set may decide.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/app.dart';
import 'package:assure_field/auth/session.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/widgets/ui.dart';

import 'fake_server.dart';

SessionStore signedIn() => MemorySessionStore()
  ..save(const Session(token: 'test-token', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', authorisationNumber: 'TST100250'));

void main() {
  testWidgets('New job, process container: one of new / pre-2006, peer review locked on, the sheet\'s own subject labels', (tester) async {
    tester.view.physicalSize = const Size(1200, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    final server = FakeServer()..noJobs = true;
    server.substances.clear();
    final api = ApiClient(baseUrl: Uri.parse('http://fake.test'), deviceId: 'd', httpClient: server.client_());
    await tester.pumpWidget(AssureFieldApp(app: AppSession(store: signedIn(), api: api, outboxStore: InMemoryOutboxStore())));
    await tester.pumpAndSettle();

    await tester.tap(find.widgetWithText(FilledButton, 'New job').first);
    await tester.pumpAndSettle();
    // Typed first, as a person would; the client field's suggestions overlay
    // must not be open when the set dropdown is.
    await tester.enterText(find.byKey(const ValueKey('nj-legal')), 'Example Chemicals Limited');
    await tester.enterText(find.byKey(const ValueKey('nj-address')), '7 Container Road');
    await tester.enterText(find.byKey(const ValueKey('nj-sub-0-name')), 'Sodium hydroxide 50 %');
    await tester.enterText(find.byKey(const ValueKey('nj-sub-0-class')), '8.2B');
    await tester.ensureVisible(find.byKey(const ValueKey('nj-class')));
    await tester.tap(find.byKey(const ValueKey('nj-class')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Stationary container system: process container').last);
    await tester.pumpAndSettle();

    // Pick-one: choosing pre-2006 after "from 2006" replaces it.
    await tester.tap(find.byKey(const ValueKey('nj-choice-from_2006')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('nj-choice-pre_2006')));
    await tester.pumpAndSettle();
    expect(tester.widget<FilterChip>(find.byKey(const ValueKey('nj-choice-from_2006'))).selected, isFalse);
    expect(tester.widget<FilterChip>(find.byKey(const ValueKey('nj-choice-pre_2006'))).selected, isTrue);

    // Peer review: shown on and locked; the location tick is not offered.
    await tester.ensureVisible(find.byKey(const ValueKey('nj-peer-review-always')));
    final tile = tester.widget<CheckboxListTile>(find.byKey(const ValueKey('nj-peer-review-always')));
    expect(tile.value, isTrue);
    expect(tile.onChanged, isNull);
    expect(find.byKey(const ValueKey('nj-peer-review')), findsNothing);

    expect(find.textContaining('Process container ID / name'), findsOneWidget);
    await tester.enterText(find.byKey(const ValueKey('nj-location')), 'PC-01 mixing vessel');
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const ValueKey('nj-create')));
    await tester.tap(find.byKey(const ValueKey('nj-create')));
    await tester.pumpAndSettle();

    final body = server.created.single;
    expect(body['classKey'], 'scs_process_containers');
    expect(body['scopeChoices'], ['pre_2006']);
    expect(body['peerReviewRequired'], isTrue);
    expect(body['subject'], {
      'Legal Entity Name': 'Example Chemicals Limited',
      'Site / Location Address': '7 Container Road',
      'Container ID / Name': 'PC-01 mixing vessel',
      'Hazardous Substance(s), HSNO Classifications and Approval Numbers': 'Sodium hydroxide 50 % (8.2B)',
    });
  });

  test('issuance check: a set without conditional certificates can still refuse; older servers keep all three', () {
    const container = IssuanceCheck(canGrant: false, canIssueConditional: false, unresolvedNonCompliances: 1, blockers: [], decisions: ['granted', 'refused']);
    expect(container.canRefuse, isTrue);
    const blocked = IssuanceCheck(canGrant: false, canIssueConditional: false, unresolvedNonCompliances: 0, blockers: [Blocker(reason: 'x')], decisions: ['granted', 'refused']);
    expect(blocked.canRefuse, isFalse);
    const old = IssuanceCheck(canGrant: true, canIssueConditional: true, unresolvedNonCompliances: 0, blockers: []);
    expect(old.decisions, ['granted', 'conditional', 'refused']);
  });

  test('sheet names: the process container and site plan tabs are named, never "Class sheet"', () {
    expect(Wording.sheetName('scs-process-containers'), 'Process container');
    expect(Wording.itemRef('scs-process-containers', 4, 2), 'Process container 4.2');
    expect(Wording.sheetName('site-plan'), 'Site plan');
  });
}
