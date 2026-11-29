import 'package:flutter/material.dart';

import '../models/dashboard.dart';
import '../models/insights.dart';
import '../models/places.dart' show MapFocus;
import '../sync/api_client.dart';
import '../sync/sync_service.dart';
import '../theme.dart';
import 'map_panel.dart';

/// The Overview above the clients (docs/20261129-landing, Q2): four key
/// figures, the pipeline, where sites fail, renewals ahead and certificates
/// issued, all following one class filter. Charts are drawn here (B4); a
/// chart with too little behind it becomes a sentence (B5, B9). When the
/// numbers cannot be had, the panel steps aside and the board carries on.
class OverviewPanel extends StatefulWidget {
  final ApiClient api;

  /// Records a site's place on the map; null hides Place.
  final SyncService? sync;
  final bool canPlace;

  /// Bumped by the board on every reload, so the figures follow it.
  final int refresh;
  const OverviewPanel({super.key, required this.api, this.sync, this.canPlace = true, this.refresh = 0});

  @override
  State<OverviewPanel> createState() => _OverviewPanelState();
}

class _OverviewPanelState extends State<OverviewPanel> {
  Insights? _data;
  List<SheetSet> _sets = const [];
  String? _class;
  bool _failed = false;

  /// A tapped figure or stage: the map shows its sites (Phase 2b).
  MapFocus? _focus;

  @override
  void initState() {
    super.initState();
    _load();
    widget.api.sheetSets().then((s) {
      if (mounted) setState(() => _sets = s);
    }, onError: (_) {});
  }

  @override
  void didUpdateWidget(OverviewPanel old) {
    super.didUpdateWidget(old);
    if (old.refresh != widget.refresh) _load();
  }

  Future<void> _load() async {
    // Only the answer for the class still chosen is shown: two quick taps
    // never leave one class's numbers under another's chip (adviser 5).
    final want = _class;
    try {
      final q = want == null ? '' : '?class=${Uri.encodeQueryComponent(want)}';
      final j = await widget.api.getJson('/api/insights$q') as Map<String, dynamic>;
      if (!mounted || want != _class) return;
      setState(() {
        _data = Insights.fromJson(j);
        _failed = false;
      });
    } catch (_) {
      if (mounted && want == _class) setState(() => _failed = true);
    }
  }

  void _pick(String? key) {
    if (key == _class) return;
    setState(() {
      _class = key;
      _data = null; // never the old class's numbers under the new chip
      _failed = false;
    });
    _load();
  }

  void _retry() {
    setState(() => _failed = false);
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final d = _data;
    final t = Theme.of(context).textTheme;
    final header = Padding(
      padding: const EdgeInsets.only(top: Space.lg, bottom: Space.sm),
      child: Wrap(
        spacing: Space.md,
        runSpacing: Space.sm,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          Text('Overview', style: t.titleLarge),
          _classChips(),
        ],
      ),
    );
    // Could not load: say so and offer a retry; the board below carries on (adviser 6).
    if (_failed) {
      return Column(key: const ValueKey('overview'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        header,
        Row(key: const ValueKey('overview-error'), children: [
          Expanded(child: Text('The overview could not be loaded.', style: t.bodyMedium?.copyWith(color: Neutral.body))),
          TextButton(key: const ValueKey('overview-retry'), onPressed: _retry, child: const Text('Retry')),
        ]),
      ]);
    }
    if (d == null) {
      return Column(key: const ValueKey('overview'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        header,
        const LinearProgressIndicator(minHeight: 2),
      ]);
    }
    return Column(
      key: const ValueKey('overview'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        header,
        LayoutBuilder(builder: (context, box) {
          final w = box.maxWidth;
          final cols = w >= 1000 ? 5 : (w >= 720 ? 3 : 2);
          final tileW = (w - Space.md * (cols - 1)) / cols;
          final tot = d.totals;
          final tiles = [
            // "In progress", not "active": the greeting's "active jobs" counts
            // all open work, issued and monitored jobs included.
            _Kpi('kpi-active', 'Jobs in progress', tot.activeJobs, 'Not yet decided · ${tot.waitingOnClient} waiting on the client',
                focus: MapFocus('active', 'Jobs in progress', expected: tot.activeJobs)),
            _Kpi('kpi-in-force', 'Certificates in force', tot.inForce, 'Latest per location, not expired',
                focus: MapFocus('inForce', 'Certificates in force', expected: tot.inForce, countsLocations: true)),
            // The same count as the renewal reminders: due within 180 days,
            // lapsed and not renewed included (adviser 2).
            _Kpi('kpi-renewals', 'Renewals due in 6 months', tot.renewalsDue,
                tot.lapsed > 0 ? '${tot.lapsed} already lapsed, not renewed' : 'Start 3 to 6 months before expiry',
                tone: tot.lapsed > 0 ? Tone.bad : (tot.renewalsDue > 0 ? Tone.warn : null),
                focus: MapFocus('renewals', 'Renewals due in 6 months', expected: tot.renewalsDue, countsLocations: true)),
            // Counts findings, not jobs: the map shows the sites holding them.
            _Kpi('kpi-open-nc', 'Open non-compliances', tot.openNonCompliances,
                '${tot.overdueActions} corrective action${tot.overdueActions == 1 ? '' : 's'} overdue',
                tone: tot.overdueActions > 0 ? Tone.bad : null,
                focus: const MapFocus('openNc', 'Open non-compliances')),
            // reg 6.22(5): 15 working days from issue to WorkSafe's register.
            _Kpi('kpi-register', 'WorkSafe register', tot.registerOpen,
                tot.registerOverdue > 0 ? '${tot.registerOverdue} past 15 working days' : 'Entries to make within 15 working days',
                tone: tot.registerOverdue > 0 ? Tone.bad : null),
          ];
          return Wrap(
            spacing: Space.md,
            runSpacing: Space.md,
            children: [for (final k in tiles) SizedBox(width: tileW, child: _kpiTile(k))],
          );
        }),
        const SizedBox(height: Space.md),
        // Where the work is (Phase 2): follows the class chips.
        MapPanel(
          api: widget.api,
          sync: widget.sync,
          classKey: _class,
          refresh: widget.refresh,
          canPlace: widget.canPlace,
          focus: _focus,
          onClearFocus: () => setState(() => _focus = null),
        ),
        const SizedBox(height: Space.md),
        LayoutBuilder(builder: (context, box) {
          final two = box.maxWidth >= 720;
          final w = two ? (box.maxWidth - Space.md) / 2 : box.maxWidth;
          return Wrap(spacing: Space.md, runSpacing: Space.md, children: [
            SizedBox(width: w, child: _card('pipeline', 'Pipeline', 'Jobs at each stage now', _pipeline(d))),
            SizedBox(width: w, child: _card('fails', 'Where sites fail', _failsSubtitle(d), _fails(d))),
            SizedBox(width: w, child: _card('renewals', 'Renewals ahead', _renewalsLine(d), _renewals(d))),
            SizedBox(width: w, child: _card('issued', 'Certificates issued', _issuedLine(d), _issued(d))),
          ]);
        }),
      ],
    );
  }

  Widget _classChips() {
    // A short name that two sets share (the two cylinder sets) falls back to
    // each set's full name, so no two chips read the same.
    final shorts = [for (final s in _sets) _short(s)];
    final chips = <(String?, String)>[
      (null, 'All classes'),
      for (final (i, s) in _sets.indexed) (s.key, shorts.where((x) => x == shorts[i]).length > 1 ? s.name : shorts[i]),
    ];
    return Wrap(spacing: Space.xs, runSpacing: Space.xs, children: [
      for (final (key, label) in chips)
        ChoiceChip(
          key: ValueKey('overview-class-${key ?? 'all'}'),
          label: Text(label),
          selected: _class == key,
          onSelected: (_) => _pick(key),
        ),
    ]);
  }

  /// "Location: classes 6 or 8" → "Classes 6 or 8"; others keep their name
  /// before any colon detail.
  static String _short(SheetSet s) {
    final n = s.name;
    if (n.startsWith('Location: ')) {
      final rest = n.substring('Location: '.length);
      return rest[0].toUpperCase() + rest.substring(1);
    }
    return n.split(':').first;
  }

  /// Tap a figure (or a stage) to see its sites on the map; tap it again to
  /// see everything (Phase 2b).
  void _toggleFocus(MapFocus f) => setState(() => _focus = _focus == f ? null : f);

  Widget _kpiTile(_Kpi k) {
    final t = Theme.of(context).textTheme;
    final tone = k.tone;
    final selected = k.focus != null && _focus == k.focus;
    final tile = Container(
      key: ValueKey(k.key),
      padding: const EdgeInsets.all(Space.lg),
      decoration: BoxDecoration(
        color: selected ? Neutral.tint : Colors.white,
        borderRadius: BorderRadius.circular(Radii.md),
        border: Border.all(color: selected ? Brand.ribbon : Neutral.line, width: selected ? 2 : 1),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(k.label, style: t.bodySmall),
        const SizedBox(height: Space.xs),
        Text('${k.value}', style: t.headlineMedium?.copyWith(fontWeight: FontWeight.w600, color: Neutral.strong)),
        const SizedBox(height: Space.xs),
        Text(k.note, style: t.bodySmall?.copyWith(color: tone?.fg ?? Neutral.body)),
      ]),
    );
    final f = k.focus;
    if (f == null) return tile;
    return Semantics(
      button: true,
      selected: selected,
      hint: 'Show these on the map',
      child: InkWell(key: ValueKey('${k.key}-tap'), onTap: () => _toggleFocus(f), borderRadius: BorderRadius.circular(Radii.md), child: tile),
    );
  }

  Widget _card(String key, String title, String subtitle, Widget child) {
    final t = Theme.of(context).textTheme;
    return Container(
      key: ValueKey(key),
      padding: const EdgeInsets.all(Space.lg),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(Radii.md),
        border: Border.all(color: Neutral.line),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text(title, style: t.titleMedium),
        const SizedBox(height: 2),
        Text(subtitle, style: t.bodySmall),
        const SizedBox(height: Space.md),
        child,
      ]),
    );
  }

  Widget _barRow(String label, String value, double fraction, Color color, {Key? key, VoidCallback? onTap, bool selected = false}) {
    final t = Theme.of(context).textTheme;
    final row = Padding(
      padding: const EdgeInsets.only(bottom: Space.sm),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Expanded(child: Text(label, style: t.bodyMedium?.copyWith(fontWeight: selected ? FontWeight.w700 : null))),
          Text(value, style: t.bodySmall?.copyWith(color: Neutral.strong, fontWeight: FontWeight.w600)),
        ]),
        const SizedBox(height: 4),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: SizedBox(
            height: 8,
            child: Stack(children: [
              Container(color: Neutral.lineSoft),
              FractionallySizedBox(widthFactor: fraction.clamp(0.0, 1.0), child: Container(color: color)),
            ]),
          ),
        ),
      ]),
    );
    if (onTap == null) return KeyedSubtree(key: key, child: row);
    return InkWell(
      key: key,
      onTap: onTap,
      borderRadius: BorderRadius.circular(Radii.sm),
      child: Container(color: selected ? Neutral.tint : null, padding: const EdgeInsets.symmetric(horizontal: Space.xs), child: row),
    );
  }

  Widget _sentence(String key, String text) =>
      Text(text, key: ValueKey(key), style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Neutral.body));

  Widget _pipeline(Insights d) {
    final rows = [for (final (k, label) in Insights.pipeline) if ((d.stages[k] ?? 0) > 0) (k, label, d.stages[k]!)];
    if (rows.isEmpty) return _sentence('pipeline-sentence', 'No jobs for this filter yet.');
    final max = rows.map((r) => r.$3).reduce((a, b) => a > b ? a : b);
    // Tap a stage: the map shows the sites of the jobs at it (Phase 2b).
    return Column(children: [
      for (final (k, label, n) in rows)
        _barRow(label, '$n', n / max, Brand.ribbon,
            key: ValueKey('stage-$k'),
            selected: _focus?.kind == 'stage' && _focus?.stage == k,
            onTap: () => _toggleFocus(MapFocus('stage', label, stage: k, expected: n))),
    ]);
  }

  String _failsSubtitle(Insights d) => _class == null
      ? 'General sheet, all classes: inspections with a non-compliance in each section'
      : 'Inspections with a non-compliance in each section, this class';

  Widget _fails(Insights d) {
    if (d.fails.isEmpty) {
      return _sentence('fails-sentence', d.inspections == 0 ? 'No inspections recorded for this filter yet.' : 'No non-compliances found in ${d.inspections} inspection${d.inspections == 1 ? '' : 's'}.');
    }
    if (d.inspections < Insights.minInspectionsForChart) {
      final list = d.fails.map((f) => '${f.title} (${f.n})').join(', ');
      return _sentence('fails-sentence', 'Only ${d.inspections} inspection${d.inspections == 1 ? '' : 's'} so far, too few for a rate. Sections with a non-compliance: $list.');
    }
    return Column(children: [
      for (final f in d.fails) _barRow(f.title, '${f.n} of ${f.of} inspections', f.of == 0 ? 0 : f.n / f.of, Tone.bad.fg),
    ]);
  }

  static int _sum(List<MonthCount> m) => m.fold(0, (a, b) => a + b.total);

  String _renewalsLine(Insights d) {
    final n = _sum(d.renewals);
    return '$n certificate${n == 1 ? '' : 's'} expire${n == 1 ? 's' : ''} in the next 12 months';
  }

  Widget _renewals(Insights d) {
    final n = _sum(d.renewals);
    if (n < Insights.minForChart) {
      if (n == 0) return _sentence('renewals-sentence', 'Nothing to renew in the next 12 months.');
      final when = [for (final m in d.renewals) if (m.total > 0) '${m.label(year: true)}${m.total > 1 ? ' (${m.total})' : ''}'].join(', ');
      return _sentence('renewals-sentence', '${_renewalsLine(d)}: $when.');
    }
    return _columns('renewals-chart', d.renewals, (m, i) => [(m.total, i < 6 ? Tone.warn.fg : Neutral.faint)]);
  }

  String _issuedLine(Insights d) {
    final n = _sum(d.issued);
    return '$n in the last 12 months (archived clients left out)';
  }

  Widget _issued(Insights d) {
    final n = _sum(d.issued);
    if (n < Insights.minForChart) {
      if (n == 0) return _sentence('issued-sentence', 'No certificates issued in the last 12 months.');
      final when = [for (final m in d.issued) if (m.total > 0) '${m.label(year: true)}${m.total > 1 ? ' (${m.total})' : ''}'].join(', ');
      return _sentence('issued-sentence', 'Issued in $when.');
    }
    final t = Theme.of(context).textTheme;
    Widget key(Color c, String s) => Row(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 10, height: 10, decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(2))),
          const SizedBox(width: 4),
          Text(s, style: t.bodySmall),
        ]);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _columns('issued-chart', d.issued, (m, i) => [
            (m.granted, Tone.good.fg),
            (m.conditional, Tone.warn.fg),
            (m.refused, Tone.bad.fg),
          ]),
      const SizedBox(height: Space.sm),
      Wrap(spacing: Space.md, children: [key(Tone.good.fg, 'Granted'), key(Tone.warn.fg, 'Conditional'), key(Tone.bad.fg, 'Refused')]),
    ]);
  }

  /// Twelve columns, each a stack of (count, colour) from the bottom.
  Widget _columns(String key, List<MonthCount> months, List<(int, Color)> Function(MonthCount, int) parts) {
    final t = Theme.of(context).textTheme;
    final max = months.map((m) => m.total).fold(1, (a, b) => a > b ? a : b);
    const h = 110.0;
    return SizedBox(
      key: ValueKey(key),
      height: h + 40,
      child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        for (final (i, m) in months.indexed)
          Expanded(
            child: Semantics(
              label: '${m.label(year: true)}: ${m.total}',
              child: Column(mainAxisAlignment: MainAxisAlignment.end, children: [
                if (m.total > 0) Text('${m.total}', style: t.labelSmall?.copyWith(color: Neutral.strong)),
                const SizedBox(height: 2),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 3),
                  child: Column(children: [
                    for (final (n, c) in parts(m, i).reversed)
                      if (n > 0) Container(height: n / max * h, color: c),
                    if (m.total == 0) Container(height: 2, color: Neutral.line),
                  ]),
                ),
                const SizedBox(height: 4),
                Text(m.label(), style: t.labelSmall, maxLines: 1, overflow: TextOverflow.clip),
              ]),
            ),
          ),
      ]),
    );
  }
}

class _Kpi {
  final String key, label, note;
  final int value;
  final Tone? tone;

  /// What tapping the figure shows on the map.
  final MapFocus? focus;
  const _Kpi(this.key, this.label, this.value, this.note, {this.tone, this.focus});
}
