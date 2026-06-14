import { useContext, useEffect, useState } from "react";
import {
  IonAlert,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonText,
  IonToggle,
  useIonAlert,
} from "@ionic/react";
import {
  arrowDownOutline,
  downloadOutline,
  folderOpenOutline,
  globeOutline,
  colorFillOutline,
  notificationsOutline,
  sparklesOutline,
  timeOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { storage } from "../data/Storage";
import { configuration } from "../data/AppConfiguration";
import { exportConfig, importConfig } from "../data/Config";
import {
  downloadLatestRelease,
  isNewVersionAvailable,
} from "../data/AppVersion";
import { CyclesContext, SettingsContext, ThemeContext } from "../state/Context";
import {
  changeTranslation,
  getCurrentTranslation,
  supportedLanguages,
} from "../utils/translation";
import { changeDateTimeLocale } from "../utils/datetime";
import { AccountSection } from "../components/AccountSection";
import { CycleSetup } from "../components/CycleSetup";

import "./Menu.css";

// Re-runnable guided cycle setup — the clear way to set (or fix) the last period
// date, period length, and cycle length.
const CycleSetupItem = () => {
  const { t } = useTranslation();
  const theme = useContext(ThemeContext).theme;
  const { cycles, updateCycles } = useContext(CyclesContext);
  const [isOpen, setIsOpen] = useState(false);
  const [presentAlert] = useIonAlert();

  const initial =
    cycles.length > 0
      ? {
          startDate: cycles[0].startDate,
          periodLength: cycles[0].periodLength,
          cycleLength: cycles[0].cycleLength || 28,
        }
      : undefined;

  const open = () => {
    if (cycles.length > 1) {
      presentAlert({
        header: t("Set up your cycle again?"),
        message: t(
          "This replaces your logged cycles. To change a single period, use the pencil on the calendar instead.",
        ),
        cssClass: theme,
        buttons: [
          { text: t("cancel"), role: "cancel" },
          {
            text: t("Continue"),
            role: "confirm",
            handler: () => setIsOpen(true),
          },
        ],
      }).catch((err) => console.error(err));
      return;
    }
    setIsOpen(true);
  };

  return (
    <>
      <IonItem
        className="menu-item"
        button
        onClick={open}
      >
        <IonIcon
          slot="start"
          icon={sparklesOutline}
          color={`text-${theme}`}
        />
        <IonLabel color={`text-${theme}`}>
          {t("Set up my cycle")}
          <p className="menu-subtitle">
            {t("Set your last period date and cycle length")}
          </p>
        </IonLabel>
      </IonItem>

      <IonModal
        isOpen={isOpen}
        onDidDismiss={() => setIsOpen(false)}
      >
        <IonContent
          className="ion-padding"
          color={`transparent-${theme}`}
        >
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <IonButton
              fill="clear"
              color={`dark-${theme}`}
              onClick={() => setIsOpen(false)}
            >
              {t("cancel")}
            </IonButton>
          </div>
          <CycleSetup
            theme={theme}
            initial={initial}
            onSave={(cycle) => {
              updateCycles([cycle]);
              setIsOpen(false);
            }}
          />
        </IonContent>
      </IonModal>
    </>
  );
};

const LanguageSwitcher = () => {
  const { t } = useTranslation();
  const theme = useContext(ThemeContext).theme;

  const changeLanguage = async (language: string) => {
    await changeTranslation(language);
    changeDateTimeLocale(language);
    await storage.set.language(language);
  };

  const languages = [];
  for (const [code, language] of supportedLanguages) {
    languages.push(
      <IonSelectOption
        key={code}
        value={code}
      >
        {language}
      </IonSelectOption>,
    );
  }

  return (
    <IonItem className="menu-item">
      <IonIcon
        slot="start"
        icon={globeOutline}
        color={`text-${theme}`}
      />
      <IonSelect
        className={theme}
        value={getCurrentTranslation()}
        justify="space-between"
        interface="popover"
        interfaceOptions={{
          cssClass: theme,
        }}
        onIonChange={(event) => {
          changeLanguage(event.target.value as string).catch((err) => {
            console.error(err);
          });
        }}
      >
        <div slot="label">
          <IonText color={`text-${theme}`}>{t("Language")}</IonText>
        </div>
        {languages}
      </IonSelect>
    </IonItem>
  );
};

const ThemeSwitcher = () => {
  const { t } = useTranslation();
  const { theme, updateTheme } = useContext(ThemeContext);

  const themesList = [];
  for (const item of ["light", "dark"]) {
    themesList.push(
      <IonSelectOption
        key={item}
        value={item}
      >
        {item}
      </IonSelectOption>,
    );
  }

  return (
    <IonItem className="menu-item">
      <IonIcon
        slot="start"
        icon={colorFillOutline}
        color={`text-${theme}`}
      />

      <IonSelect
        className={theme}
        value={theme === "basic" ? "light" : theme}
        interface="popover"
        justify="space-between"
        interfaceOptions={{
          cssClass: theme,
        }}
        onIonChange={(event) => updateTheme(event.target.value as string)}
      >
        <div slot="label">
          <IonText color={`text-${theme}`}>{t("Theme")}</IonText>
        </div>
        {themesList}
      </IonSelect>
    </IonItem>
  );
};

// How many past cycles Peri keeps and uses for predictions.
const CycleHistorySelector = () => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { maxNumberOfDisplayedCycles, updateMaxNumberOfDisplayedCycles } =
    useContext(SettingsContext);

  const [selectedCount, setSelectedCount] = useState(6);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);

  useEffect(() => {
    setSelectedCount(maxNumberOfDisplayedCycles);
  }, [maxNumberOfDisplayedCycles]);

  const countList = [];
  for (const item of [6, 12, 24]) {
    countList.push(
      <IonSelectOption
        key={item}
        value={item}
      >
        {item}
      </IonSelectOption>,
    );
  }

  return (
    <IonItem className="menu-item">
      <IonIcon
        slot="start"
        icon={timeOutline}
        color={`text-${theme}`}
      />

      <IonSelect
        className={theme}
        value={selectedCount}
        interface="popover"
        justify="space-between"
        interfaceOptions={{
          cssClass: theme,
        }}
        onIonChange={(event) => {
          setPendingCount(Number(event.target.value));
          setIsAlertOpen(true);

          // NOTE: Reset value to selectedCount to prevent flickering:
          // the browser shows the new value first, but React replaces it with the old one before confirmation in IonAlert.
          event.target.value = selectedCount;
        }}
      >
        <div slot="label">
          <IonText color={`text-${theme}`}>{t("Cycle history")}</IonText>
        </div>
        {countList}
      </IonSelect>
      <IonAlert
        isOpen={isAlertOpen}
        header={t("Change cycle history?")}
        message={t(
          "This is how many past cycles Peri remembers. Choosing a smaller number permanently removes the oldest cycles.",
        )}
        cssClass="custom-alert"
        buttons={[
          {
            text: t("cancel"),
            role: "cancel",
            handler: () => {
              setPendingCount(null);
            },
          },
          {
            text: "OK",
            role: "confirm",
            handler: () => {
              if (pendingCount !== null) {
                setSelectedCount(pendingCount);
                updateMaxNumberOfDisplayedCycles(pendingCount);
              }
            },
          },
        ]}
        onDidDismiss={() => setIsAlertOpen(false)}
      ></IonAlert>
    </IonItem>
  );
};

const NotificationToggle = () => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { notificationEnabled, updateNotificationEnabled } =
    useContext(SettingsContext);

  return (
    <IonItem className="menu-item">
      <IonIcon
        slot="start"
        icon={notificationsOutline}
        color={`text-${theme}`}
      />
      <IonToggle
        color={`dark-${theme}`}
        checked={notificationEnabled}
        onIonChange={() => {
          updateNotificationEnabled(!notificationEnabled);
        }}
      >
        <IonText color={`text-${theme}`}>
          {t("Reminders on this device")}
        </IonText>
      </IonToggle>
    </IonItem>
  );
};

const Importer = () => {
  const { t } = useTranslation();
  const [confirmAlert] = useIonAlert();

  const updateCycles = useContext(CyclesContext).updateCycles;
  const updateTheme = useContext(ThemeContext).updateTheme;
  const theme = useContext(ThemeContext).theme;

  const onImportClick = async () => {
    const config = await importConfig();
    await storage.set.cycles(config.cycles);
    await storage.set.theme(config.theme);
    await storage.set.language(config.language);
    updateCycles(config.cycles);
    updateTheme(config.theme);
    changeDateTimeLocale(config.language);
    await changeTranslation(config.language);
    await confirmAlert({
      header: t("Your data has been restored"),
      cssClass: `${theme}`,
      buttons: [
        {
          text: "OK",
          role: "confirm",
        },
      ],
    });
  };

  return (
    <IonItem
      className="menu-item"
      button
      onClick={() => {
        onImportClick().catch((err) => console.error(err));
      }}
    >
      <IonIcon
        slot="start"
        icon={folderOpenOutline}
        color={`text-${theme}`}
      />
      <IonLabel color={`text-${theme}`}>
        {t("Restore a backup")}
        <p className="menu-subtitle">{t("Load your data from a saved file")}</p>
      </IonLabel>
    </IonItem>
  );
};

const Exporter = () => {
  const { t } = useTranslation();
  const theme = useContext(ThemeContext).theme;

  const onExportClick = async () => {
    const cycles = await storage.get.cycles();
    const language = await storage.get.language();
    const theme = await storage.get.theme();
    const isNotificationEnabled = await storage.get.isNotificationEnabled();
    const lastNotificationId = await storage.get.lastNotificationId();
    const maxNumberOfDisplayedCycles =
      await storage.get.maxNumberOfDisplayedCycles();
    await exportConfig({
      cycles,
      language,
      theme,
      isNotificationEnabled,
      lastNotificationId,
      maxNumberOfDisplayedCycles,
    });
  };

  return (
    <IonItem
      className="menu-item"
      button
      onClick={() => {
        onExportClick().catch((err) => console.error(err));
      }}
    >
      <IonIcon
        slot="start"
        icon={downloadOutline}
        color={`text-${theme}`}
      />
      <IonLabel color={`text-${theme}`}>
        {t("Save a backup")}
        <p className="menu-subtitle">
          {t("Download a file with all your data")}
        </p>
      </IonLabel>
    </IonItem>
  );
};

interface MenuProps {
  contentId: string;
}

export const Menu = (props: MenuProps) => {
  const { t } = useTranslation();
  const theme = useContext(ThemeContext).theme;
  const [needUpdate, setNeedUpdate] = useState(false);

  useEffect(() => {
    if (!configuration.features.useCustomVersionUpdate) {
      return;
    }

    isNewVersionAvailable()
      .then((newVersionAvailable) => {
        if (!newVersionAvailable) {
          return;
        }
        setNeedUpdate(true);
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);

  return (
    <IonMenu
      contentId={props.contentId}
      className={`${theme} pretty-menu`}
    >
      <div className={`menu-brand menu-brand-${theme}`}>
        <img
          src="/assets/icon/icon.svg"
          alt=""
          width={44}
          height={44}
        />
        <div>
          <div className="menu-brand-name">Peri</div>
          <div className="menu-brand-tagline">{t("Your cycle companion")}</div>
        </div>
      </div>

      <IonList
        lines="none"
        className="menu-list"
      >
        <div className="menu-section-title">{t("Your cycle")}</div>
        <CycleSetupItem />

        <div className="menu-section-title">{t("Preferences")}</div>
        <LanguageSwitcher />
        <ThemeSwitcher />
        <CycleHistorySelector />
        {configuration.features.notifications && <NotificationToggle />}

        <div className="menu-section-title">{t("My data")}</div>
        <Exporter />
        <Importer />

        {configuration.features.auth && (
          <>
            <div className="menu-section-title">{t("Account")}</div>
            <AccountSection />
          </>
        )}

        {configuration.features.useCustomVersionUpdate && needUpdate && (
          <IonItem
            className="menu-item"
            button
            onClick={() => {
              downloadLatestRelease().catch((err) => {
                console.error(err);
              });
            }}
          >
            <IonIcon
              slot="start"
              color={`opposite-${theme}`}
              icon={arrowDownOutline}
            />
            <IonLabel color={`opposite-${theme}`}>
              {t("Download latest version")}
            </IonLabel>
          </IonItem>
        )}
      </IonList>

      <div className="menu-footer">
        <span>Peri</span>
        <span>{configuration.app.version}</span>
      </div>
    </IonMenu>
  );
};
