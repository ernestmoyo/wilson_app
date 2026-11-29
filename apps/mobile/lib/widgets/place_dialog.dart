import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../models/places.dart';
import '../sync/api_client.dart';
import '../sync/sync_service.dart';
import '../theme.dart';

/// The map's tiles, in one place (adviser round 3, 12). OpenStreetMap's
/// public tiles, with the app named; set to null in tests (no network).
class MapTiles {
  static Widget? Function() layer = () => TileLayer(
        urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        userAgentPackageName: 'nz.co.assuresafety.field',
      );

  static const attribution = '© OpenStreetMap contributors';
  static final nzCentre = const LatLng(-41.0, 173.5);
}

/// The tile licence's credit, bottom right of every map; one line that
/// shortens rather than overflows on a narrow map.
class MapAttribution extends StatelessWidget {
  const MapAttribution({super.key});

  @override
  Widget build(BuildContext context) => Align(
        alignment: Alignment.bottomRight,
        child: Container(
          margin: const EdgeInsets.all(4),
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
          color: const Color(0xCCFFFFFF),
          child: Text(MapTiles.attribution,
              maxLines: 1, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Neutral.body)),
        ),
      );
}

/// Put a site on the map (docs/20261129-landing, Phase 2, owner Q1: looked
/// up, then corrected). The address is looked up as the dialog opens; the
/// pin stays in the middle and the map moves under it, which works with a
/// finger. Saving records one `site.place` event. True when it was sent or
/// queued.
Future<bool> showPlaceDialog(
  BuildContext context, {
  required ApiClient api,
  required SyncService sync,
  required int siteId,
  required String address,
  SitePosition? current,
}) async =>
    await showDialog<bool>(
      context: context,
      builder: (_) => _PlaceDialog(api: api, sync: sync, siteId: siteId, address: address, current: current),
    ) ??
    false;

class _Candidate {
  final LatLng at;
  final String? region;
  final String label;
  const _Candidate(this.at, this.region, this.label);
}

class _PlaceDialog extends StatefulWidget {
  final ApiClient api;
  final SyncService sync;
  final int siteId;
  final String address;
  final SitePosition? current;
  const _PlaceDialog({required this.api, required this.sync, required this.siteId, required this.address, this.current});

  @override
  State<_PlaceDialog> createState() => _PlaceDialogState();
}

class _PlaceDialogState extends State<_PlaceDialog> {
  final _map = MapController();
  bool _looking = true;
  bool _lookupOff = false;
  bool _lookupFailed = false;
  List<_Candidate> _found = const [];
  _Candidate? _picked;
  LatLng? _centre;
  bool _moved = false;
  String? _region;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final c = widget.current;
    if (c != null) {
      _centre = LatLng(c.lat, c.lon);
      _region = c.region;
    }
    _lookup();
  }

  Future<void> _lookup() async {
    try {
      final j = await widget.api.postJson('/api/geocode', {'siteId': widget.siteId}) as Map<String, dynamic>;
      final found = [
        for (final c in ((j['candidates'] as List?) ?? const []).cast<Map>())
          _Candidate(LatLng((c['lat'] as num).toDouble(), (c['lon'] as num).toDouble()), c['region'] as String?, '${c['label'] ?? ''}'),
      ];
      if (!mounted) return;
      setState(() {
        _looking = false;
        _lookupOff = j['enabled'] == false;
        _found = found;
      });
      // Already placed: keep it where it is; the lookup is offered, not forced.
      if (widget.current == null && found.isNotEmpty) _pick(found.first);
    } catch (_) {
      if (mounted) {
        setState(() {
          _looking = false;
          _lookupFailed = true;
        });
      }
    }
  }

  void _pick(_Candidate c) {
    setState(() {
      _picked = c;
      _centre = c.at;
      _moved = false;
      _region = c.region ?? _region;
    });
    try {
      _map.move(c.at, 16);
    } catch (_) {/* the map is not built yet; it opens on the centre */}
  }

  String get _source => _picked == null ? 'hand' : (_moved ? 'adjusted' : 'lookup');

  /// Something to save: a looked-up spot, a spot moved to by hand, or a
  /// placement being re-saved with a new region.
  bool get _canSave => !_saving && _centre != null && (_picked != null || _moved || widget.current != null);

  Future<void> _save() async {
    final at = _centre!;
    setState(() {
      _saving = true;
      _error = null;
    });
    final e = await widget.sync.outbox.enqueue('site.place', {
      'siteId': widget.siteId,
      'lat': double.parse(at.latitude.toStringAsFixed(6)),
      'lon': double.parse(at.longitude.toStringAsFixed(6)),
      'region': _region,
      'source': widget.current != null && _picked == null ? (_moved ? 'hand' : widget.current!.source) : _source,
    });
    await widget.sync.flush();
    final refused = widget.sync.rejected.where((r) => r.id == e.id).toList();
    if (refused.isNotEmpty) {
      final o = refused.first.outcome;
      await widget.sync.dismissRejected(e.id);
      if (mounted) {
        setState(() {
          _saving = false;
          _error = o?.reason ?? 'The placement was refused.';
        });
      }
      return;
    }
    if (mounted) Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final start = _centre ?? MapTiles.nzCentre;
    final zoom = _centre == null ? 5.0 : 16.0;
    final tiles = MapTiles.layer();
    final note = _looking
        ? 'Looking the address up…'
        : _lookupOff
            ? 'Address lookup is not switched on. Move the map so the pin sits on the site.'
            : _lookupFailed
                ? 'The address could not be looked up (no connection?). You can place it by hand.'
                : _found.isEmpty
                    ? 'The address was not found. Move the map so the pin sits on the site.'
                    : 'Found. Move the map under the pin if it is not quite on the site.';
    return AlertDialog(
      key: const ValueKey('place-dialog'),
      title: const Text('Place on map'),
      content: SizedBox(
        width: 560,
        child: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(widget.address, style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
            const SizedBox(height: Space.xs),
            Text(note, key: const ValueKey('place-note'), style: t.bodySmall),
            if (_found.length > 1) ...[
              const SizedBox(height: Space.sm),
              Wrap(spacing: Space.xs, runSpacing: Space.xs, children: [
                for (final (i, c) in _found.indexed)
                  ChoiceChip(
                    key: ValueKey('place-candidate-$i'),
                    label: Text(c.label, overflow: TextOverflow.ellipsis),
                    selected: identical(c, _picked),
                    onSelected: (_) => _pick(c),
                  ),
              ]),
            ],
            const SizedBox(height: Space.sm),
            ClipRRect(
              borderRadius: BorderRadius.circular(Radii.md),
              child: SizedBox(
                height: 300,
                child: Stack(children: [
                  FlutterMap(
                    key: const ValueKey('place-map'),
                    mapController: _map,
                    options: MapOptions(
                      initialCenter: start,
                      initialZoom: zoom,
                      backgroundColor: Neutral.canvas,
                      onPositionChanged: (camera, hasGesture) {
                        _centre = camera.center;
                        if (hasGesture && !_moved) setState(() => _moved = true);
                      },
                    ),
                    children: [
                      ?tiles,
                      const MapAttribution(),
                    ],
                  ),
                  // The pin stays in the middle; the map moves under it.
                  const IgnorePointer(
                    child: Center(
                      child: Padding(
                        padding: EdgeInsets.only(bottom: 36),
                        child: Icon(Icons.location_on, key: ValueKey('place-pin'), size: 40, color: Brand.ribbon),
                      ),
                    ),
                  ),
                ]),
              ),
            ),
            const SizedBox(height: Space.md),
            DropdownButtonFormField<String?>(
              key: const ValueKey('place-region'),
              initialValue: _region,
              decoration: const InputDecoration(labelText: 'Region', border: OutlineInputBorder()),
              items: [
                const DropdownMenuItem<String?>(value: null, child: Text('Not recorded')),
                for (final r in kNzRegions) DropdownMenuItem<String?>(value: r, child: Text(r)),
              ],
              onChanged: (v) => setState(() => _region = v),
            ),
            if (_error != null) ...[
              const SizedBox(height: Space.sm),
              Text(_error!, key: const ValueKey('place-error'), style: t.bodySmall?.copyWith(color: Tone.bad.fg)),
            ],
          ]),
        ),
      ),
      actions: [
        TextButton(onPressed: _saving ? null : () => Navigator.of(context).pop(false), child: const Text('Cancel')),
        FilledButton(key: const ValueKey('place-save'), onPressed: _canSave ? _save : null, child: const Text('Save')),
      ],
    );
  }
}
