import 'package:flutter/material.dart';

import '../models/job.dart' show QuantityField;
import '../theme.dart';
import 'ui.dart';

/// The maximum quantities at the location, against Bryan's WorkSafe
/// authorisation (docs/20261129-quantity-limits; Bryan, 29 Nov 2026: "The app
/// should stop certification if quantities exceed authorisation limits").
/// Over a limit, the certificate is stopped; the card says so as it is typed.
class QuantitiesCard extends StatefulWidget {
  final List<QuantityField> fields;
  final Map<String, dynamic> subject;

  /// After the certificate has issued the figures stay as issued.
  final bool locked;
  final bool busy;
  final Future<void> Function(Map<String, String> fields)? onSave;
  const QuantitiesCard({super.key, required this.fields, required this.subject, this.locked = false, this.busy = false, this.onSave});

  @override
  State<QuantitiesCard> createState() => _QuantitiesCardState();
}

/// "5,000" or "5 000" → 5000; empty → null; anything else → NaN, exactly as
/// the server reads it (commas only as thousands groups: "1,5" is not 15).
double? parseQuantity(String v) {
  final t = v.trim();
  if (t.isEmpty) return null;
  if (!RegExp(r'^(\d{1,3}([, ]\d{3})+|\d+)(\.\d+)?$').hasMatch(t)) return double.nan;
  return double.parse(t.replaceAll(RegExp(r'[, ]'), ''));
}

String _fmt(double n) {
  final whole = n == n.roundToDouble();
  final s = whole ? n.toStringAsFixed(0) : n.toString();
  final parts = s.split('.');
  final int_ = parts[0].replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  return parts.length > 1 ? '$int_.${parts[1]}' : int_;
}

class _QuantitiesCardState extends State<QuantitiesCard> {
  late final Map<String, TextEditingController> _c = {
    for (final f in widget.fields) f.key: TextEditingController(text: '${widget.subject[f.key] ?? ''}'),
  };

  @override
  void dispose() {
    for (final c in _c.values) {
      c.dispose();
    }
    super.dispose();
  }

  bool get _dirty => widget.fields.any((f) => _c[f.key]!.text.trim() != '${widget.subject[f.key] ?? ''}'.trim());
  bool get _valid => widget.fields.every((f) => !(parseQuantity(_c[f.key]!.text)?.isNaN ?? false));

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return SectionCard(
      key: const ValueKey('quantities'),
      title: 'Maximum quantity at this location',
      subtitle: 'Checked against your WorkSafe authorisation. Over a limit, the certificate is stopped.',
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final f in widget.fields) _row(t, f),
        if (!widget.locked && widget.onSave != null)
          Align(
            alignment: Alignment.centerRight,
            child: FilledButton(
              key: const ValueKey('quantities-save'),
              onPressed: widget.busy || !_dirty || !_valid
                  ? null
                  // Only the figures that changed: untouched ones are not written as empty.
                  : () => widget.onSave!({
                        for (final f in widget.fields)
                          if (_c[f.key]!.text.trim() != '${widget.subject[f.key] ?? ''}'.trim()) f.key: _c[f.key]!.text.trim(),
                      }),
              child: const Text('Save quantities'),
            ),
          ),
      ]),
    );
  }

  Widget _row(TextTheme t, QuantityField f) {
    final v = parseQuantity(_c[f.key]!.text);
    final over = v != null && !v.isNaN && v > f.limit;
    final bad = v != null && v.isNaN;
    final note = bad
        ? 'Enter a number, e.g. 4500'
        : over
            ? 'Over your ${_fmt(f.limit)} ${f.unit} limit: the certificate will be stopped'
            : v == null
                ? 'Not entered (0 if none). Your limit is ${_fmt(f.limit)} ${f.unit}'
                : 'Within your ${_fmt(f.limit)} ${f.unit} limit';
    final colour = bad || over ? Tone.bad.fg : (v == null ? Tone.warn.fg : Tone.good.fg);
    return Padding(
      padding: const EdgeInsets.only(bottom: Space.md),
      child: TextField(
        key: ValueKey('quantity-${f.key}'),
        controller: _c[f.key],
        enabled: !widget.locked && widget.onSave != null,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        onChanged: (_) => setState(() {}),
        decoration: InputDecoration(
          // The unit is the suffix; the stored key keeps it for the record.
          labelText: f.key.replaceFirst(RegExp(r' \((kg|L)\)$'), ''),
          suffixText: f.unit,
          border: const OutlineInputBorder(),
          helperText: note,
          helperStyle: t.bodySmall?.copyWith(color: colour),
          helperMaxLines: 2,
        ),
      ),
    );
  }
}
