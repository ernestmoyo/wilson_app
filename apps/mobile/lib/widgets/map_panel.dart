import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform;
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';

import '../models/places.dart';
import '../models/job.dart' show ProcessStage;
import '../sync/api_client.dart';
import '../sync/sync_service.dart';
import '../theme.dart';
import 'place_dialog.dart';

/// Where the work is (docs/20261129-landing, Phase 2): sites per region,
/// the ones not placed yet, and a map on request. The map loads only when
/// asked for, so opening the board sends nothing to the tile server and a
/// map never traps the page's scrolling (adviser round 3, 4).
class MapPanel extends StatefulWidget {
  final ApiClient api;
  final SyncService? sync;
  final String? classKey;
  final int refresh;

  /// A viewer reads; only a certifier or reviewer places a site.
  final bool canPlace;

  /// What a tapped figure or pipeline bar asks to see (Phase 2b); null: everything.
  final MapFocus? focus;
  final VoidCallback? onClearFocus;
  const MapPanel({super.key, required this.api, this.sync, this.classKey, this.refresh = 0, this.canPlace = true, this.focus, this.onClearFocus});

  @override
  State<MapPanel> createState() => _MapPanelState();
}

Color stateColour(PlaceState s) => switch (s) {
      PlaceState.attention => Tone.bad.fg,
      PlaceState.renewalDue => const Color(0xFFD08700),
      PlaceState.inProgress => const Color(0xFF1F6FB2),
      PlaceState.inForce => Tone.good.fg,
      PlaceState.other => Neutral.faint,
    };

class _MapPanelState extends State<MapPanel> {
  List<MapPlace>? _places;
  bool _failed = false;
  /// null: the default for the screen. The map opens when the screen is wide
  /// and tiles are set up; on a phone the region list comes first.
  bool? _showMap;

  /// A tapped region: the map zooms to its sites.
  String? _region;

  /// The topographic map by default; aerial photos on request.
  bool _aerial = false;

  static bool get _touch => defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.android;

  bool get _mapOn => _showMap ?? (MapTiles.layer() != null && MediaQuery.sizeOf(context).width >= 900);

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(MapPanel old) {
    super.didUpdateWidget(old);
    if (old.classKey != widget.classKey) setState(() => _places = null);
    if (old.classKey != widget.classKey || old.refresh != widget.refresh) _load();
    // A new focus opens the map on it and drops a region zoom.
    if (old.focus != widget.focus) {
      setState(() {
        if (widget.focus != null) _showMap = true;
        _region = null;
      });
    }
  }

  Future<void> _load() async {
    final want = widget.classKey;
    try {
      final q = want == null ? '' : '?class=${Uri.encodeQueryComponent(want)}';
      final j = await widget.api.getJson('/api/places$q') as Map<String, dynamic>;
      if (!mounted || want != widget.classKey) return;
      setState(() {
        _places = [for (final p in ((j['places'] as List?) ?? const []).cast<Map>()) MapPlace.fromJson(p.cast<String, dynamic>())];
        _failed = false;
      });
    } catch (_) {
      if (mounted && want == widget.classKey) setState(() => _failed = true);
    }
  }

  Future<void> _place(MapPlace p) async {
    final sync = widget.sync;
    if (sync == null) return;
    final ok = await showPlaceDialog(context, api: widget.api, sync: sync, siteId: p.siteId, address: p.address, current: p.position);
    if (ok) _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final places = _places;
    Widget body;
    if (_failed) {
      body = Row(key: const ValueKey('map-error'), children: [
        Expanded(child: Text('The sites could not be loaded.', style: t.bodyMedium?.copyWith(color: Neutral.body))),
        TextButton(onPressed: () {
          setState(() => _failed = false);
          _load();
        }, child: const Text('Retry')),
      ]);
    } else if (places == null) {
      body = const LinearProgressIndicator(minHeight: 2);
    } else if (places.isEmpty) {
      body = Text('No sites yet for this filter.', key: const ValueKey('map-empty'), style: t.bodyMedium);
    } else {
      final focus = widget.focus;
      final shown = focus == null ? places : places.where((p) => p.jobs.any(focus.matches)).toList();
      final placed = shown.where((p) => p.position != null).toList();
      final unplaced = shown.where((p) => p.position == null).toList();
      final onMap = _region == null ? placed : placed.where((p) => (p.position!.region ?? kRegionUnknown) == _region).toList();
      body = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (focus != null) ...[_focusBanner(focus, shown, placed), const SizedBox(height: Space.sm)],
        _legend(),
        const SizedBox(height: Space.md),
        LayoutBuilder(builder: (context, box) {
          final regions = _regions(placed, unplaced);
          // Nothing placed under this filter: no empty map (adviser round 4, 13).
          if (!_mapOn || placed.isEmpty) return regions;
          final map = _map(onMap);
          if (box.maxWidth < 720) return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [map, const SizedBox(height: Space.md), regions]);
          return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(flex: 3, child: map),
            const SizedBox(width: Space.md),
            Expanded(flex: 2, child: regions),
          ]);
        }),
      ]);
    }
    return Container(
      key: const ValueKey('where'),
      padding: const EdgeInsets.all(Space.lg),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(Radii.md), border: Border.all(color: Neutral.line)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Where the work is', style: t.titleMedium),
              const SizedBox(height: 2),
              Text('Sites by region; handler and cylinder jobs are not on the map', style: t.bodySmall),
            ]),
          ),
          if (places != null && places.any((p) => p.position != null))
            TextButton.icon(
              key: const ValueKey('show-map'),
              onPressed: () => setState(() => _showMap = !_mapOn),
              icon: Icon(_mapOn ? Icons.list : Icons.map_outlined, size: 18),
              label: Text(_mapOn ? 'Hide map' : 'Show map'),
            ),
        ]),
        const SizedBox(height: Space.md),
        body,
      ]),
    );
  }

  /// What the focused map shows, reconciled with the figure that was tapped:
  /// jobs that cannot be on the map (handler, cylinder, no address) are named.
  Widget _focusBanner(MapFocus focus, List<MapPlace> shown, List<MapPlace> placed) {
    final t = Theme.of(context).textTheme;
    final matched = [for (final p in shown) for (final j in p.jobs) if (focus.matches(j)) (p, j)];
    final n = focus.countsLocations
        ? {for (final (p, j) in matched) '${p.key}|${j.location.trim().toLowerCase()}'}.length
        : matched.length;
    final unit = focus.countsLocations ? 'location' : 'job';
    String plural(int k, String w) => '$k $w${k == 1 ? '' : 's'}';
    final e = focus.expected;
    final parts = <String>[
      if (e != null && e > n) ...['$n of ${plural(e, unit)}', '${e - n} cannot be mapped (handler, cylinder or no address)'] else plural(n, unit),
      if (shown.length > placed.length) '${shown.length - placed.length} not placed yet',
    ];
    return Container(
      key: const ValueKey('map-focus'),
      padding: const EdgeInsets.symmetric(horizontal: Space.md, vertical: Space.sm),
      decoration: BoxDecoration(color: Neutral.tint, borderRadius: BorderRadius.circular(Radii.sm)),
      child: Row(children: [
        const Icon(Icons.filter_alt_outlined, size: 18, color: Brand.ribbon),
        const SizedBox(width: Space.sm),
        Expanded(
          child: Text('${focus.label}: ${['${plural(placed.length, 'site')} on the map', ...parts].join(' · ')}',
              key: const ValueKey('map-focus-text'), style: t.bodyMedium?.copyWith(color: Neutral.strong)),
        ),
        if (widget.onClearFocus != null)
          TextButton(key: const ValueKey('map-focus-clear'), onPressed: widget.onClearFocus, child: const Text('Show all')),
      ]),
    );
  }

  Widget _legend() {
    final t = Theme.of(context).textTheme;
    return Wrap(spacing: Space.md, runSpacing: Space.xs, children: [
      for (final s in PlaceState.values.where((s) => s != PlaceState.other))
        Row(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 10, height: 10, decoration: BoxDecoration(color: stateColour(s), shape: BoxShape.circle)),
          const SizedBox(width: 4),
          // A long label wraps on a phone rather than running off the card.
          Flexible(child: Text(s.label, style: t.bodySmall)),
        ]),
    ]);
  }

  Widget _regions(List<MapPlace> placed, List<MapPlace> unplaced) {
    final t = Theme.of(context).textTheme;
    final rows = byRegion(placed);
    return Column(key: const ValueKey('by-region'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      for (final r in rows)
        InkWell(
          key: ValueKey('region-${r.region}'),
          // Tap a region to zoom the map to it; tap it again to see all.
          onTap: () => setState(() {
            _region = _region == r.region ? null : r.region;
            _showMap = true;
          }),
          borderRadius: BorderRadius.circular(Radii.sm),
          child: Container(
            color: _region == r.region ? Neutral.tint : null,
            padding: const EdgeInsets.symmetric(vertical: Space.xs, horizontal: Space.xs),
            child: Row(children: [
            Expanded(child: Text(r.region, style: t.bodyMedium?.copyWith(fontWeight: _region == r.region ? FontWeight.w600 : null))),
            for (final s in PlaceState.values)
              if ((r.byState[s] ?? 0) > 0)
                Padding(
                  padding: const EdgeInsets.only(left: Space.xs),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(color: stateColour(s).withValues(alpha: 0.14), borderRadius: BorderRadius.circular(Radii.pill)),
                    child: Text('${r.byState[s]}', style: t.labelSmall?.copyWith(color: Neutral.strong), semanticsLabel: '${r.byState[s]} ${s.label}'),
                  ),
                ),
            const SizedBox(width: Space.sm),
            Text('${r.total} site${r.total == 1 ? '' : 's'}', style: t.bodySmall?.copyWith(color: Neutral.strong, fontWeight: FontWeight.w600)),
          ]),
          ),
        ),
      if (rows.isEmpty) Text('No site is on the map yet.', style: t.bodySmall),
      if (unplaced.isNotEmpty) ...[
        const SizedBox(height: Space.sm),
        Text('Not placed yet (${unplaced.length})', key: const ValueKey('unplaced'), style: t.titleSmall),
        const SizedBox(height: Space.xs),
        for (final p in unplaced)
          Padding(
            key: ValueKey('unplaced-${p.siteId}'),
            padding: const EdgeInsets.only(bottom: Space.xs),
            child: Row(children: [
              Container(width: 8, height: 8, decoration: BoxDecoration(color: stateColour(p.state), shape: BoxShape.circle)),
              const SizedBox(width: Space.sm),
              Expanded(child: Text('${p.clientName} · ${p.address}', style: t.bodySmall, maxLines: 2, overflow: TextOverflow.ellipsis)),
              if (widget.canPlace && widget.sync != null)
                TextButton(key: ValueKey('place-${p.siteId}'), onPressed: () => _place(p), child: const Text('Place')),
            ]),
          ),
      ],
    ]);
  }

  Widget _map(List<MapPlace> placed) {
    // Pins at one spot (two clients in one industrial park; "Rd" and
    // "Road") fan out a little so each can be tapped (adviser round 3, 10).
    final seen = <String, int>{};
    LatLng at(SitePosition p) {
      final k = '${p.lat.toStringAsFixed(5)},${p.lon.toStringAsFixed(5)}';
      final n = seen[k] = (seen[k] ?? -1) + 1;
      return LatLng(p.lat + n * 0.0004, p.lon + n * 0.0004);
    }

    final points = [for (final p in placed) (p, at(p.position!))];
    // Fit the mainland: the Chatham Islands (west of -180) would stretch the
    // view round the world (adviser round 4, 14).
    final fit = points.where((x) => x.$2.longitude > 0).toList();
    final lats = fit.map((x) => x.$2.latitude), lons = fit.map((x) => x.$2.longitude);
    final bounds = fit.length < 2
        ? null
        : LatLngBounds(LatLng(lats.reduce((a, b) => a < b ? a : b), lons.reduce((a, b) => a < b ? a : b)),
            LatLng(lats.reduce((a, b) => a > b ? a : b), lons.reduce((a, b) => a > b ? a : b)));
    final tiles = MapTiles.background(_aerial);
    return ClipRRect(
      borderRadius: BorderRadius.circular(Radii.md),
      child: SizedBox(
        key: const ValueKey('map'),
        height: 360,
        child: FlutterMap(
          // A new pin, focus or region refits the view.
          key: ValueKey('map-fit-${points.length}-${widget.focus?.kind}-${widget.focus?.stage}-$_region'),
          options: MapOptions(
            initialCenter: points.length == 1 ? points.first.$2 : MapTiles.nzCentre,
            initialZoom: points.length == 1 ? 12 : 5,
            initialCameraFit: bounds == null ? null : CameraFit.bounds(bounds: bounds, padding: const EdgeInsets.all(40), maxZoom: 14),
            // The mouse wheel scrolls the page, not the map: zoom with the buttons or a pinch.
            // On a touch screen one finger scrolls the page and two move the map, so
            // the map never traps the page (adviser round 3, 4).
            interactionOptions: InteractionOptions(flags: _touch
                ? InteractiveFlag.pinchZoom | InteractiveFlag.pinchMove | InteractiveFlag.doubleTapZoom
                : InteractiveFlag.all & ~InteractiveFlag.scrollWheelZoom),
            // The sea, where LINZ has no tiles: no grey squares.
            backgroundColor: MapTiles.sea,
          ),
          children: [
            ?tiles,
            MarkerLayer(markers: [
              for (final (p, ll) in points)
                Marker(
                  point: ll,
                  width: 34,
                  height: 34,
                  child: GestureDetector(
                    key: ValueKey('pin-${p.key}'),
                    onTap: () => _openPin(p),
                    child: Semantics(
                      button: true,
                      label: '${p.clientName}, ${p.address}: ${p.state.label}',
                      child: Container(
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: stateColour(p.state),
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                          boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 3)],
                        ),
                        child: p.locations.length > 1
                            ? Text('${p.locations.length}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12))
                            : null,
                      ),
                    ),
                  ),
                ),
            ]),
            const MapAttribution(),
            const _ZoomButtons(),
            BackgroundSwitch(aerial: _aerial, onChanged: (v) => setState(() => _aerial = v)),
          ],
        ),
      ),
    );
  }

  void _openPin(MapPlace p) {
    final t = Theme.of(context).textTheme;
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          key: const ValueKey('pin-card'),
          padding: const EdgeInsets.all(Space.lg),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(p.clientName, style: t.titleMedium),
            Text(p.address, style: t.bodySmall),
            const SizedBox(height: Space.md),
            for (final l in p.locations)
              Padding(
                padding: const EdgeInsets.only(bottom: Space.xs),
                child: Row(children: [
                  Container(width: 10, height: 10, decoration: BoxDecoration(color: stateColour(l.state), shape: BoxShape.circle)),
                  const SizedBox(width: Space.sm),
                  Expanded(child: Text('${l.name} · ${ProcessStage.label(l.stage)} · ${l.state.label}', style: t.bodyMedium)),
                  TextButton(
                    key: ValueKey('pin-open-${l.jobId}'),
                    onPressed: () {
                      Navigator.of(ctx).pop();
                      context.go('/jobs/${l.jobId}');
                    },
                    child: const Text('Open job'),
                  ),
                ]),
              ),
            if (widget.canPlace && widget.sync != null)
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  key: const ValueKey('pin-move'),
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    _place(p);
                  },
                  icon: const Icon(Icons.edit_location_alt_outlined, size: 18),
                  label: const Text('Move the pin'),
                ),
              ),
          ]),
        ),
      ),
    );
  }
}

/// Zoom in and out, since the mouse wheel is left to the page.
class _ZoomButtons extends StatelessWidget {
  const _ZoomButtons();

  @override
  Widget build(BuildContext context) {
    final c = MapController.of(context);
    final cam = MapCamera.of(context);
    Widget b(String key, IconData icon, String tip, double dz) => Material(
          color: Colors.white,
          elevation: 1,
          borderRadius: BorderRadius.circular(Radii.sm),
          child: IconButton(
            key: ValueKey(key),
            tooltip: tip,
            visualDensity: VisualDensity.compact,
            icon: Icon(icon, size: 18),
            onPressed: () => c.move(cam.center, (cam.zoom + dz).clamp(4, 18).toDouble()),
          ),
        );
    return Align(
      alignment: Alignment.topLeft,
      child: Padding(
        padding: const EdgeInsets.all(Space.sm),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          b('map-zoom-in', Icons.add, 'Zoom in', 1),
          const SizedBox(height: Space.xs),
          b('map-zoom-out', Icons.remove, 'Zoom out', -1),
        ]),
      ),
    );
  }
}
