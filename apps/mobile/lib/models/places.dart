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

class MapPlace {
  final String key, clientName, address;
  final int clientId, siteId;
  final SitePosition? position;
  final PlaceState state;
  final List<PlaceLocation> locations;
  const MapPlace({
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
