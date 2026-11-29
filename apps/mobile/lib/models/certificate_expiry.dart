// Certificate expiry by kind (docs/20261129-expiry/CHANGE_GRAPH.md, B1-B3).
//
// The default the Issue dialog offers, and the longest period the
// Regulations allow for the set (location certificates only). Over the
// maximum is a note, never a block: under 300 kg LPG and a WorkSafe
// extension are lawful reasons the app does not capture (B2).

/// [months] after [from], clamped to the last day of the target month
/// (29 Feb + 12 months is 28 Feb, never 1 Mar: still within the period).
DateTime addMonths(DateTime from, int months) {
  final target = DateTime(from.year, from.month + months, 1);
  final lastDay = DateTime(target.year, target.month + 1, 0).day;
  return DateTime(target.year, target.month, from.day > lastDay ? lastDay : from.day);
}

class ExpiryRule {
  const ExpiryRule._(this.months, this.maxMonths, this.hint);

  /// The default period offered.
  final int months;

  /// The longest period the Regulations allow, or null when the app does not
  /// check one (handler, cylinder, container: the certifier sets it).
  final int? maxMonths;

  /// What the dialog says about the period.
  final String hint;

  static ExpiryRule forJob({required String? classKey, required String kind}) {
    switch (classKey) {
      // Bryan, 29 Nov 2026: "a default expiry date of 12 months on all".
      // Classes 6 and 8 still allow up to 36 months if he chooses it.
      case 'class_6_8':
        return const ExpiryRule._(12, 36, '12 months by default. Classes 6 and 8 allow up to 36 months.');
      // LPG is class 2.1.1: the under-300 kg case is named on class 2 jobs only.
      case 'class_2_3':
        return const ExpiryRule._(12, 12,
            'Classes 2 to 5: up to 12 months. Up to 36 months where the site holds under 300 kg LPG, or with a WorkSafe extension.');
      case 'class_5_1':
      case 'class_3_2_4':
        return const ExpiryRule._(12, 12, 'Classes 2 to 5: up to 12 months, or longer with a WorkSafe extension.');
    }
    return switch (kind) {
      // Bryan, 29 Nov 2026: "CHCs have a validity of 5yrs".
      'handler' => const ExpiryRule._(60, 60, 'A certified handler certificate is valid for 5 years.'),
      'cylinder' => const ExpiryRule._(12, null, 'The app does not set this period: confirm the expiry before issuing.'),
      // The container hint (SWI-18) is shown by the dialog itself.
      _ => const ExpiryRule._(12, null, ''),
    };
  }

  DateTime defaultFor(DateTime issued) => addMonths(issued, months);

  /// A note when [expiry] runs past the maximum for the set, else null.
  String? overMax(DateTime issued, DateTime expiry) {
    final max = maxMonths;
    if (max == null || !expiry.isAfter(addMonths(issued, max))) return null;
    if (max == 60) return 'Longer than 5 years, the validity of a certified handler certificate. Check the date.';
    if (max == 36) return 'Longer than 36 months, the most allowed for classes 6 and 8. Check the date.';
    return hint.contains('LPG')
        ? 'Longer than 12 months. Only right if the site holds under 300 kg LPG (up to 36 months) or WorkSafe has granted an extension.'
        : 'Longer than 12 months. Only right if WorkSafe has granted an extension.';
  }
}
