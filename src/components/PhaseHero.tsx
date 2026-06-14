import { useContext } from "react";
import { parseISO } from "date-fns";
import { IonIcon } from "@ionic/react";
import { chevronForwardOutline } from "ionicons/icons";
import { useTranslation } from "react-i18next";

import { CyclesContext, SettingsContext, ThemeContext } from "../state/Context";
import {
  getDaysBeforePeriod,
  getPregnancyChance,
} from "../state/CalculationLogics";
import { getNextPeriodDate } from "../state/calendarMarks";
import { getPhaseInfo, type PhaseInfo } from "../state/phaseInfo";
import { format } from "../utils/datetime";
import "./PhaseHero.css";

const ACCENT_HEX: Record<PhaseInfo["accent"], string> = {
  period: "#d4567a",
  follicular: "#5aa469",
  ovulation: "#3c9b9e",
  luteal: "#6654bf",
  neutral: "#6654bf",
};

interface PhaseHeroProps {
  onInfo: () => void;
}

// The home dashboard hero: current phase, predicted mood/energy, the
// days-before-period headline, and the fertility line.
export const PhaseHero = ({ onInfo }: PhaseHeroProps) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { cycles } = useContext(CyclesContext);
  const { maxNumberOfDisplayedCycles } = useContext(SettingsContext);

  const info = getPhaseInfo(cycles, maxNumberOfDisplayedCycles);
  const daysBefore = getDaysBeforePeriod(cycles, maxNumberOfDisplayedCycles);
  const pregnancy = getPregnancyChance(cycles, maxNumberOfDisplayedCycles);
  const nextPeriod = getNextPeriodDate(cycles, maxNumberOfDisplayedCycles);
  const accent = ACCENT_HEX[info.accent];

  return (
    <div
      className={`phase-hero phase-hero-${theme}`}
      style={{
        borderColor: accent,
        background:
          theme === "dark"
            ? `linear-gradient(135deg, ${accent}26 0%, var(--ion-color-calendar-dark) 55%)`
            : `linear-gradient(135deg, ${accent}1f 0%, #ffffff 60%)`,
      }}
    >
      <div className="phase-hero-top">
        <span
          className="phase-hero-emoji"
          aria-hidden
        >
          {info.emoji}
        </span>
        <div className="phase-hero-phase">
          <span
            className="phase-hero-title"
            style={{ color: accent }}
          >
            {info.title}
          </span>
          {info.id !== "none" && (
            <div className="phase-hero-chips">
              <span
                className="phase-hero-chip"
                style={{ background: accent }}
              >
                {info.mood}
              </span>
              <span className="phase-hero-chip phase-hero-chip-outline">
                {info.energy}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="phase-hero-headline">
        <span className="phase-hero-headline-title">{daysBefore.title}</span>
        <span
          className="phase-hero-headline-days"
          style={{ color: `var(--ion-color-dark-${theme})` }}
        >
          {daysBefore.days}
        </span>
        {nextPeriod && info.id !== "menstrual" && info.id !== "none" && (
          <span className="phase-hero-nextdate">
            {t("Next period around")} {format(parseISO(nextPeriod), "MMMM d")}
          </span>
        )}
      </div>

      <p className="phase-hero-vibe">{info.vibe}</p>

      {cycles.length === 1 && (
        <p className="phase-hero-estimate">
          {t(
            "Estimate from 1 cycle — log more periods for sharper predictions.",
          )}
        </p>
      )}

      {cycles.length > 1 && (
        <button
          type="button"
          className="phase-hero-fertility"
          onClick={onInfo}
        >
          <span style={{ color: accent, fontWeight: 600 }}>{pregnancy}</span>
          <span>{t("chance of getting pregnant")}</span>
          <IonIcon icon={chevronForwardOutline} />
        </button>
      )}
    </div>
  );
};
