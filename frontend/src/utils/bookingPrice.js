export function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:00`;
}

export function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  const period = hours >= 12 ? "PM" : "AM";

  return `${hours % 12 || 12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${hours ? `${hours}h ` : ""}${mins ? `${mins}m` : ""}`.trim();
}

export function calculateBookingPrice(
  segments,
  start,
  end
) {
  let total = 0;
  let coveredMinutes = 0;

  if (end - start < 30) {
    return {
      valid: false,
      total: 0,
      message: "Minimum booking is 30 minutes",
    };
  }

  for (const segment of segments) {
    const segmentStart = timeToMinutes(
      segment.startTime
    );

    const segmentEnd = timeToMinutes(
      segment.endTime
    );

    const overlapStart = Math.max(
      start,
      segmentStart
    );

    const overlapEnd = Math.min(
      end,
      segmentEnd
    );

    if (overlapStart >= overlapEnd) continue;

    if (segment.status !== "AVAILABLE") {
      return {
        valid: false,
        total: 0,
        message: "Selected time is unavailable",
      };
    }

    const minutes = overlapEnd - overlapStart;

    total +=
      (minutes * Number(segment.hourlyRate)) / 60;

    coveredMinutes += minutes;
  }

  if (coveredMinutes !== end - start) {
    return {
      valid: false,
      total: 0,
      message: "Selected time is outside available hours",
    };
  }

  return {
    valid: true,
    total: Math.round(total * 100) / 100,
    message: "",
  };
}