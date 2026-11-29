// The Overview's numbers, as GET /api/insights returns them
// (docs/20261129-landing, B2, B9, B10).

class InsightTotals {
  final int activeJobs, waitingOnClient, inForce, renewalsDue, lapsed, openNonCompliances, overdueActions;
  /// WorkSafe register entries not yet made, and those past 15 working days.
  final int registerOpen, registerOverdue;
  const InsightTotals({
    this.activeJobs = 0,
    this.waitingOnClient = 0,
    this.inForce = 0,
    this.renewalsDue = 0,
    this.lapsed = 0,
    this.openNonCompliances = 0,
    this.overdueActions = 0,
    this.registerOpen = 0,
    this.registerOverdue = 0,
  });
  factory InsightTotals.fromJson(Map<String, dynamic> j) {
    int n(String k) => (j[k] as num?)?.toInt() ?? 0;
    return InsightTotals(
      activeJobs: n('activeJobs'),
      waitingOnClient: n('waitingOnClient'),
      inForce: n('inForce'),
      renewalsDue: n('renewalsDue'),
      lapsed: n('lapsed'),
      openNonCompliances: n('openNonCompliances'),
      overdueActions: n('overdueActions'),
      registerOpen: n('registerOpen'),
      registerOverdue: n('registerOverdue'),
    );
  }
}

class MonthCount {
  /// 'yyyy-mm'.
  final String month;
  final int granted, conditional, refused;
  const MonthCount(this.month, {this.granted = 0, this.conditional = 0, this.refused = 0});
  int get total => granted + conditional + refused;

  static const _names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /// "Jan"; "Jan 2027" with [year].
  String label({bool year = false}) {
    final p = month.split('-');
    final m = int.tryParse(p.length > 1 ? p[1] : '') ?? 1;
    return year ? '${_names[m - 1]} ${p[0]}' : _names[m - 1];
  }
}

class FailingSection {
  final String template;
  final int ordinal;
  final String title;

  /// Inspections with a non-compliance in this section, out of [of] that assessed it.
  final int n, of;
  const FailingSection({required this.template, required this.ordinal, required this.title, required this.n, required this.of});
}

class Insights {
  final String? classKey;
  final InsightTotals totals;

  /// Current job count per stage key.
  final Map<String, int> stages;
  final List<MonthCount> renewals;
  final List<MonthCount> issued;
  final int inspections;
  final List<FailingSection> fails;

  const Insights({
    this.classKey,
    this.totals = const InsightTotals(),
    this.stages = const {},
    this.renewals = const [],
    this.issued = const [],
    this.inspections = 0,
    this.fails = const [],
  });

  factory Insights.fromJson(Map<String, dynamic> j) {
    final f = (j['fails'] as Map?)?.cast<String, dynamic>() ?? const {};
    return Insights(
      classKey: j['classKey'] as String?,
      totals: InsightTotals.fromJson((j['totals'] as Map?)?.cast<String, dynamic>() ?? const {}),
      stages: {
        for (final s in (j['stages'] as List? ?? const []).cast<Map<String, dynamic>>())
          s['stage'] as String: (s['n'] as num).toInt(),
      },
      renewals: [
        for (final m in (j['renewals'] as List? ?? const []).cast<Map<String, dynamic>>())
          MonthCount(m['month'] as String, granted: (m['n'] as num?)?.toInt() ?? 0),
      ],
      issued: [
        for (final m in (j['issued'] as List? ?? const []).cast<Map<String, dynamic>>())
          MonthCount(m['month'] as String,
              granted: (m['granted'] as num?)?.toInt() ?? 0,
              conditional: (m['conditional'] as num?)?.toInt() ?? 0,
              refused: (m['refused'] as num?)?.toInt() ?? 0),
      ],
      inspections: (f['inspections'] as num?)?.toInt() ?? 0,
      fails: [
        for (final s in (f['sections'] as List? ?? const []).cast<Map<String, dynamic>>())
          FailingSection(
            template: s['template'] as String,
            ordinal: (s['ordinal'] as num).toInt(),
            title: s['title'] as String,
            n: (s['n'] as num).toInt(),
            of: (s['of'] as num).toInt(),
          ),
      ],
    );
  }

  /// Below this many inspections a rate is noise: the section list becomes a
  /// sentence (adviser 29 Nov, point 5).
  static const minInspectionsForChart = 5;

  /// Below this many in a 12-month chart, a sentence reads better than bars (B5).
  static const minForChart = 3;

  /// The pipeline, in process order; the two client loops sit where they happen.
  static const pipeline = [
    ('enquiry', 'Enquiry'),
    ('application', 'Application'),
    ('document_review', 'Document review'),
    ('rfi', 'Waiting on information'),
    ('site_inspection', 'Site inspection'),
    ('compliance_evaluation', 'Compliance evaluation'),
    ('gap_closure', 'Client remediating'),
    ('final_validation', 'Final validation'),
    ('certificate_issued', 'Decided (certificate or refusal)'),
    ('monitoring', 'Monitoring and renewal'),
  ];
}
