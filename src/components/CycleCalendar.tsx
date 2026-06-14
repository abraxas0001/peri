import { useContext, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfToday,
  startOfWeek,
  subMonths,
} from "date-fns";
import { IonButton, IonIcon } from "@ionic/react";
import {
  chevronBackOutline,
  chevronForwardOutline,
  pencilOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";

import { CyclesContext, SettingsContext, ThemeContext } from "../state/Context";
import { getCalendarMarks, getDayPhase } from "../state/calendarMarks";
import { format } from "../utils/datetime";
import "./CycleCalendar.css";

type DayKind = "period" | "ovulation" | "forecast" | "none";

interface CycleCalendarProps {
  onEdit?: () => void;
}

// Custom, at-a-glance month calendar that colour-codes each day by what's
// happening (period / fertile-ovulation / predicted period) with a legend, a
// pencil to edit, and a tap-to-explain caption shown at the top.
export const CycleCalendar = ({ onEdit }: CycleCalendarProps) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { cycles } = useContext(CyclesContext);
  const { maxNumberOfDisplayedCycles } = useContext(SettingsContext);

  // Always opens on the current month; resets to today on every (re)mount/refresh.
  const [visibleMonth, setVisibleMonth] = useState(
    startOfMonth(startOfToday()),
  );
  const [selected, setSelected] = useState<string | null>(null);

  const marks = useMemo(
    () => getCalendarMarks(cycles, maxNumberOfDisplayedCycles),
    [cycles, maxNumberOfDisplayedCycles],
  );

  const classify = (k: string): DayKind => {
    if (marks.period.has(k)) return "period";
    if (marks.ovulation.has(k)) return "ovulation";
    if (marks.forecast.has(k)) return "forecast";
    return "none";
  };

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(visibleMonth), {
      weekStartsOn: 1,
    });
    const gridEnd = endOfWeek(endOfMonth(visibleMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [visibleMonth]);

  const weekdays = useMemo(() => {
    const start = startOfWeek(startOfToday(), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) =>
      format(
        eachDayOfInterval({
          start,
          end: endOfWeek(start, { weekStartsOn: 1 }),
        })[i],
        "EEEEEE",
      ),
    );
  }, []);

  // What to say about a tapped day. Marked days explain themselves; any other
  // day is described by the phase it falls in (computed from her rhythm).
  const describeDay = (k: string, kind: DayKind): string => {
    switch (kind) {
      case "period":
        return t("Period");
      case "ovulation":
        return t("Fertile window — higher chance of pregnancy");
      case "forecast":
        return t("Predicted period");
      default:
        break;
    }
    switch (getDayPhase(k, cycles, maxNumberOfDisplayedCycles)) {
      case "follicular":
        return t("Follicular phase — energy building");
      case "luteal":
        return t("Luteal phase — winding down");
      case "menstrual":
        return t("Around period time");
      case "ovulation":
        return t("Near the fertile window");
      default:
        return t("No data for this day");
    }
  };

  const captionDate = selected ?? format(startOfToday(), "yyyy-MM-dd");
  const captionKind = classify(captionDate);

  return (
    <div className={`cycle-calendar ${theme}`}>
      <div className="cc-header">
        <span className="cc-title">{format(visibleMonth, "MMMM yyyy")}</span>
        <div className="cc-header-actions">
          <IonButton
            fill="clear"
            size="small"
            color={`dark-${theme}`}
            onClick={() => setVisibleMonth((m) => subMonths(m, 1))}
          >
            <IonIcon
              slot="icon-only"
              icon={chevronBackOutline}
            />
          </IonButton>
          <IonButton
            fill="clear"
            size="small"
            color={`dark-${theme}`}
            onClick={() => setVisibleMonth((m) => addMonths(m, 1))}
          >
            <IonIcon
              slot="icon-only"
              icon={chevronForwardOutline}
            />
          </IonButton>
          {onEdit && (
            <IonButton
              fill="clear"
              size="small"
              color={`dark-${theme}`}
              onClick={onEdit}
              aria-label={t("edit")}
            >
              <IonIcon
                slot="icon-only"
                icon={pencilOutline}
              />
            </IonButton>
          )}
        </div>
      </div>

      <div className="cc-caption">
        <strong>{format(new Date(captionDate), "MMMM d")}</strong>
        <span className={`cc-caption-kind cc-${captionKind}-text`}>
          {describeDay(captionDate, captionKind)}
        </span>
      </div>

      <div className="cc-weekdays">
        {weekdays.map((w, i) => (
          <div
            key={i}
            className="cc-weekday"
          >
            {w}
          </div>
        ))}
      </div>

      <div className="cc-grid">
        {days.map((day) => {
          const k = format(day, "yyyy-MM-dd");
          const kind = classify(k);
          const outside = !isSameMonth(day, visibleMonth);
          const classes = [
            "cc-day",
            `cc-${kind}`,
            outside ? "cc-outside" : "",
            isToday(day) ? "cc-today" : "",
            selected === k ? "cc-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              type="button"
              key={k}
              className={classes}
              onClick={() => setSelected(k)}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>

      <div className="cc-legend">
        <span className="cc-legend-item">
          <span className="cc-swatch cc-period" /> {t("Period")}
        </span>
        <span className="cc-legend-item">
          <span className="cc-swatch cc-ovulation" /> {t("Fertile / ovulation")}
        </span>
        <span className="cc-legend-item">
          <span className="cc-swatch cc-forecast" /> {t("Predicted period")}
        </span>
        <span className="cc-legend-item">
          <span className="cc-swatch cc-today-swatch" /> {t("Today")}
        </span>
      </div>
    </div>
  );
};
