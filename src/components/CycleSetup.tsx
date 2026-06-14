import { useState } from "react";
import { IonButton, IonDatetime, IonIcon } from "@ionic/react";
import { addOutline, removeOutline } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { format, formatISO, parseISO, startOfToday, subMonths } from "date-fns";

import type { Cycle } from "../data/ICycle";
import { getCurrentTranslation } from "../utils/translation";
import "./CycleSetup.css";

interface StepperProps {
  value: number;
  min: number;
  max: number;
  suffix: string;
  theme: string;
  onChange: (v: number) => void;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

const Stepper = ({
  value,
  min,
  max,
  suffix,
  theme,
  onChange,
}: StepperProps) => (
  <div className="cs-stepper">
    <IonButton
      fill="clear"
      color={`dark-${theme}`}
      disabled={value <= min}
      onClick={() => onChange(clamp(value - 1, min, max))}
      aria-label="decrease"
    >
      <IonIcon
        slot="icon-only"
        icon={removeOutline}
      />
    </IonButton>
    <span className="cs-stepper-value">
      {value} <small>{suffix}</small>
    </span>
    <IonButton
      fill="clear"
      color={`dark-${theme}`}
      disabled={value >= max}
      onClick={() => onChange(clamp(value + 1, min, max))}
      aria-label="increase"
    >
      <IonIcon
        slot="icon-only"
        icon={addOutline}
      />
    </IonButton>
  </div>
);

interface CycleSetupProps {
  initial?: { startDate: string; periodLength: number; cycleLength: number };
  theme: string;
  saveLabel?: string;
  onSave: (cycle: Cycle) => void;
}

// A clear, guided cycle setup: pick the FIRST day of the last period, how long
// it lasts, and the average cycle length. Removes all ambiguity about what to
// mark (the previous "tap days on a calendar" flow was easy to misread).
export const CycleSetup = ({
  initial,
  theme,
  saveLabel,
  onSave,
}: CycleSetupProps) => {
  const { t } = useTranslation();

  const [startISO, setStartISO] = useState<string>(
    initial?.startDate
      ? formatISO(parseISO(initial.startDate))
      : formatISO(startOfToday()),
  );
  const [periodLength, setPeriodLength] = useState(
    initial && initial.periodLength > 1 ? initial.periodLength : 5,
  );
  const [cycleLength, setCycleLength] = useState(initial?.cycleLength || 28);

  const submit = () => {
    onSave({
      cycleLength,
      periodLength,
      startDate: format(parseISO(startISO), "yyyy-MM-dd"),
    });
  };

  return (
    <div className="cycle-setup">
      <div className="cs-field">
        <div className="cs-label">{t("When did your last period start?")}</div>
        <p className="cs-hint">
          {t("Pick the first day you started bleeding.")}
        </p>
        <IonDatetime
          className={`welcome-calendar-${theme} cs-calendar`}
          presentation="date"
          locale={getCurrentTranslation()}
          mode="md"
          size="cover"
          value={startISO}
          max={formatISO(startOfToday())}
          min={formatISO(subMonths(startOfToday(), 3))}
          firstDayOfWeek={1}
          onIonChange={(e) => {
            if (typeof e.detail.value === "string") {
              setStartISO(e.detail.value);
            }
          }}
        />
      </div>

      <div className="cs-field">
        <div className="cs-label">
          {t("How many days does your period last?")}
        </div>
        <Stepper
          value={periodLength}
          min={2}
          max={10}
          suffix={t("days")}
          theme={theme}
          onChange={setPeriodLength}
        />
      </div>

      <div className="cs-field">
        <div className="cs-label">
          {t("How long is your cycle, on average?")}
        </div>
        <p className="cs-hint">
          {t("First day of one period to the next. Average is 28.")}
        </p>
        <Stepper
          value={cycleLength}
          min={20}
          max={45}
          suffix={t("days")}
          theme={theme}
          onChange={setCycleLength}
        />
      </div>

      <IonButton
        className={`main ${theme}`}
        mode="md"
        expand="block"
        onClick={submit}
      >
        {saveLabel ?? t("Save")}
      </IonButton>
    </div>
  );
};
