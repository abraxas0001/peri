import { useContext } from "react";
import { IonChip, IonIcon, IonLabel, useIonAlert } from "@ionic/react";
import { addOutline, personCircleOutline } from "ionicons/icons";
import { useTranslation } from "react-i18next";

import { ProfileContext, ThemeContext } from "../state/Context";
import "./ProfileSwitcher.css";

function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// Horizontal row of profiles with a "+" to add a new tracked person. Lets the
// account owner switch the profile every page is scoped to.
export const ProfileSwitcher = () => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { profiles, activeProfileId, setActiveProfile, addProfile, loading } =
    useContext(ProfileContext);
  const [presentAlert] = useIonAlert();

  const onAdd = () => {
    presentAlert({
      header: t("Add a profile"),
      cssClass: theme,
      inputs: [
        {
          name: "name",
          type: "text",
          placeholder: t("Name"),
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
            if (!name) return;
            void addProfile({ name, timezone: browserTimezone() });
          },
        },
      ],
    }).catch((err) => console.error(err));
  };

  if (loading && profiles.length === 0) {
    return null;
  }

  return (
    <div className={`profile-switcher profile-switcher-${theme}`}>
      <div className="profile-switcher-scroll">
        {profiles.map((profile) => (
          <IonChip
            key={profile.id}
            outline={profile.id !== activeProfileId}
            className={
              profile.id === activeProfileId ? "profile-chip-active" : ""
            }
            style={profile.color ? { borderColor: profile.color } : undefined}
            onClick={() => setActiveProfile(profile.id)}
          >
            <IonIcon icon={personCircleOutline} />
            <IonLabel>{profile.name}</IonLabel>
          </IonChip>
        ))}

        <IonChip
          outline
          className="profile-chip-add"
          onClick={onAdd}
        >
          <IonIcon icon={addOutline} />
          <IonLabel>{t("Add")}</IonLabel>
        </IonChip>
      </div>
    </div>
  );
};
