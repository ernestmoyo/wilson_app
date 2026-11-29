// Certificate expiry by kind (docs/20261129-expiry/CHANGE_GRAPH.md, B1-B3).

import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/models/certificate_expiry.dart';
import 'package:assure_field/models/job.dart';

void main() {
  final issued = DateTime(2026, 11, 29);

  test('classes 6 and 8: 12 months by default (Bryan, 29 Nov), up to 36 allowed', () {
    final r = ExpiryRule.forJob(classKey: 'class_6_8', kind: 'location');
    expect(r.months, 12);
    expect(r.maxMonths, 36);
    expect(r.defaultFor(issued), DateTime(2027, 11, 29));
    expect(r.overMax(issued, DateTime(2029, 11, 29)), isNull, reason: '36 months is allowed');
  });

  test('LPG (class 2.1.1) is named on class 2 jobs only (adviser round 2)', () {
    final two = ExpiryRule.forJob(classKey: 'class_2_3', kind: 'location');
    expect(two.hint, contains('LPG'));
    expect(two.overMax(issued, DateTime(2028, 1, 1)), contains('LPG'));
    for (final k in ['class_5_1', 'class_3_2_4']) {
      final r = ExpiryRule.forJob(classKey: k, kind: 'location');
      expect(r.hint, isNot(contains('LPG')), reason: k);
      expect(r.overMax(issued, DateTime(2028, 1, 1)), allOf(isNot(contains('LPG')), contains('WorkSafe')), reason: k);
    }
  });

  test('classes 2 to 5: 12 months', () {
    for (final k in ['class_2_3', 'class_5_1', 'class_3_2_4']) {
      final r = ExpiryRule.forJob(classKey: k, kind: 'location');
      expect(r.months, 12, reason: k);
      expect(r.maxMonths, 12, reason: k);
      expect(r.defaultFor(issued), DateTime(2027, 11, 29), reason: k);
    }
  });

  test('certified handler: 5 years (Bryan, 29 Nov); longer is flagged', () {
    final r = ExpiryRule.forJob(classKey: 'handler_6', kind: 'handler');
    expect(r.months, 60);
    expect(r.maxMonths, 60);
    expect(r.defaultFor(issued), DateTime(2031, 11, 29));
    expect(r.overMax(issued, DateTime(2032, 1, 1)), contains('5 years'));
  });

  test('cylinder and container keep 1 year, with no regulation maximum checked', () {
    for (final (k, kind) in [('cylinder_fern', 'cylinder'), ('scs_process_containers', 'container')]) {
      final r = ExpiryRule.forJob(classKey: k, kind: kind);
      expect(r.months, 12, reason: k);
      expect(r.maxMonths, isNull, reason: k);
    }
  });

  test('an unknown set falls back to 1 year, no maximum', () {
    final r = ExpiryRule.forJob(classKey: null, kind: 'location');
    expect(r.months, 12);
    expect(r.maxMonths, isNull);
  });

  test('month arithmetic clamps to the end of the month, never past it', () {
    expect(addMonths(DateTime(2028, 2, 29), 12), DateTime(2029, 2, 28));
    expect(addMonths(DateTime(2026, 8, 31), 36), DateTime(2029, 8, 31));
    expect(addMonths(DateTime(2026, 1, 31), 1), DateTime(2026, 2, 28));
  });

  test('a refused job in monitoring is not told to renew (adviser round 2, point 3)', () {
    expect(ProcessStage.nextAction('monitoring', certificateDecision: 'refused'), isNot(contains('Renewal')));
    expect(ProcessStage.nextAction('monitoring', certificateDecision: 'granted'), contains('Renewal'));
    expect(ProcessStage.nextAction('monitoring', certificateDecision: 'conditional'), contains('conditions'));
  });

  test('over the maximum is flagged; at the maximum is not', () {
    final r = ExpiryRule.forJob(classKey: 'class_2_3', kind: 'location');
    expect(r.overMax(issued, DateTime(2027, 11, 29)), isNull);
    final note = r.overMax(issued, DateTime(2027, 11, 30));
    expect(note, isNotNull);
    // Worded by period: the clause numbers wait on a re-read of the
    // Regulations (adviser 29 Nov, point 4).
    expect(note, contains('300 kg LPG'));
    expect(note, contains('WorkSafe'));
    final six = ExpiryRule.forJob(classKey: 'class_6_8', kind: 'location');
    expect(six.overMax(issued, DateTime(2029, 11, 29)), isNull);
    expect(six.overMax(issued, DateTime(2029, 11, 30)), contains('36 months'));
  });
}
