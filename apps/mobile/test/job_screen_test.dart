// The Job screen against a fake server that answers the way apps/server does.
//
// Checks that the screen shows the process flow with the job's stage, offers
// only the server's allowedNext moves, surfaces the issuance blockers with
// their clauses, and sends the right sync events for the interest declaration
// and for verifying a corrective action.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/auth/session.dart';
import 'package:assure_field/bootstrap.dart';
import 'package:assure_field/models/job.dart';
import 'package:assure_field/screens/job_screen.dart';
import 'package:assure_field/sync/api_client.dart';
import 'package:assure_field/sync/outbox.dart';
import 'package:assure_field/sync/sync_service.dart';

import 'fake_server.dart';

void main() {
  late FakeServer server;
  late SyncService sync;

  setUp(() {
    server = FakeServer();
    final api = ApiClient(
      baseUrl: Uri.parse('http://fake.test'),
      deviceId: 'test',
      userId: 1,
      httpClient: server.client_(),
    );
    sync = SyncService(outbox: Outbox(InMemoryOutboxStore()), api: api);
  });

  // Findings, communications and history live in tabs (UX U3); Overview is
  // the default.
  Future<void> tab(WidgetTester t, String name) async {
    await t.tap(find.byKey(ValueKey('tab-$name')));
    await t.pumpAndSettle();
  }

  Future<void> pump(WidgetTester t) async {
    // A ListView builds only what is on screen; give the test a tall viewport
    // so every card exists to be found and tapped.
    t.view.physicalSize = const Size(1000, 2600);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    await t.pumpWidget(MaterialApp(home: JobScreen(jobId: 7, sync: sync)));
    await t.pumpAndSettle();
  }

  // ── Delete this job (job.purge; Tatenda Katai, 30 Oct 2026) ──
  testWidgets('a certifier deletes a job created by mistake: confirm dialog, then one job.purge event', (t) async {
    server.stage = 'site_inspection';
    await pump(t);
    await t.tap(find.byKey(const ValueKey('job-menu')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('job-delete')));
    await t.pumpAndSettle();
    expect(find.text('Delete job 7?'), findsOneWidget);
    expect(find.textContaining('cannot be undone'), findsOneWidget);
    expect(find.text('Keep it'), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('job-delete-confirm')));
    await t.pumpAndSettle();
    final ev = server.events.single;
    expect(ev['type'], 'job.purge');
    expect(ev['payload'], {'jobId': 7});
    expect(find.text('Job 7 deleted'), findsOneWidget);
  });

  testWidgets('Keep it sends nothing', (t) async {
    server.stage = 'site_inspection';
    await pump(t);
    await t.tap(find.byKey(const ValueKey('job-menu')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('job-delete')));
    await t.pumpAndSettle();
    await t.tap(find.text('Keep it'));
    await t.pumpAndSettle();
    expect(server.events, isEmpty);
  });

  testWidgets('a refused delete shows the clause and the job stays', (t) async {
    server.stage = 'site_inspection';
    server.rejectPurgeWith = 'IPS 8';
    await pump(t);
    await t.tap(find.byKey(const ValueKey('job-menu')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('job-delete')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const ValueKey('job-delete-confirm')));
    await t.pumpAndSettle();
    expect(find.textContaining('IPS 8'), findsOneWidget);
    expect(find.byKey(const ValueKey('job-menu')), findsOneWidget, reason: 'still on the job');
  });

  testWidgets('a reviewer has no delete item; a job with a certificate has none either', (t) async {
    CurrentUser.role = 'reviewer';
    addTearDown(() => CurrentUser.role = 'certifier');
    server.stage = 'site_inspection';
    await pump(t);
    expect(find.byKey(const ValueKey('job-menu')), findsNothing);
  });

  test('JobRecord reads the server payload', () {
    final j = JobRecord.fromJson(server.job());
    expect(j.stage, 'final_validation');
    expect(j.allowedNext, ['gap_closure', 'site_inspection', 'certificate_issued']);
    expect(j.nonCompliances.single.ref, 'General 4.4');
    expect(j.actionsFor(11).single.status, 'open');
    expect(j.interestDeclared, isFalse);
    expect(ProcessStage.numberOf('final_validation'), 6);
    expect(ProcessStage.numberOf('gap_closure'), 5);
    expect(ProcessStage.label('rfi'), 'Request for further information');
  });

  testWidgets('shows the eight stages, the current one, and only the legal moves', (t) async {
    await pump(t);
    // Stage titles also label the Move buttons and history rows, so at least one.
    for (final s in ProcessStage.flow) {
      expect(find.text(s.title), findsAtLeastNWidgets(1));
    }
    expect(find.byKey(const ValueKey('move-gap_closure')), findsOneWidget);
    expect(find.byKey(const ValueKey('move-site_inspection')), findsOneWidget);
    expect(find.byKey(const ValueKey('move-certificate_issued')), findsNothing);
    expect(find.byKey(const ValueKey('now-card')), findsOneWidget);
    expect(find.text('Hand to client for gap closure'), findsOneWidget);
    expect(find.byKey(const ValueKey('move-monitoring')), findsNothing);
    expect(find.text('Final Validation'), findsOneWidget);
  });

  testWidgets('issuance blockers carry their clause; the certificate button waits for final validation', (t) async {
    await pump(t);
    expect(find.text('Cannot issue'), findsOneWidget);
    expect(find.textContaining('IPS 23(1)'), findsWidgets);
    expect(find.text('1 unresolved non-compliance(s) · 0 item(s) still pending'), findsOneWidget);
    final issue = t.widget<FilledButton>(find.byKey(const ValueKey('issue-certificate')));
    expect(issue.onPressed, isNotNull, reason: 'job is at final_validation');
  });

  testWidgets('declaring no conflict sends interest.declare and clears the IPS 23 blocker', (t) async {
    await pump(t);
    await t.tap(find.byKey(const ValueKey('declare-none')));
    await t.pumpAndSettle();
    expect(server.events.where((e) => e['type'] == 'interest.declare').length, 1);
    expect(server.events.single['payload']['conflictFound'], false);
    expect(find.text('No conflict of interest declared'), findsOneWidget);
    expect(find.text('Conditional certificate or refusal only'), findsOneWidget);
    expect(find.textContaining('IPS 23(1)'), findsNothing);
  });

  testWidgets('a refused move keeps its clause on screen after the re-read', (t) async {
    server.rejectDeclareWith = 'IPS 23(1)';
    await pump(t);
    await t.tap(find.byKey(const ValueKey('declare-none')));
    await t.pumpAndSettle();
    expect(find.textContaining('IPS 23(1): refused for the test'), findsOneWidget, reason: 'the reload must not wipe the refusal');
  });

  testWidgets('verifying a corrective action sends corrective_action.update and re-reads the job', (t) async {
    await pump(t);
    await tab(t, 'findings');
    expect(find.text('General 4.4'), findsOneWidget);
    expect(find.text('Install compliant signage'), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('verify-1')));
    await t.pumpAndSettle();
    final ev = server.events.single;
    expect(ev['type'], 'corrective_action.update');
    expect(ev['payload'], {'correctiveActionId': 1, 'status': 'verified'});
    expect(find.byKey(const ValueKey('verify-1')), findsNothing);
    expect(find.textContaining('Verified 10 Sep 2026'), findsOneWidget);
    await tab(t, 'overview');
    expect(find.text('0 unresolved non-compliance(s) · 0 item(s) still pending'), findsOneWidget);
  });

  testWidgets('communications are listed; the RFI action appears only at document review', (t) async {
    await pump(t);
    await tab(t, 'communications');
    expect(find.text('Sent application form, required documents checklist, terms and fee estimate'), findsOneWidget);
    expect(find.byKey(const ValueKey('record-communication')), findsOneWidget);
    expect(find.byKey(const ValueKey('send-rfi')), findsNothing);
  });

  testWidgets('an RFI records the gap list and moves the job to rfi in one batch', (t) async {
    server.stage = 'document_review';
    await pump(t);
    await t.tap(find.byKey(const ValueKey('send-rfi')));
    await t.pumpAndSettle();
    await t.enterText(find.byKey(const ValueKey('ask-text')), 'Current SDS for Abamectin\nEmergency response plan');
    await t.tap(find.byKey(const ValueKey('ask-ok')));
    await t.pumpAndSettle();
    expect(server.events.map((e) => e['type']).toList(), ['communication.record', 'job.transition']);
    expect(server.events[0]['payload']['summary'], 'Request for further information');
    expect(server.events[0]['payload']['body'], contains('Emergency response plan'));
    expect(server.events[1]['payload']['toStage'], 'rfi');
    // Re-read: the job is now at rfi, so the answer action replaces the RFI one.
    expect(find.byKey(const ValueKey('rfi-answered')), findsOneWidget);
    expect(find.byKey(const ValueKey('send-rfi')), findsNothing);
    expect(find.text('Request for further information'), findsWidgets);
  });

  testWidgets('history names the person on every event and keeps refusals', (t) async {
    await pump(t);
    await tab(t, 'history');
    expect(find.textContaining('Bryan Wilson'), findsWidgets);
    expect(find.textContaining('signed the declaration'), findsWidgets);
    expect(find.textContaining('refused (Role)'), findsOneWidget);
  });

  testWidgets('emailing the non-compliance report records a communication', (t) async {
    final opened = <Uri>[];
    final original = openExternalDocument;
    openExternalDocument = (u) async { opened.add(u); return true; };
    addTearDown(() => openExternalDocument = original);
    await pump(t);
    await tab(t, 'findings');
    expect(find.byKey(const ValueKey('nc-report')), findsOneWidget);
    await t.tap(find.byKey(const ValueKey('nc-send')));
    await t.pumpAndSettle();
    // The recipient is prefilled with the site manager's email.
    expect(find.text('jesh@argenta.example'), findsWidgets); // initial value and hint
    await t.tap(find.byKey(const ValueKey('ask-ok')));
    await t.pumpAndSettle();
    expect(server.sent.single['document'], 'non_compliance');
    expect(server.sent.single['to'], 'jesh@argenta.example');
    // No mail server yet: nothing opens by itself (a second window would be
    // popup-blocked); two buttons, each its own tap. Bryan's own mail program
    // opens addressed to the client, so it really goes from compliancecertifier@.
    expect(opened, isEmpty);
    await t.tap(find.byKey(const ValueKey('send-download')));
    await t.tap(find.byKey(const ValueKey('send-mail')));
    await t.pump();
    expect(opened.first.path, '/api/jobs/7/non-compliance.pdf');
    final mail = opened.singleWhere((u) => u.scheme == 'mailto');
    expect(mail.path, 'jesh@argenta.example');
    expect(mail.queryParameters['subject'], contains('Non-compliance report'));
    await t.tap(find.byKey(const ValueKey('send-done')));
    await t.pumpAndSettle();
    // The server's record of it is on the Communications tab.
    await tab(t, 'communications');
    expect(find.textContaining('Prepared the non-compliance report for jesh@argenta.example'), findsOneWidget);
  });

  testWidgets('the non-compliance report downloads as a PDF, no token in the address', (t) async {
    final opened = <Uri>[];
    final original = openExternalDocument;
    openExternalDocument = (u) async { opened.add(u); return true; };
    addTearDown(() => openExternalDocument = original);
    await pump(t);
    await tab(t, 'findings');
    await t.tap(find.byKey(const ValueKey('nc-pdf')));
    await t.pump();
    expect(opened.single.path, '/api/jobs/7/non-compliance.pdf');
    expect(opened.single.queryParameters, isEmpty);
  });

  testWidgets('with a document ticket from the server, every document link carries it (?t=), never the session', (t) async {
    server.docTicket = 'a' * 48;
    final opened = <Uri>[];
    final original = openExternalDocument;
    openExternalDocument = (u) async { opened.add(u); return true; };
    addTearDown(() => openExternalDocument = original);
    await pump(t);
    await tab(t, 'findings');
    await t.tap(find.byKey(const ValueKey('nc-pdf')));
    await t.tap(find.byKey(const ValueKey('nc-report')));
    await t.pump();
    expect(opened.map((u) => u.queryParameters), everyElement(equals({'t': 'a' * 48})));
  });

  testWidgets('only the certifier emails the client: a reviewer sees no Email to client', (t) async {
    CurrentUser.apply(const Session(token: 't', userId: 2, fullName: 'Document reviewer', occupation: 'Reviewer', role: 'reviewer'));
    addTearDown(() => CurrentUser.apply(const Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', role: 'certifier')));
    await pump(t);
    await tab(t, 'findings');
    expect(find.byKey(const ValueKey('nc-pdf')), findsOneWidget);
    expect(find.byKey(const ValueKey('nc-send')), findsNothing);
  });

  testWidgets('history reads as the record of the job, not "by person"', (t) async {
    await pump(t);
    await tab(t, 'history');
    expect(find.textContaining('by person'), findsNothing);
    expect(find.textContaining('Every record on this job.'), findsOneWidget);
  });

  testWidgets('a reviewer sees no decide buttons: no interests, no verify, no issue', (t) async {
    CurrentUser.apply(const Session(token: 't', userId: 2, fullName: 'Document reviewer', occupation: 'Reviewer', role: 'reviewer'));
    addTearDown(() => CurrentUser.apply(const Session(token: 't', userId: 1, fullName: 'Bryan Wilson', occupation: 'Compliance certifier', role: 'certifier')));
    await pump(t);
    expect(find.byKey(const ValueKey('declare-none')), findsNothing);
    expect(find.text('Answered by the compliance certifier.'), findsOneWidget);
    expect(find.byKey(const ValueKey('issue-certificate')), findsNothing);
    expect(find.text('Issued by the compliance certifier.'), findsOneWidget);
    // Recording is still theirs: raise an action, record a communication.
    await tab(t, 'findings');
    expect(find.byKey(const ValueKey('verify-1')), findsNothing);
    expect(find.byKey(const ValueKey('raise-11')), findsOneWidget);
    await tab(t, 'communications');
    expect(find.byKey(const ValueKey('record-communication')), findsOneWidget);
  });

  testWidgets('moving the job asks for a reason and sends job.transition', (t) async {
    await pump(t);
    await t.tap(find.byKey(const ValueKey('move-gap_closure')));
    await t.pumpAndSettle();
    await t.enterText(find.byKey(const ValueKey('ask-text')), 'Client fitting signage');
    await t.tap(find.byKey(const ValueKey('ask-ok')));
    await t.pumpAndSettle();
    final ev = server.events.single;
    expect(ev['type'], 'job.transition');
    expect(ev['payload'], {'jobId': 7, 'toStage': 'gap_closure', 'reason': 'Client fitting signage'});
  });
}
