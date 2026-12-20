// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Daily walk-over visit counts and weight series. Flags a missed water visit
// or a sharp drop against the animal's recent median.

function dayKey(unixTime) {
  const ms = unixTime > 1e12 ? unixTime : unixTime * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export class ScaleVisitLog {
  constructor({
    dropKg = 25,
    dropFraction = 0.08,
    expectedDailyVisits = 1,
  } = {}) {
    this.dropKg = dropKg;
    this.dropFraction = dropFraction;
    this.expectedDailyVisits = expectedDailyVisits;
    this.byAnimal = new Map();
  }

  record(payload, { nodeId, seq, arrivalTime } = {}) {
    const animalId = payload.animalId ?? '0000000000000000';
    if (!this.byAnimal.has(animalId)) {
      this.byAnimal.set(animalId, {
        animalId,
        id_kind: payload.id_kind,
        visits: [],
        days: new Map(),
      });
    }
    const rec = this.byAnimal.get(animalId);
    rec.id_kind = payload.id_kind ?? rec.id_kind;
    const unix = payload.unix_time || (arrivalTime ? Math.floor(arrivalTime / 1000) : 0);
    const day = dayKey(unix || Math.floor(Date.now() / 1000));
    const visit = {
      unix_time: unix,
      day,
      weightKg: payload.weightKg,
      weightTenthsKg: payload.weightTenthsKg,
      confidence: payload.confidence,
      sample_count: payload.sample_count,
      waterVisit: Boolean(payload.waterVisit),
      nodeId,
      seq,
    };
    rec.visits.push(visit);
    if (!rec.days.has(day)) rec.days.set(day, []);
    rec.days.get(day).push(visit);
    return visit;
  }

  series(animalId) {
    return this.byAnimal.get(animalId)?.visits ?? [];
  }

  dailyCount(animalId, day) {
    return this.byAnimal.get(animalId)?.days.get(day)?.length ?? 0;
  }

  alerts({ day, knownAnimals } = {}) {
    const today = day ?? new Date().toISOString().slice(0, 10);
    const animals = knownAnimals ?? [...this.byAnimal.keys()];
    const out = [];
    for (const animalId of animals) {
      const rec = this.byAnimal.get(animalId);
      const todayVisits = rec?.days.get(today) ?? [];
      const waterToday = todayVisits.filter((v) => v.waterVisit).length;
      if (waterToday < this.expectedDailyVisits) {
        out.push({
          animalId,
          kind: 'missed_water_visit',
          day: today,
          waterVisits: waterToday,
          expected: this.expectedDailyVisits,
        });
      }
      if (!rec || rec.visits.length < 2) continue;
      const latest = rec.visits[rec.visits.length - 1];
      const prior = rec.visits.slice(0, -1).map((v) => v.weightKg);
      const baseline = median(prior.slice(-7));
      if (baseline == null) continue;
      const drop = baseline - latest.weightKg;
      if (drop >= this.dropKg || drop / baseline >= this.dropFraction) {
        out.push({
          animalId,
          kind: 'sharp_weight_drop',
          day: latest.day,
          latestKg: latest.weightKg,
          baselineKg: baseline,
          dropKg: Math.round(drop * 10) / 10,
        });
      }
    }
    return out;
  }

  summary() {
    return [...this.byAnimal.values()].map((rec) => ({
      animalId: rec.animalId,
      id_kind: rec.id_kind,
      visitCount: rec.visits.length,
      days: Object.fromEntries(
        [...rec.days.entries()].map(([day, visits]) => [
          day,
          {
            visits: visits.length,
            waterVisits: visits.filter((v) => v.waterVisit).length,
            weightsKg: visits.map((v) => v.weightKg),
          },
        ]),
      ),
      series: rec.visits.map((v) => ({
        unix_time: v.unix_time,
        weightKg: v.weightKg,
        waterVisit: v.waterVisit,
      })),
    }));
  }
}
