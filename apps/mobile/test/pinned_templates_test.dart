// Phase 0 of the site plan / SCS change (docs/20261117/CHANGE_GRAPH.md B2,
// F2): a job whose inspection is open shows the check sheets it was opened
// on, never a sheet added to its class afterwards.

import 'package:flutter_test/flutter_test.dart';

import 'package:assure_field/bootstrap.dart';

void main() {
  test('no pins yet (a new job): the class set, as before', () {
    expect(templatesForJob('class_6_8', null).map((t) => t.code), templatesFor('class_6_8').map((t) => t.code));
    expect(templatesForJob('class_6_8', const []).map((t) => t.code), templatesFor('class_6_8').map((t) => t.code));
  });

  test('an open inspection shows only its pinned sheets, in the set order', () {
    final set = templatesFor('class_6_8').map((t) => t.code).toList();
    expect(templatesForJob('class_6_8', [set.last, set.first]).map((t) => t.code), [set.first, set.last]);
    expect(templatesForJob('class_6_8', [set.first]).map((t) => t.code), [set.first],
        reason: 'a sheet added to the class later never appears on an inspection opened before it');
  });

  test('a pinned code this app does not know is skipped, not a crash', () {
    final set = templatesFor('class_6_8').map((t) => t.code).toList();
    expect(templatesForJob('class_6_8', [set.first, 'a-sheet-from-a-newer-server']).map((t) => t.code), [set.first]);
  });

  test('an open inspection with no pins (older data) never shows the site plan tab', () {
    final codes = templatesForJob('class_6_8', null, open: true).map((t) => t.code).toList();
    expect(codes.contains('site-plan'), isFalse);
    expect(templatesForJob('class_6_8', null).map((t) => t.code).contains('site-plan'), isTrue, reason: 'a new job gets the tab');
  });

  test('pins this build does not know at all fall back to the class sheets, never an empty sheet', () {
    final codes = templatesForJob('class_6_8', ['from-a-newer-server']).map((t) => t.code).toList();
    expect(codes, isNotEmpty);
    expect(codes.contains('site-plan'), isFalse);
  });
}
