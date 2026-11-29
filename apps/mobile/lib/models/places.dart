// Sites on the map, as GET /api/places returns them (docs/20261129-landing,
// Phase 2). One place = one client + address: every job there shares it.

/// The 16 regions, plus the Chatham Islands (outside any region). The same
/// list as the server's (apps/server/src/places.mjs).
const kNzRegions = [
  'Northland', 'Auckland', 'Waikato', 'Bay of Plenty', 'Gisborne', "Hawke's Bay",
  'Taranaki', 'Manawatū-Whanganui', 'Wellington', 'Tasman', 'Nelson', 'Marlborough',
  'West Coast', 'Canterbury', 'Otago', 'Southland', 'Chatham Islands',
];

/// Worst first: a pin takes the worst state of its locations.
enum PlaceState {
  attention('attention', 'Refused or action overdue'),
  renewalDue('renewal_due', 'Renewal due or lapsed'),
  inProgress('in_progress', 'In progress'),
  inForce('in_force', 'Certificate in force'),
  other('other', 'Closed');

  final String wire, label;
  const PlaceState(this.wire, this.label);
  static PlaceState parse(Object? s) => values.firstWhere((v) => v.wire == s, orElse: () => other);
}

class SitePosition {
  final double lat, lon;
  final String? region;
  final String source;
  const SitePosition(this.lat, this.lon, {this.region, this.source = 'hand'});
  static SitePosition? fromJson(Object? j) {
    if (j is! Map) return null;
    final lat = (j['lat'] as num?)?.toDouble(), lon = (j['lon'] as num?)?.toDouble();
    if (lat == null || lon == null) return null;
    return SitePosition(lat, lon, region: j['region'] as String?, source: j['source'] as String? ?? 'hand');
  }
}

class PlaceLocation {
  final String name, stage;
  final int jobId;
  final PlaceState state;
  const PlaceLocation(this.name, this.jobId, this.stage, this.state);
}

/// One job at a place, with the flags the Overview figures count (Phase 2b).
class PlaceJob {
  final int jobId;
  final String location, stage;
  final bool inForce, renewalDue, openNc;
  const PlaceJob(this.jobId, this.location, this.stage, {this.inForce = false, this.renewalDue = false, this.openNc = false});

  static const _decided = {'certificate_issued', 'monitoring', 'closed', 'referred'};
  bool get undecided => !_decided.contains(stage);

  factory PlaceJob.fromJson(Map<String, dynamic> j) => PlaceJob(
        (j['jobId'] as num).toInt(), '${j['location'] ?? ''}', '${j['stage'] ?? ''}',
        inForce: j['inForce'] == true, renewalDue: j['renewalDue'] == true, openNc: j['openNc'] == true);
}

/// What a tapped figure or pipeline bar asks the map to show.
class MapFocus {
  /// 'active' | 'inForce' | 'renewals' | 'openNc' | 'stage'.
  final String kind;
  final String? stage;
  final String label;

  /// What the tile or bar counts, to reconcile with what the map can show:
  /// jobs (active, stage) or locations (in force, renewals); null: no count.
  final int? expected;
  final bool countsLocations;
  const MapFocus(this.kind, this.label, {this.stage, this.expected, this.countsLocations = false});

  bool matches(PlaceJob j) => switch (kind) {
        'active' => j.undecided,
        'inForce' => j.inForce,
        'renewals' => j.renewalDue,
        'openNc' => j.openNc,
        'stage' => j.stage == stage,
        _ => true,
      };

  @override
  bool operator ==(Object other) => other is MapFocus && other.kind == kind && other.stage == stage;
  @override
  int get hashCode => Object.hash(kind, stage);
}

class MapPlace {
  final String key, clientName, address;
  final int clientId, siteId;
  final SitePosition? position;
  final PlaceState state;
  final List<PlaceLocation> locations;
  final List<PlaceJob> jobs;
  const MapPlace({
    this.jobs = const [],
    required this.key,
    required this.clientId,
    required this.clientName,
    required this.address,
    required this.siteId,
    required this.position,
    required this.state,
    required this.locations,
  });

  factory MapPlace.fromJson(Map<String, dynamic> j) => MapPlace(
        key: '${j['key']}',
        clientId: (j['clientId'] as num).toInt(),
        clientName: j['clientName'] as String? ?? '',
        address: j['address'] as String? ?? '',
        siteId: (j['siteId'] as num).toInt(),
        position: SitePosition.fromJson(j['place']),
        state: PlaceState.parse(j['state']),
        locations: [
          for (final l in ((j['locations'] as List?) ?? const []).cast<Map>())
            PlaceLocation('${l['name'] ?? ''}', (l['jobId'] as num).toInt(), '${l['stage'] ?? ''}', PlaceState.parse(l['state'])),
        ],
        jobs: [for (final x in ((j['jobs'] as List?) ?? const []).cast<Map>()) PlaceJob.fromJson(x.cast<String, dynamic>())],
      );
}

/// Sites per region, with how many are in each state; unknown region last.
class RegionCount {
  final String region;
  final Map<PlaceState, int> byState;
  const RegionCount(this.region, this.byState);
  int get total => byState.values.fold(0, (a, b) => a + b);
}

const kRegionUnknown = 'Region not recorded';

List<RegionCount> byRegion(List<MapPlace> places) {
  final m = <String, Map<PlaceState, int>>{};
  for (final p in places) {
    final pos = p.position;
    if (pos == null) continue;
    final r = pos.region ?? kRegionUnknown;
    final c = m.putIfAbsent(r, () => {});
    c[p.state] = (c[p.state] ?? 0) + 1;
  }
  int order(String r) => r == kRegionUnknown ? 999 : kNzRegions.indexOf(r);
  final keys = m.keys.toList()..sort((a, b) => order(a).compareTo(order(b)));
  return [for (final k in keys) RegionCount(k, m[k]!)];
}
