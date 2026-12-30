// The sun over Gandhinagar. It lights the room, but the page never says so.
const LATITUDE = 23.2156;
const LONGITUDE = 72.6369;
const RAD = Math.PI / 180;
const DAY_MS = 864e5;
const INDIA_MS = 5.5 * 36e5;

// height above the horizon in degrees, and the hour angle: below 0 before noon, above 0 after it
export function sunAt(time) {
  const day = time / DAY_MS - 10957.5; // since noon on 1 January 2000
  const anomaly = (357.529 + 0.98560028 * day) * RAD;
  const longitude =
    (280.459 + 0.98564736 * day + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = 23.439 * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const turn = ((18.697374558 + 24.06570982441908 * day) * 15 + LONGITUDE) * RAD - ascension;
  const hourAngle = Math.atan2(Math.sin(turn), Math.cos(turn));
  const height = Math.asin(
    Math.sin(LATITUDE * RAD) * Math.sin(declination) +
      Math.cos(LATITUDE * RAD) * Math.cos(declination) * Math.cos(hourAngle)
  );
  return { height: height / RAD, hourAngle };
}

// The moment when the clock in Gandhinagar shows this hour, today
export function todayAt(hour, now = Date.now()) {
  return Math.floor((now + INDIA_MS) / DAY_MS) * DAY_MS - INDIA_MS + hour * 36e5;
}
