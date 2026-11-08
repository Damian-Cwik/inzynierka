import { useEffect, useState } from "react";
import { campusNow } from "@/lib/campusTime";
import type { WallTime } from "@/lib/campusTime";

const REFRESH_MS = 30_000;

/** Aktualny czas kampusu (Europe/Warsaw), odświeżany co 30 s. */
export function useCampusNow(): WallTime {
  const [now, setNow] = useState<WallTime>(() => campusNow());

  useEffect(() => {
    const id = setInterval(() => setNow(campusNow()), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  return now;
}
