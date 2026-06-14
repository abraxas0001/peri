import { useContext } from "react";
import { parseISO } from "date-fns";
import { useTranslation } from "react-i18next";

import { CyclesContext, SettingsContext, ThemeContext } from "../state/Context";
import {
  getPredictedCycleLength,
  getCycleVariability,
  getRegularityLabel,
} from "../state/CalculationLogics";
import { getNextPeriodDate, getNextFertileDate } from "../state/calendarMarks";
import { format } from "../utils/datetime";
import "./CycleInsights.css";

// Personalised insights: how regular her cycle is, the predicted next period
// and fertile window, and the prediction confidence. All values come from the
// adaptive predictor, so they sharpen as she logs more cycles.
export const CycleInsights = () => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { cycles } = useContext(CyclesContext);
  const { maxNumberOfDisplayedCycles } = useContext(SettingsContext);

  if (cycles.length === 0) {
    return null;
  }

  const predictedCycle = getPredictedCycleLength(
    cycles,
    maxNumberOfDisplayedCycles,
  );
  const variability = getCycleVariability(cycles, maxNumberOfDisplayedCycles);
  const regularity = getRegularityLabel(cycles, maxNumberOfDisplayedCycles);

  const nextPeriod = getNextPeriodDate(cycles, maxNumberOfDisplayedCycles);
  const nextFertile = getNextFertileDate(cycles, maxNumberOfDisplayedCycles);

  const regularityText: Record<string, string> = {
    regular: t("Regular"),
    "somewhat-variable": t("Somewhat variable"),
    irregular: t("Irregular"),
    unknown: t("Learning..."),
  };

  const regularityHint: Record<string, string> = {
    regular: t("Your cycle is steady — predictions are reliable."),
    "somewhat-variable": t(
      "Your cycle varies a little — predictions adjust as you log.",
    ),
    irregular: t(
      "Your cycle varies a lot — treat predicted dates as a window, not a day.",
    ),
    unknown: t("Log a few cycles and Peri will learn your rhythm."),
  };

  return (
    <div className={`cycle-insights cycle-insights-${theme}`}>
      <div className="ci-header">
        <span className="ci-title">{t("Your cycle insights")}</span>
        <span className={`ci-chip ci-chip-${regularity}`}>
          {regularityText[regularity]}
        </span>
      </div>

      <div className="ci-grid">
        <div className="ci-stat">
          <span className="ci-value">
            {predictedCycle > 0 ? predictedCycle : "—"}
            {predictedCycle > 0 && variability !== null && (
              <span className="ci-confidence">
                {" "}
                ±{Math.max(1, Math.round(variability))}
              </span>
            )}
          </span>
          <span className="ci-label">{t("Predicted cycle (days)")}</span>
        </div>

        <div className="ci-stat">
          <span className="ci-value">
            {nextPeriod ? format(parseISO(nextPeriod), "MMMM d") : "—"}
          </span>
          <span className="ci-label">{t("Next period")}</span>
        </div>

        <div className="ci-stat">
          <span className="ci-value">
            {nextFertile ? format(parseISO(nextFertile), "MMMM d") : "—"}
          </span>
          <span className="ci-label">{t("Next fertile window")}</span>
        </div>
      </div>

      <p className="ci-hint">{regularityHint[regularity]}</p>
    </div>
  );
};
