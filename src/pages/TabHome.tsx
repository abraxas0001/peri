import { useContext, useEffect, useRef, useState } from "react";
import {
  IonContent,
  IonPage,
  useIonRouter,
  IonDatetime,
  IonButton,
  IonCol,
  IonButtons,
  IonModal,
  IonToolbar,
  useIonAlert,
} from "@ionic/react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useTranslation } from "react-i18next";
import {
  parseISO,
  startOfToday,
  formatISO,
  subMonths,
  min,
  startOfMonth,
  max,
} from "date-fns";
import { CyclesContext, SettingsContext, ThemeContext } from "../state/Context";

import { configuration } from "../data/AppConfiguration";

import Welcome from "../modals/WelcomeModal";
import InfoModal from "../modals/InfoModal";
import { PhaseHero } from "../components/PhaseHero";
import { CycleCalendar } from "../components/CycleCalendar";

import {
  getNewCyclesHistory,
  getPeriodDates,
  getActiveDates,
  getPeriodDatesWithNewElement,
  isPeriodToday,
  getPeriodDatesOfLastCycle,
} from "../state/CalculationLogics";
import { getCurrentTranslation } from "../utils/translation";
import { format } from "../utils/datetime";

interface SelectCalendarProps {
  setIsEditCalendar: (newIsOpen: boolean) => void;
}

const EditCalendar = (props: SelectCalendarProps) => {
  const datetimeRef = useRef<null | HTMLIonDatetimeElement>(null);

  const { t } = useTranslation();
  const { cycles, updateCycles } = useContext(CyclesContext);
  const theme = useContext(ThemeContext).theme;
  const maxNumberOfDisplayedCycles =
    useContext(SettingsContext).maxNumberOfDisplayedCycles;

  // NOTE: This is a hack. I fixed the bug: when opening the editing calendar,
  // a month not related to the specified dates opened (May 2021).
  const [datesValue, setDatesValue] = useState([startOfToday().toISOString()]);

  useEffect(() => {
    setDatesValue(getPeriodDates(cycles, maxNumberOfDisplayedCycles));
  }, [cycles, maxNumberOfDisplayedCycles]);

  const periodDays = getPeriodDates(cycles, maxNumberOfDisplayedCycles);
  const lastPeriodDays = getPeriodDatesOfLastCycle(cycles);

  const sortedPeriodDays = periodDays.sort((left, right) => {
    const leftDate = new Date(left);
    const rightDate = new Date(right);
    return leftDate.getTime() - rightDate.getTime();
  });

  const firstPeriodDay = sortedPeriodDays.at(0);
  const lastPeriodDay = sortedPeriodDays.at(-1);

  const firstPeriodDayDate = firstPeriodDay
    ? parseISO(firstPeriodDay)
    : startOfToday();

  const lastPeriodDayDate = lastPeriodDay
    ? parseISO(lastPeriodDay)
    : startOfToday();

  const minDate = formatISO(
    startOfMonth(
      min([
        firstPeriodDayDate,
        subMonths(startOfToday(), maxNumberOfDisplayedCycles),
      ]),
    ),
  );

  const maxDate = formatISO(max([startOfToday(), lastPeriodDayDate]));

  return (
    <IonDatetime
      className={`edit-calendar-${theme}`}
      ref={datetimeRef}
      presentation="date"
      locale={getCurrentTranslation()}
      mode="md"
      size="cover"
      min={minDate}
      max={maxDate}
      multiple
      firstDayOfWeek={1}
      value={datesValue}
      isDateEnabled={(isoDateString) => {
        return getActiveDates(parseISO(isoDateString), cycles);
      }}
    >
      <IonButtons slot="buttons">
        <IonButton
          color={`blackout-${theme}`}
          onClick={() => {
            props.setIsEditCalendar(false);
          }}
        >
          {t("cancel")}
        </IonButton>
        <IonButton
          color={`blackout-${theme}`}
          onClick={() => {
            datetimeRef.current?.confirm().catch((err) => console.error(err));

            let markedDays = (datetimeRef.current?.value as string[]) ?? [];
            const todayFormatted = format(startOfToday(), "yyyy-MM-dd");

            if (
              lastPeriodDays.includes(todayFormatted) &&
              !markedDays.includes(todayFormatted)
            ) {
              markedDays = markedDays.filter((isoDateString) => {
                return !lastPeriodDays.includes(isoDateString);
              });
            }

            const periodDaysString = markedDays.map((isoDateString) => {
              return parseISO(isoDateString).toString();
            });

            updateCycles(getNewCyclesHistory(periodDaysString));
            props.setIsEditCalendar(false);
          }}
        >
          {t("save")}
        </IonButton>
      </IonButtons>
    </IonDatetime>
  );
};

const DemoAlert = () => {
  const [isOpen, setIsOpen] = useState(true);
  const { t } = useTranslation();

  return (
    <IonModal
      id="alert-demo-modal"
      isOpen={isOpen}
    >
      <div className="wrapper">
        <h1>{t("This is just a demo")}</h1>
        <p>
          <span>{t("You can download the application ")}</span>
          <a href="https://github.com/IraSoro/peri/releases/latest">
            {t("here")}
          </a>
        </p>
        <IonCol>
          <IonToolbar>
            <IonButtons slot="primary">
              <IonButton
                onClick={() => setIsOpen(false)}
                color="dark-basic"
              >
                OK
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonCol>
      </div>
    </IonModal>
  );
};

const TabHome = () => {
  const theme = useContext(ThemeContext).theme;
  const { t } = useTranslation();
  const { cycles, updateCycles } = useContext(CyclesContext);
  const maxNumberOfDisplayedCycles =
    useContext(SettingsContext).maxNumberOfDisplayedCycles;
  const [presentAlert] = useIonAlert();

  const onPeriod = isPeriodToday(cycles);

  // Confirmed one-tap log of "my period started today" — starts a new cycle from
  // today. Confirmation prevents the surprise of the calendar suddenly filling
  // with a new period + forecast.
  const logPeriodToday = () => {
    presentAlert({
      header: t("Start your period today?"),
      message: t(
        "Peri will mark today as day 1 of a new period and refresh your predictions.",
      ),
      cssClass: theme,
      buttons: [
        { text: t("cancel"), role: "cancel" },
        {
          text: t("Yes, log it"),
          role: "confirm",
          handler: () => {
            updateCycles(
              getNewCyclesHistory(
                getPeriodDatesWithNewElement(
                  cycles,
                  maxNumberOfDisplayedCycles,
                ),
              ),
            );
          },
        },
      ],
    }).catch((err) => console.error(err));
  };

  const [isInfoModal, setIsInfoModal] = useState(false);
  const [isWelcomeModal, setIsWelcomeModal] = useState(false);
  const [isEditCalendar, setIsEditCalendar] = useState(false);
  const [settled, setSettled] = useState(false);

  const router = useIonRouter();

  // Give data (local storage or API) a moment to load, then show the welcome
  // flow only if there are genuinely no cycles. Works in both local and account
  // modes without flashing on first paint.
  useEffect(() => {
    const id = setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (settled && cycles.length === 0) {
      setIsWelcomeModal(true);
    }
  }, [settled, cycles.length]);

  useEffect(() => {
    const backButtonHandler = () => {
      if (isInfoModal) {
        setIsInfoModal(false);
        router.push("/home");
        return;
      }
      if (!Capacitor.isPluginAvailable("App")) {
        return;
      }
      App.exitApp?.().catch((err) => console.error(err));
    };

    document.addEventListener("ionBackButton", backButtonHandler);

    return () => {
      document.removeEventListener("ionBackButton", backButtonHandler);
    };
  }, [router, isInfoModal]);

  return (
    <IonPage
      style={{ backgroundColor: `var(--ion-color-background-${theme})` }}
    >
      {configuration.features.demoMode && <DemoAlert />}
      <div
        id="wide-screen"
        className={theme}
      >
        <IonContent
          className="ion-padding"
          color={`transparent-${theme}`}
        >
          <Welcome
            isOpen={isWelcomeModal}
            setIsOpen={setIsWelcomeModal}
          />
          <div id="context-size">
            <div style={{ marginTop: "20px" }}>
              <PhaseHero onInfo={() => setIsInfoModal(true)} />
            </div>

            <InfoModal
              isOpen={isInfoModal}
              setIsOpen={setIsInfoModal}
            />

            <IonCol style={{ marginBottom: "16px" }}>
              <IonButton
                className={`main ${theme}`}
                mode="md"
                disabled={onPeriod}
                onClick={logPeriodToday}
              >
                {onPeriod ? t("You're on your period") : t("My period started")}
              </IonButton>
            </IonCol>

            <IonCol>
              {isEditCalendar ? (
                <EditCalendar setIsEditCalendar={setIsEditCalendar} />
              ) : (
                <CycleCalendar onEdit={() => setIsEditCalendar(true)} />
              )}
            </IonCol>
          </div>
        </IonContent>
      </div>
    </IonPage>
  );
};

export default TabHome;
