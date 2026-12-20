// SPDX-License-Identifier: LicenseRef-MITNC-1.0

function coordsFor(frame, nodes) {
  if (frame.msgType === 'COLLAR_POS') {
    return [frame.payload.lon_e7 / 1e7, frame.payload.lat_e7 / 1e7];
  }
  const site = nodes?.[String(frame.nodeId)] ?? nodes?.[frame.nodeId];
  if (site && Number.isFinite(site.lon) && Number.isFinite(site.lat)) {
    return [site.lon, site.lat];
  }
  return null;
}

export function frameToFeature(frame, { nodes = {}, arrivalTime = null, rssi = null } = {}) {
  const coordinates = coordsFor(frame, nodes);
  const site = nodes?.[String(frame.nodeId)] ?? nodes?.[frame.nodeId] ?? {};
  return {
    type: 'Feature',
    geometry: coordinates ? { type: 'Point', coordinates } : null,
    properties: {
      nodeId: frame.nodeId,
      seq: frame.seq,
      msgType: frame.msgType,
      role: frame.role,
      hopLimit: frame.hopLimit,
      relayed: Boolean(frame.flags?.relayed),
      label: site.label ?? null,
      arrivalTime,
      rssi,
      payload: frame.payload,
    },
  };
}

export function toFeatureCollection(features) {
  return {
    type: 'FeatureCollection',
    features,
  };
}

export function toNdjson(records) {
  return records.map((row) => JSON.stringify(row)).join('\n') + (records.length ? '\n' : '');
}
