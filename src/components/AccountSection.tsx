import { useContext } from "react";
import { useClerk } from "@clerk/clerk-react";
import {
  IonIcon,
  IonItem,
  IonLabel,
  IonText,
  IonToggle,
  useIonAlert,
  useIonToast,
} from "@ionic/react";
import {
  createOutline,
  globeOutline,
  logOutOutline,
  mailOutline,
  trashOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";

import { ApiContext, ProfileContext, ThemeContext } from "../state/Context";

// Account & active-profile management. Rendered only in account mode, so the
// Clerk hook here is never invoked in local mode or tests.
export const AccountSection = () => {
  const { t } = useTranslation();
  const theme = useContext(ThemeContext).theme;
  const { profiles, activeProfile, updateProfile, deleteProfile } =
    useContext(ProfileContext);
  const { api } = useContext(ApiContext);
  const { signOut } = useClerk();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  const onTestEmail = () => {
    api
      .sendTestEmail()
      .then(({ sent, to }) => {
        void presentToast({
          message: sent
            ? `${t("Test email sent to")} ${to} — ${t("check your inbox and Spam folder")}`
            : t("Could not send the test email"),
          duration: 4000,
          position: "bottom",
        });
      })
      .catch(() => {
        void presentToast({
          message: t("Could not send the test email"),
          duration: 4000,
          position: "bottom",
        });
      });
  };

  const onRename = () => {
    if (!activeProfile) return;
    presentAlert({
      header: t("Rename profile"),
      cssClass: theme,
      inputs: [
        {
          name: "name",
          type: "text",
          value: activeProfile.name,
          attributes: { maxlength: 60 },
        },
      ],
      buttons: [
        { text: t("cancel"), role: "cancel" },
        {
          text: t("save"),
          role: "confirm",
          handler: (data: { name?: string }) => {
            const name = (data.name ?? "").trim();
            if (name) void updateProfile(activeProfile.id, { name });
          },
        },
      ],
    }).catch((err) => console.error(err));
  };

  const onEditTimezone = () => {
    if (!activeProfile) return;
    presentAlert({
      header: t("Time zone"),
      subHeader: t("Used to send notifications in the local morning."),
      cssClass: theme,
      inputs: [
        {
          name: "timezone",
          type: "text",
          value: activeProfile.timezone,
          placeholder: "Europe/London",
        },
      ],
      buttons: [
        { text: t("cancel"), role: "cancel" },
        {
          text: t("save"),
          role: "confirm",
          handler: (data: { timezone?: string }) => {
            const timezone = (data.timezone ?? "").trim();
            if (timezone) void updateProfile(activeProfile.id, { timezone });
          },
        },
      ],
    }).catch((err) => console.error(err));
  };

  const onDelete = () => {
    if (!activeProfile) return;
    presentAlert({
      header: t("Delete profile"),
      message: `${t("Delete")} "${activeProfile.name}"?`,
      cssClass: theme,
      buttons: [
        { text: t("cancel"), role: "cancel" },
        {
          text: t("Delete"),
          role: "confirm",
          handler: () => void deleteProfile(activeProfile.id),
        },
      ],
    }).catch((err) => console.error(err));
  };

  const setNotify = (
    key: "notifyPeriod" | "notifyOvulation" | "notifyPhaseChange",
    value: boolean,
  ) => {
    if (!activeProfile) return;
    void updateProfile(activeProfile.id, { [key]: value });
  };

  return (
    <>
      {activeProfile && (
        <>
          <IonItem
            button
            onClick={onRename}
          >
            <IonIcon
              slot="start"
              icon={createOutline}
              color={`text-${theme}`}
            />
            <IonLabel color={`text-${theme}`}>
              {activeProfile.name}
              <p style={{ fontSize: 12, color: "var(--ion-color-medium)" }}>
                {t("Rename profile")}
              </p>
            </IonLabel>
          </IonItem>

          <IonItem
            button
            onClick={onEditTimezone}
          >
            <IonIcon
              slot="start"
              icon={globeOutline}
              color={`text-${theme}`}
            />
            <IonLabel color={`text-${theme}`}>
              {t("Time zone")}
              <p style={{ fontSize: 12, color: "var(--ion-color-medium)" }}>
                {activeProfile.timezone}
              </p>
            </IonLabel>
          </IonItem>

          <IonItem>
            <IonToggle
              color={`dark-${theme}`}
              checked={activeProfile.notifyPeriod}
              onIonChange={(e) => setNotify("notifyPeriod", e.detail.checked)}
            >
              <IonText color={`text-${theme}`}>
                {t("Email: period reminders")}
              </IonText>
            </IonToggle>
          </IonItem>

          <IonItem>
            <IonToggle
              color={`dark-${theme}`}
              checked={activeProfile.notifyOvulation}
              onIonChange={(e) =>
                setNotify("notifyOvulation", e.detail.checked)
              }
            >
              <IonText color={`text-${theme}`}>
                {t("Email: ovulation alerts")}
              </IonText>
            </IonToggle>
          </IonItem>

          <IonItem>
            <IonToggle
              color={`dark-${theme}`}
              checked={activeProfile.notifyPhaseChange}
              onIonChange={(e) =>
                setNotify("notifyPhaseChange", e.detail.checked)
              }
            >
              <IonText color={`text-${theme}`}>
                {t("Email: phase changes")}
              </IonText>
            </IonToggle>
          </IonItem>

          {profiles.length > 1 && (
            <IonItem
              button
              onClick={onDelete}
            >
              <IonIcon
                slot="start"
                icon={trashOutline}
                color={`opposite-${theme}`}
              />
              <IonLabel color={`opposite-${theme}`}>
                {t("Delete profile")}
              </IonLabel>
            </IonItem>
          )}
        </>
      )}

      <IonItem
        button
        onClick={onTestEmail}
      >
        <IonIcon
          slot="start"
          icon={mailOutline}
          color={`text-${theme}`}
        />
        <IonLabel color={`text-${theme}`}>
          {t("Send me a test email")}
          <p style={{ fontSize: 12, color: "var(--ion-color-medium)" }}>
            {t("Check that notifications reach you")}
          </p>
        </IonLabel>
      </IonItem>

      <IonItem
        button
        onClick={() => {
          signOut().catch((err) => console.error(err));
        }}
      >
        <IonIcon
          slot="start"
          icon={logOutOutline}
          color={`text-${theme}`}
        />
        <IonLabel color={`text-${theme}`}>{t("Sign out")}</IonLabel>
      </IonItem>
    </>
  );
};
