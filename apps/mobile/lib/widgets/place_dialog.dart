import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

import '../models/places.dart';
import '../sync/api_client.dart';
import '../sync/sync_service.dart';
import '../theme.dart';

/// The map's tiles, in one place (adviser round 3, 12). OpenStreetMap's
/// public tile server refuses this app (seen in the browser, 29 Nov: "Access
/// blocked", 403), so the background is LINZ Basemaps' topographic map (NZ
/// government, CC BY 4.0). LINZ asks apps to use a free Developer API key:
/// build with `--dart-define=LINZ_API_KEY=…` once it is issued. Another
/// provider can replace it with `MAP_TILE_URL` and `MAP_ATTRIBUTION`.
/// Null in tests (no network).
class MapTiles {
  static const _key = String.fromEnvironment('LINZ_API_KEY');
  static const _custom = String.fromEnvironment('MAP_TILE_URL');
  static const url = _custom != ''
      ? _custom
      : 'https://basemaps.linz.govt.nz/v1/tiles/topo-raster/WebMercatorQuad/{z}/{x}/{y}.webp${_key == '' ? '' : '?api=$_key'}';
  /// Without a key LINZ serves tiles to zoom 8 only (checked 29 Nov 2026:
  /// zoom 9 and closer answer "API Key Invalid: missing"); closer in, the
  /// zoom-8 tiles are stretched, so the map is soft rather than blank. The
  /// free Developer key lifts this to street level.
  static const hasKey = _key != '';
  static const _maxNative = hasKey ? 18 : 8;
  static Widget? Function() layer = () => TileLayer(urlTemplate: url, userAgentPackageName: 'nz.co.assuresafety.field', maxNativeZoom: _custom != '' ? 18 : _maxNative);

  /// LINZ aerial photos, from the same free service: sharp enough to put a pin
  /// on the store or tank, not just the street (29 Nov 2026).
  static const aerialUrl =
      'https://basemaps.linz.govt.nz/v1/tiles/aerial/WebMercatorQuad/{z}/{x}/{y}.webp${_key == '' ? '' : '?api=$_key'}';
  static Widget? Function() aerialLayer = () => TileLayer(urlTemplate: aerialUrl, userAgentPackageName: 'nz.co.assuresafety.field', maxNativeZoom: hasKey ? 20 : 8);

  /// The background chosen: aerial or the topographic map.
  /// No tiles at all (tests) means none of either kind.
  static Widget? background(bool aerial) {
    final base = layer();
    if (base == null || !aerial) return base;
    return aerialLayer() ?? base;
  }

  static const attribution = String.fromEnvironment('MAP_ATTRIBUTION', defaultValue: '© CC BY 4.0 LINZ');
  static final nzCentre = const LatLng(-41.0, 173.5);

  /// LINZ's sea colour, behind tiles that do not exist (open ocean).
  static const sea = Color(0xFFD2E6F1);
}

/// Map or Aerial, top right of a map (both free from LINZ).
class BackgroundSwitch extends StatelessWidget {
  final bool aerial;
  final ValueChanged<bool> onChanged;
  const BackgroundSwitch({super.key, required this.aerial, required this.onChanged});

  @override
  Widget build(BuildContext context) => Align(
        alignment: Alignment.topRight,
        child: Padding(
          padding: const EdgeInsets.all(Space.sm),
          child: Material(
            color: Colors.white,
            elevation: 1,
            borderRadius: BorderRadius.circular(Radii.sm),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              for (final (v, label) in [(false, 'Map'), (true, 'Aerial')])
                InkWell(
                  key: ValueKey('background-${v ? 'aerial' : 'map'}'),
                  onTap: () => onChanged(v),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: Space.md, vertical: Space.xs),
                    color: aerial == v ? Neutral.tint : null,
                    child: Text(label, style: TextStyle(fontWeight: aerial == v ? FontWeight.w700 : FontWeight.w400, color: Neutral.strong, fontSize: 13)),
                  ),
                ),
            ]),
          ),
        ),
      );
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
  double _zoom = 5;

  /// Aerial photos make the exact spot clear: the dialog opens on them once
  /// the LINZ key gives street-level tiles.
  bool _aerial = MapTiles.hasKey;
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
      _zoom = 16;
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
        // The provider failed: not the same as "not found" (adviser round 4, 9).
        _lookupFailed = j['failed'] == true;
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

  /// How the position was arrived at. Moving a looked-up pin keeps that it
  /// started from the lookup (adviser round 4, 16).
  String get _source {
    final c = widget.current;
    if (_picked != null) return _moved ? 'adjusted' : 'lookup';
    if (c != null) return !_moved ? c.source : (c.source == 'hand' ? 'hand' : 'adjusted');
    return 'hand';
  }

  /// Placing by hand needs the map zoomed in on the site: a pin dropped at
  /// country zoom lands kilometres out (adviser round 4, 4).
  bool get _needsZoom => _picked == null && _moved && _zoom < 14;

  /// Something to save: a looked-up spot, a spot moved to by hand (zoomed
  /// in), or a placement being re-saved; always with a region (adviser
  /// round 4, 11: otherwise every pin lands under "Region not recorded").
  bool get _canSave =>
      !_saving && _centre != null && _region != null && !_needsZoom && (_picked != null || _moved || widget.current != null);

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
      'source': _source,
    });
    await widget.sync.flush();
    // Offline: kept on this device and sent later; say so rather than claim
    // it is on the map (adviser round 4, 3).
    if (widget.sync.outbox.pending.any((x) => x.id == e.id)) {
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
          const SnackBar(content: Text('Saved on this device. It will be sent when you are back online.')));
      Navigator.of(context).pop(true);
      return;
    }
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
    final tiles = MapTiles.background(_aerial);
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
                      backgroundColor: MapTiles.sea,
                      onPositionChanged: (camera, hasGesture) {
                        _centre = camera.center;
                        final z = camera.zoom;
                        if (hasGesture && (!_moved || (z >= 14) != (_zoom >= 14))) {
                          setState(() {
                            _moved = true;
                            _zoom = z;
                          });
                        } else {
                          _zoom = z;
                        }
                      },
                    ),
                    children: [
                      ?tiles,
                      const MapAttribution(),
                      BackgroundSwitch(aerial: _aerial, onChanged: (v) => setState(() => _aerial = v)),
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
            if (_needsZoom || (_region == null && !_looking)) ...[
              const SizedBox(height: Space.sm),
              Text(
                _needsZoom ? 'Zoom in on the site to place the pin.' : 'Pick the region to save.',
                key: const ValueKey('place-hint'),
                style: t.bodySmall?.copyWith(color: Tone.warn.fg),
              ),
            ],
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
