import { DateTime } from "luxon";
import pkg from "rrule";
// Extract CommonJS exports from the default import
const { RRule, RRuleSet, Weekday } = pkg;
// Map short weekday codes to RRule weekdays
const WEEKDAY_MAP = {
    MO: RRule.MO,
    TU: RRule.TU,
    WE: RRule.WE,
    TH: RRule.TH,
    FR: RRule.FR,
    SA: RRule.SA,
    SU: RRule.SU,
};
/**
 * Converts a Nuvvio Series object into an RRule instance.
 */
export function toRRule(series) {
    const tz = series.timezone || "America/Los_Angeles";
    const dtstart = DateTime.fromISO(series.startDate, { zone: tz })
        .startOf("day")
        .toJSDate();
    const freqMap = {
        DAILY: RRule.DAILY,
        WEEKLY: RRule.WEEKLY,
        MONTHLY: RRule.MONTHLY,
    };
    return new RRule({
        freq: freqMap[series.rrule.freq],
        byweekday: (series.rrule.byweekday || []).map((d) => WEEKDAY_MAP[d]),
        interval: series.rrule.interval ?? 1,
        until: series.rrule.until
            ? DateTime.fromISO(series.rrule.until, { zone: tz })
                .endOf("day")
                .toJSDate()
            : undefined,
        count: series.rrule.count,
        dtstart,
    });
}
/**
 * Expands a recurrence rule for preview purposes (e.g., first 6 dates).
 */
export function expandPreview(series, count) {
    const rule = toRRule(series);
    const dates = rule.all((d, i) => i < count);
    return dates.map((d) => DateTime.fromJSDate(d).toISODate());
}
/**
 * Expands recurrence rules within a given date window.
 */
export function expandWindow(series, fromISO, toISO) {
    const rule = toRRule(series);
    const from = DateTime.fromISO(fromISO).startOf("day").toJSDate();
    const to = DateTime.fromISO(toISO).endOf("day").toJSDate();
    const set = new RRuleSet();
    set.rrule(rule);
    // Exclude skipped dates
    (series.exceptions || []).forEach((ex) => {
        const exDate = DateTime.fromISO(ex).startOf("day").toJSDate();
        set.exdate(exDate);
    });
    const dates = set.between(from, to, true);
    return dates.map((d) => DateTime.fromJSDate(d).toISODate());
}
