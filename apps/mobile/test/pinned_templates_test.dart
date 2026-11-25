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

  // 24 Nov 2026 (docs/20261124-tatenda-standard, B5): a superseded pin shows
  // the wording it was opened on, sent by the server, not the compiled text.
  group('pinned wording of a superseded revision', () {
    const cls = 'wks17-class-2-and-3-1-substances';
    Map<String, dynamic> pinnedSheet() {
      final compiled = templatesFor('class_2_3').firstWhere((t) => t.code == cls);
      return {
        'code': cls,
        'revision': 2,
        'sections': [
          for (final s in compiled.sections)
            {
              'ordinal': s.ordinal,
              'number': s.number,
              'title': s.title,
              'items': [
                for (final i in s.items)
                  {
                    'ordinal': i.ordinal,
                    'number': i.number,
                    'regulation_refs': i.regulationRefs,
                    'regulation_refs_by_class': i.regulationRefsByClass,
                    'regulation_raw': i.regulationRaw,
                    'guidance_url': i.guidanceUrl,
                    'action': s.ordinal == 3 && i.ordinal == 1 ? 'OLD WORDING as opened' : i.action,
                    'records': i.records,
                    'evidence_required': i.evidenceRequired,
                  }
              ],
            }
        ],
      };
    }

    final pins = templatesFor('class_2_3').map((t) => t.code).toList();

    test('the pinned sheet\'s items replace the compiled ones; other sheets are untouched', () {
      final ts = templatesForJob('class_2_3', pins, open: true, pinnedSheets: [pinnedSheet()]);
      final c = ts.firstWhere((t) => t.code == cls);
      final item = c.sections.firstWhere((s) => s.ordinal == 3).items.firstWhere((i) => i.ordinal == 1);
      expect(item.action, 'OLD WORDING as opened');
      expect(c.revision, 2);
      final compiled = templatesFor('class_2_3').firstWhere((t) => t.code == cls);
      expect(c.itemCount, compiled.itemCount);
      expect(c.title, compiled.title, reason: 'sheet nodes stay the compiled ones');
      final general = ts.firstWhere((t) => t.code == 'wks17-general');
      expect(identical(general, templatesFor('class_2_3').firstWhere((t) => t.code == 'wks17-general')), isTrue);
    });

    test('no pinned sheets: the compiled templates, exactly as before', () {
      final a = templatesForJob('class_2_3', pins, open: true);
      final b = templatesForJob('class_2_3', pins, open: true, pinnedSheets: const []);
      for (var k = 0; k < a.length; k++) {
        expect(identical(a[k], b[k]), isTrue);
      }
    });

    test('a malformed pinned sheet is ignored, never a crash or an empty sheet', () {
      final ts = templatesForJob('class_2_3', pins, open: true, pinnedSheets: [
        {'code': cls, 'sections': 'nonsense'},
        {'code': cls, 'sections': []},
        'not a map',
        {'code': 'a-sheet-this-build-does-not-know', 'sections': []},
      ]);
      final compiled = templatesFor('class_2_3').firstWhere((t) => t.code == cls);
      expect(ts.firstWhere((t) => t.code == cls).itemCount, compiled.itemCount);
    });
  });

  test('pins this build does not know at all fall back to the class sheets, never an empty sheet', () {
    final codes = templatesForJob('class_6_8', ['from-a-newer-server']).map((t) => t.code).toList();
    expect(codes, isNotEmpty);
    expect(codes.contains('site-plan'), isFalse);
  });
}
